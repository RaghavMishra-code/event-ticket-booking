import request from 'supertest';
import app from '../src/app';
import prisma from '../src/prisma';

describe('Auth API (/api/auth)', () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with a JWT token (without password)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Aarav Patel',
          email: 'aarav@example.com',
          password: 'password123',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toMatchObject({
        name: 'Aarav Patel',
        email: 'aarav@example.com',
        role: 'USER',
      });
      expect(res.body.user.password).toBeUndefined();
    });

    it('returns 409 if the email is already registered', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Aarav Patel',
        email: 'aarav@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Another User',
        email: 'aarav@example.com',
        password: 'password456',
      });

      expect(res.status).toBe(409);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns 200 with a JWT token', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Aarav Patel',
        email: 'aarav@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'aarav@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe('aarav@example.com');
      expect(res.body.user.password).toBeUndefined();
    });

    it('returns 401 when the password is wrong', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Aarav Patel',
        email: 'aarav@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'aarav@example.com',
        password: 'wrongpassword',
      });

      expect(res.status).toBe(401);
    });
  });
});