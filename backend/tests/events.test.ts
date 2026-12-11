import request from 'supertest';
import app from '../src/app';
import prisma from '../src/prisma';

describe('Events API (/api/events)', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'password123',
      role: 'ADMIN',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'password123',
    });
    userToken = userRes.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    const sampleEvent = {
      eventCode: 'EVT-101',
      name: 'Sunburn Arena Live',
      venue: 'Vadodara Stadium',
      category: 'Music',
      dateTime: '2026-12-25T19:00:00.000Z',
      ticketPrice: 1500,
      seatsAvailable: 100,
    };

    it('allows an ADMIN to create a new event and returns 201', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(201);
      expect(res.body.eventCode).toBe('EVT-101');
      expect(res.body.name).toBe('Sunburn Arena Live');
      expect(res.body.seatsAvailable).toBe(100);
    });

    it('returns 403 when a regular USER tries to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(403);
    });

    it('returns 401 when creating an event without a token', async () => {
      const res = await request(app).post('/api/events').send(sampleEvent);

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/events', () => {
    it('returns all events and supports filtering by category or search query', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-201',
            name: 'Indie Rock Night',
            venue: 'City Hall',
            category: 'Music',
            dateTime: new Date('2026-12-20T18:00:00.000Z'),
            ticketPrice: 800,
            seatsAvailable: 50,
          },
          {
            eventCode: 'EVT-202',
            name: 'TypeScript Summit',
            venue: 'Tech Park',
            category: 'Tech',
            dateTime: new Date('2026-12-22T10:00:00.000Z'),
            ticketPrice: 1200,
            seatsAvailable: 200,
          },
        ],
      });

      const allRes = await request(app).get('/api/events');
      expect(allRes.status).toBe(200);
      expect(allRes.body).toHaveLength(2);

      const categoryRes = await request(app).get('/api/events?category=Tech');
      expect(categoryRes.status).toBe(200);
      expect(categoryRes.body).toHaveLength(1);
      expect(categoryRes.body[0].eventCode).toBe('EVT-202');

      const searchRes = await request(app).get('/api/events?search=Indie');
      expect(searchRes.status).toBe(200);
      expect(searchRes.body).toHaveLength(1);
      expect(searchRes.body[0].eventCode).toBe('EVT-201');
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event by ID and 404 for a non-existent ID', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'EVT-301',
          name: 'Standup Special',
          venue: 'Comedy Club',
          category: 'Comedy',
          dateTime: new Date('2026-12-28T20:00:00.000Z'),
          ticketPrice: 500,
          seatsAvailable: 40,
        },
      });

      const okRes = await request(app).get(`/api/events/${created.id}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body.name).toBe('Standup Special');

      const missingRes = await request(app).get('/api/events/non-existent-id');
      expect(missingRes.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows an ADMIN to update an event', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'EVT-401',
          name: 'Old Event Name',
          venue: 'Hall A',
          category: 'Workshop',
          dateTime: new Date('2026-12-30T15:00:00.000Z'),
          ticketPrice: 300,
          seatsAvailable: 30,
        },
      });

      const res = await request(app)
        .put(`/api/events/${created.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Event Name', ticketPrice: 450 });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Updated Event Name');
      expect(res.body.ticketPrice).toBe(450);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows an ADMIN to delete an event', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'EVT-501',
          name: 'Temp Event',
          venue: 'Hall B',
          category: 'Workshop',
          dateTime: new Date('2026-12-31T15:00:00.000Z'),
          ticketPrice: 200,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${created.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);

      const check = await prisma.event.findUnique({ where: { id: created.id } });
      expect(check).toBeNull();
    });
  });
});