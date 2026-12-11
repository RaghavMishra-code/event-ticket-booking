import { Router, Response } from 'express';
import prisma from '../prisma';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

// POST /api/bookings — Authenticated user books tickets (atomic seat deduction)
router.post(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { eventId, tickets } = req.body;
      const ticketCount = Number(tickets);

      if (!eventId || !Number.isInteger(ticketCount) || ticketCount <= 0) {
        res.status(400).json({
          message: 'Valid eventId and a positive integer ticket count are required',
        });
        return;
      }

      const result = await prisma.$transaction(async (tx) => {
        const event = await tx.event.findUnique({
          where: { id: String(eventId) },
        });

        if (!event) {
          return { error: 'NOT_FOUND' as const };
        }

        const updatedEvent = await tx.event.updateMany({
          where: {
            id: event.id,
            seatsAvailable: { gte: ticketCount },
          },
          data: {
            seatsAvailable: { decrement: ticketCount },
          },
        });

        if (updatedEvent.count === 0) {
          return { error: 'INSUFFICIENT_SEATS' as const };
        }

        const booking = await tx.booking.create({
          data: {
            userId,
            eventId: event.id,
            tickets: ticketCount,
            totalPrice: event.ticketPrice * ticketCount,
            status: 'confirmed',
          },
          include: { event: true },
        });

        return { booking };
      });

      if ('error' in result) {
        if (result.error === 'NOT_FOUND') {
          res.status(404).json({ message: 'Event not found' });
          return;
        }
        res.status(400).json({ message: 'Not enough seats available' });
        return;
      }

      res.status(201).json(result.booking);
    } catch (err) {
  console.error('POST /api/bookings error:', err);
  res.status(500).json({ message: 'Internal server error' });
}
  }
);

// GET /api/bookings/me — Logged-in user's booking history
router.get(
  '/me',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.userId;

      const bookings = await prisma.booking.findMany({
        where: { userId },
        include: { event: true },
        orderBy: { bookedAt: 'desc' },
      });

      res.status(200).json(bookings);
    } catch {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// PATCH /api/bookings/:id/cancel — Cancel booking & restore seats atomically
router.patch(
  '/:id/cancel',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      const result = await prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({ where: { id } });

        if (!booking) {
          return { error: 'NOT_FOUND' as const };
        }

        if (booking.userId !== userId && userRole !== 'ADMIN') {
          return { error: 'FORBIDDEN' as const };
        }

        if (booking.status === 'cancelled') {
          return { error: 'ALREADY_CANCELLED' as const };
        }

        const updated = await tx.booking.updateMany({
          where: { id, status: 'confirmed' },
          data: { status: 'cancelled' },
        });

        if (updated.count === 0) {
          return { error: 'ALREADY_CANCELLED' as const };
        }

        await tx.event.update({
          where: { id: booking.eventId },
          data: { seatsAvailable: { increment: booking.tickets } },
        });

        const cancelledBooking = await tx.booking.findUnique({
          where: { id },
          include: { event: true },
        });

        return { booking: cancelledBooking };
      });

      if ('error' in result) {
        if (result.error === 'NOT_FOUND') {
          res.status(404).json({ message: 'Booking not found' });
          return;
        }
        if (result.error === 'FORBIDDEN') {
          res.status(403).json({ message: 'You can only cancel your own bookings' });
          return;
        }
        res.status(400).json({ message: 'Booking is already cancelled' });
        return;
      }

      res.status(200).json(result.booking);
    } catch {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

export default router;