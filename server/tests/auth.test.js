process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-jwt-secret-key';

const request = require('supertest');
const app = require('../src/app');

describe('Auth API (/api/auth)', () => {
  describe('POST /api/auth/register', () => {
    it('valid register should return 201 with token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(201);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.token.length).toBeGreaterThan(0);
      expect(res.body.user).toMatchObject({
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('duplicate email should return 400', async () => {
      const payload = {
        name: 'Bob',
        email: 'dup@example.com',
        password: 'Password123!',
      };

      const firstRes = await request(app)
        .post('/api/auth/register')
        .send(payload);
      expect(firstRes.status).toBe(201);

      const dupRes = await request(app)
        .post('/api/auth/register')
        .send({ ...payload, name: 'Bob Two' });
      expect(dupRes.status).toBe(400);
    });

    it('missing name/email/password should return 400', async () => {
      const invalidPayloads = [
        { email: 'noname@example.com', password: 'Password123!' },
        { name: 'NoEmail', password: 'Password123!' },
        { name: 'NoPassword', email: 'nopass@example.com' },
        {},
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post('/api/auth/register')
          .send(payload);
        expect(res.status).toBe(400);
      }
    });
  });

  describe('POST /api/auth/login', () => {
    it('login with correct password should return token', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Charlie',
          email: 'charlie@example.com',
          password: 'CorrectPassword123!',
        });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'charlie@example.com',
          password: 'CorrectPassword123!',
        });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.token.length).toBeGreaterThan(0);
    });

    it('login with wrong password should return 401', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Dana',
          email: 'dana@example.com',
          password: 'RightPassword123!',
        });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'dana@example.com',
          password: 'WrongPassword!',
        });

      expect(res.status).toBe(401);
    });
  });
});
