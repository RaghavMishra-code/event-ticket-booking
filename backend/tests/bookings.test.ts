import request from 'supertest';
import app from '../src/app';
import prisma from '../src/prisma';

describe('Bookings API (/api/bookings)', () => {
  let userToken: string;
  let otherUserToken: string;
  let eventId: string;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Riya Sharma',
      email: 'riya@example.com',
      password: 'password123',
    });
    userToken = userRes.body.token;

    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Kabir Mehta',
      email: 'kabir@example.com',
      password: 'password123',
    });
    otherUserToken = otherRes.body.token;

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-601',
        name: 'Arijit Live in Concert',
        venue: 'Navlakhi Ground',
        category: 'Music',
        dateTime: new Date('2026-12-29T19:00:00.000Z'),
        ticketPrice: 500,
        seatsAvailable: 10,
      },
    });
    eventId = event.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/bookings', () => {
    it('books tickets, calculates totalPrice, and deducts seatsAvailable', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.tickets).toBe(3);
      expect(res.body.totalPrice).toBe(1500);
      expect(res.body.status).toBe('confirmed');

      const updatedEvent = await prisma.event.findUnique({
        where: { id: eventId },
      });
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('returns 400 and leaves seats unchanged if requested tickets exceed availability', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 15 });

      expect(res.status).toBe(400);

      const unchangedEvent = await prisma.event.findUnique({
        where: { id: eventId },
      });
      expect(unchangedEvent?.seatsAvailable).toBe(10);
    });

    it('returns 400 when tickets count is zero or negative', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 0 });

      expect(res.status).toBe(400);
    });

    it('returns 401 when booking without a token', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .send({ eventId, tickets: 2 });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings along with event details', async () => {
      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 2 });

      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ eventId, tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].tickets).toBe(2);
      expect(res.body[0].event.name).toBe('Arijit Live in Concert');
    });
  });

  describe('PATCH /api/bookings/:id/cancel', () => {
    it('cancels the booking, restores seatsAvailable, and prevents double cancellation', async () => {
      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 4 });

      const bookingId = bookRes.body.id;

      const cancelRes = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      const restoredEvent = await prisma.event.findUnique({
        where: { id: eventId },
      });
      expect(restoredEvent?.seatsAvailable).toBe(10);

      // Trying to cancel the same booking twice must fail so seats aren't added twice
      const secondCancel = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(secondCancel.status).toBe(400);
    });

    it('returns 403 when another user tries to cancel someone else booking', async () => {
      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ eventId, tickets: 2 });

      const bookingId = bookRes.body.id;

      const res = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(res.status).toBe(403);
    });
  });
});