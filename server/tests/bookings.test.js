process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-jwt-secret-key';

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

describe('Bookings API', () => {
  let adminToken;
  let userToken;
  let otherUserToken;
  let userId;
  let otherUserId;

  const futureDate = '2027-09-15T19:00:00.000Z';
  const pastDate = '2020-01-01T10:00:00.000Z';

  beforeAll(async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@bookings.com',
      password: 'AdminPassword123!',
    });
    db.prepare("UPDATE users SET role = 'admin' WHERE email = ?").run('admin@bookings.com');

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@bookings.com',
      password: 'AdminPassword123!',
    });
    adminToken = adminLogin.body.token;

    const user1Res = await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'user1@bookings.com',
      password: 'UserPassword123!',
    });
    userToken = user1Res.body.token;
    userId = user1Res.body.user.id;

    const user2Res = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'user2@bookings.com',
      password: 'UserPassword123!',
    });
    otherUserToken = user2Res.body.token;
    otherUserId = user2Res.body.user.id;
  });

  beforeEach(() => {
    db.exec('DELETE FROM bookings; DELETE FROM events;');
  });

  async function createTestEvent(overrides = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        name: 'Booking Test Concert',
        venue: 'City Arena',
        category: 'Music',
        dateTime: futureDate,
        ticketPrice: 75,
        seatsAvailable: 10,
        ...overrides,
      });
    return res.body;
  }

  it('POST /api/events/:id/book {tickets:2} should succeed, decrease seatsAvailable by 2, store totalPrice and status=confirmed', async () => {
    const event = await createTestEvent({ ticketPrice: 75, seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body).toMatchObject({
      userId,
      eventId: event.id,
      tickets: 2,
      totalPrice: 150,
      status: 'confirmed',
    });
    expect(bookRes.body.id).toBeDefined();
    expect(bookRes.body.bookingTime).toBeDefined();

    const updatedEvent = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id);
    expect(updatedEvent.seatsAvailable).toBe(8);
  });

  it('Book with tickets=0, tickets=-1, tickets=1.5, tickets missing should return 400 and seats must NOT change', async () => {
    const event = await createTestEvent({ seatsAvailable: 10 });

    const invalidBodies = [
      { tickets: 0 },
      { tickets: -1 },
      { tickets: 1.5 },
      {},
    ];

    for (const body of invalidBodies) {
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(body);
      expect(res.status).toBe(400);
    }

    const unchanged = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id);
    expect(unchanged.seatsAvailable).toBe(10);
  });

  it('Book with tickets more than seatsAvailable should return 400 and seats must NOT change', async () => {
    const event = await createTestEvent({ seatsAvailable: 5 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 6 });

    expect(res.status).toBe(400);

    const unchanged = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id);
    expect(unchanged.seatsAvailable).toBe(5);
  });

  it('Cannot book past event (dateTime in past) should return 400', async () => {
    const pastEvent = await createTestEvent({ dateTime: pastDate, seatsAvailable: 20 });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(400);

    const unchanged = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(pastEvent.id);
    expect(unchanged.seatsAvailable).toBe(20);
  });

  it('POST /api/events/:id/add-seats {seats:50} should increase seats (Admin only, non-admin 403)', async () => {
    const event = await createTestEvent({ seatsAvailable: 10 });

    const nonAdminRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(nonAdminRes.status).toBe(403);

    const adminRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.seatsAvailable).toBe(60);

    const updated = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id);
    expect(updated.seatsAvailable).toBe(60);
  });

  it("GET /api/bookings/me should return only logged-in user's bookings", async () => {
    const event = await createTestEvent({ seatsAvailable: 20 });

    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ tickets: 3 });

    const user1Bookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(user1Bookings.status).toBe(200);
    expect(Array.isArray(user1Bookings.body)).toBe(true);
    expect(user1Bookings.body).toHaveLength(1);
    expect(user1Bookings.body[0].userId).toBe(userId);
    expect(user1Bookings.body[0].tickets).toBe(2);

    const user2Bookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${otherUserToken}`);

    expect(user2Bookings.status).toBe(200);
    expect(user2Bookings.body).toHaveLength(1);
    expect(user2Bookings.body[0].userId).toBe(otherUserId);
    expect(user2Bookings.body[0].tickets).toBe(3);
  });

  it('POST /api/bookings/:id/cancel should succeed only for owner, only before event starts, return seats, and set status=cancelled', async () => {
    const event = await createTestEvent({ seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.id;

    expect(
      db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id).seatsAvailable
    ).toBe(6);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');

    const afterCancelEvent = db
      .prepare('SELECT seatsAvailable FROM events WHERE id = ?')
      .get(event.id);
    expect(afterCancelEvent.seatsAvailable).toBe(10);
  });

  it('Cancel by other user should return 403', async () => {
    const event = await createTestEvent({ seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);

    expect(cancelRes.status).toBe(403);

    const seats = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id);
    expect(seats.seatsAvailable).toBe(8);
  });

  it('Cancel already cancelled booking should return 400', async () => {
    const event = await createTestEvent({ seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const firstCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(firstCancel.status).toBe(200);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(secondCancel.status).toBe(400);

    const seats = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id);
    expect(seats.seatsAvailable).toBe(10);
  });

  it('Cancel after event started should return 400', async () => {
    const event = await createTestEvent({ dateTime: futureDate, seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);

    db.prepare('UPDATE events SET dateTime = ? WHERE id = ?').run(pastDate, event.id);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(400);

    const seats = db.prepare('SELECT seatsAvailable FROM events WHERE id = ?').get(event.id);
    expect(seats.seatsAvailable).toBe(7);
  });

  it('GET /api/bookings should require authentication (401) and admin role (403)', async () => {
    const unauthRes = await request(app).get('/api/bookings');
    expect(unauthRes.status).toBe(401);

    const userRes = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userRes.status).toBe(403);
  });

  it('GET /api/bookings should return all bookings with joined user & event data sorted newest first for admin', async () => {
    const emptyRes = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body).toEqual([]);

    const event1 = await createTestEvent({
      name: 'First Event',
      dateTime: futureDate,
      ticketPrice: 50,
      seatsAvailable: 20,
    });
    const event2 = await createTestEvent({
      name: 'Second Event',
      dateTime: futureDate,
      ticketPrice: 80,
      seatsAvailable: 20,
    });

    const b1Res = await request(app)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(b1Res.status).toBe(201);

    const b2Res = await request(app)
      .post(`/api/events/${event2.id}/book`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ tickets: 3 });
    expect(b2Res.status).toBe(201);

    db.prepare('UPDATE bookings SET bookingTime = ? WHERE id = ?').run(
      '2026-01-01 10:00:00',
      b1Res.body.id
    );
    db.prepare('UPDATE bookings SET bookingTime = ? WHERE id = ?').run(
      '2026-01-02 10:00:00',
      b2Res.body.id
    );

    const adminRes = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminRes.status).toBe(200);
    expect(adminRes.body).toHaveLength(2);

    expect(adminRes.body[0]).toMatchObject({
      id: b2Res.body.id,
      userName: 'User Two',
      userEmail: 'user2@bookings.com',
      eventTitle: 'Second Event',
      eventDate: futureDate,
      tickets: 3,
      totalPrice: 240,
      status: 'confirmed',
      createdAt: '2026-01-02 10:00:00',
    });

    expect(adminRes.body[1]).toMatchObject({
      id: b1Res.body.id,
      userName: 'User One',
      userEmail: 'user1@bookings.com',
      eventTitle: 'First Event',
      eventDate: futureDate,
      tickets: 2,
      totalPrice: 100,
      status: 'confirmed',
      createdAt: '2026-01-01 10:00:00',
    });
  });
});
