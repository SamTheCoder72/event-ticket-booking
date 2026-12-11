process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-jwt-secret-key';

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

describe('Events API (/api/events)', () => {
  let adminToken;
  let userToken;

  const futureDate1 = '2027-06-15T19:00:00.000Z';
  const futureDate2 = '2027-07-20T20:00:00.000Z';
  const futureDate3 = '2027-08-10T18:00:00.000Z';
  const pastDate = '2020-01-01T10:00:00.000Z';

  beforeAll(async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@events.com',
      password: 'AdminPassword123!',
    });

    db.prepare("UPDATE users SET role = 'admin' WHERE email = ?").run('admin@events.com');

    const adminLoginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@events.com',
      password: 'AdminPassword123!',
    });
    adminToken = adminLoginRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@events.com',
      password: 'UserPassword123!',
    });
    userToken = userRes.body.token;
  });

  beforeEach(() => {
    db.exec('DELETE FROM events');
  });

  it('Admin can create event POST /api/events with required fields', async () => {
    const payload = {
      eventCode: 'EVT-101',
      name: 'Rock Concert',
      venue: 'Madison Square Garden',
      category: 'Music',
      dateTime: futureDate1,
      ticketPrice: 99.5,
      seatsAvailable: 250,
    };

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(payload);
    expect(res.body.id).toBeDefined();
  });

  it('Duplicate eventCode should return 400', async () => {
    const payload = {
      eventCode: 'EVT-DUP',
      name: 'Tech Summit',
      venue: 'Convention Center',
      category: 'Tech',
      dateTime: futureDate1,
      ticketPrice: 150,
      seatsAvailable: 500,
    };

    const firstRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(firstRes.status).toBe(201);

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, name: 'Another Tech Summit' });

    expect(dupRes.status).toBe(400);
  });

  it('Non-admin user cannot create/update/delete event (403)', async () => {
    const createdRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-AUTH',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'Music',
        dateTime: futureDate1,
        ticketPrice: 45,
        seatsAvailable: 80,
      });
    const eventId = createdRes.body.id;

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'EVT-USER',
        name: 'Unauthorized Event',
        venue: 'Hall A',
        category: 'Other',
        dateTime: futureDate1,
        ticketPrice: 20,
        seatsAvailable: 50,
      });
    expect(createRes.status).toBe(403);

    const updateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked Name' });
    expect(updateRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(deleteRes.status).toBe(403);
  });

  it('GET /api/events should return list of upcoming events', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-PAST',
        name: 'Past Event',
        venue: 'Old Hall',
        category: 'History',
        dateTime: pastDate,
        ticketPrice: 10,
        seatsAvailable: 100,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-UP1',
        name: 'Upcoming Event 1',
        venue: 'Arena 1',
        category: 'Sports',
        dateTime: futureDate1,
        ticketPrice: 60,
        seatsAvailable: 300,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-UP2',
        name: 'Upcoming Event 2',
        venue: 'Arena 2',
        category: 'Music',
        dateTime: futureDate2,
        ticketPrice: 80,
        seatsAvailable: 200,
      });

    const res = await request(app).get('/api/events');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((e) => e.eventCode)).toEqual(['EVT-UP1', 'EVT-UP2']);
  });

  it('GET /api/events/search should filter correctly by name, venue, category, date range, and price range', async () => {
    const seedEvents = [
      {
        eventCode: 'EVT-S1',
        name: 'Indie Rock Live',
        venue: 'Red Rocks',
        category: 'Music',
        dateTime: futureDate1,
        ticketPrice: 50,
        seatsAvailable: 120,
      },
      {
        eventCode: 'EVT-S2',
        name: 'Symphony Rock Gala',
        venue: 'Red Rocks',
        category: 'Music',
        dateTime: futureDate2,
        ticketPrice: 120,
        seatsAvailable: 80,
      },
      {
        eventCode: 'EVT-S3',
        name: 'AI Conference',
        venue: 'Moscone Center',
        category: 'Tech',
        dateTime: futureDate3,
        ticketPrice: 200,
        seatsAvailable: 400,
      },
    ];

    for (const ev of seedEvents) {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(ev);
    }

    const res = await request(app).get('/api/events/search').query({
      name: 'Rock',
      venue: 'Red',
      category: 'Music',
      fromDate: '2027-07-01',
      toDate: '2027-07-31',
      minPrice: '100',
      maxPrice: '150',
    });

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].eventCode).toBe('EVT-S2');

    const emptyParamsRes = await request(app).get('/api/events/search').query({
      name: '',
      venue: '',
      category: 'Tech',
      fromDate: '',
      toDate: '',
      minPrice: '',
      maxPrice: '',
    });

    expect(emptyParamsRes.status).toBe(200);
    expect(emptyParamsRes.body).toHaveLength(1);
    expect(emptyParamsRes.body[0].eventCode).toBe('EVT-S3');
  });

  it('PUT /api/events/:id should update event (Admin only), duplicate code on update should return 400', async () => {
    const ev1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-U1',
        name: 'Comedy Show',
        venue: 'Laugh Factory',
        category: 'Comedy',
        dateTime: futureDate1,
        ticketPrice: 35,
        seatsAvailable: 100,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-U2',
        name: 'Magic Show',
        venue: 'Grand Theater',
        category: 'Magic',
        dateTime: futureDate2,
        ticketPrice: 55,
        seatsAvailable: 150,
      });

    const updateRes = await request(app)
      .put(`/api/events/${ev1.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Comedy Special',
        ticketPrice: 40,
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.name).toBe('Comedy Special');
    expect(updateRes.body.ticketPrice).toBe(40);
    expect(updateRes.body.eventCode).toBe('EVT-U1');

    const dupUpdateRes = await request(app)
      .put(`/api/events/${ev1.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-U2' });

    expect(dupUpdateRes.status).toBe(400);
  });

  it('DELETE /api/events/:id should delete (Admin only)', async () => {
    const createdRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-DEL',
        name: 'Temporary Expo',
        venue: 'Expo Hall',
        category: 'Expo',
        dateTime: futureDate1,
        ticketPrice: 25,
        seatsAvailable: 60,
      });

    const deleteRes = await request(app)
      .delete(`/api/events/${createdRes.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(200);

    const listRes = await request(app).get('/api/events');
    expect(listRes.body).toHaveLength(0);
  });
});
