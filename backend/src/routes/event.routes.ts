import { Router, Request, Response } from 'express';
import prisma from '../prisma';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// GET /api/events — Public (supports ?category=... and ?search=...)
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const category =
      typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const where: Record<string, unknown> = {};

    if (category) {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { venue: { contains: search } },
        { eventCode: { contains: search } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });

    res.status(200).json(events);
  } catch {
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/events/:id — Public
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const event = await prisma.event.findUnique({ where: { id } });

    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }

    res.status(200).json(event);
  } catch {
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/events — Admin only
router.post(
  '/',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
      } = req.body;

      if (
        !eventCode ||
        !name ||
        !venue ||
        !category ||
        !dateTime ||
        ticketPrice === undefined ||
        seatsAvailable === undefined
      ) {
        res.status(400).json({ message: 'All event fields are required' });
        return;
      }

      const existing = await prisma.event.findUnique({ where: { eventCode } });
      if (existing) {
        res.status(409).json({ message: 'Event code already exists' });
        return;
      }

      const event = await prisma.event.create({
        data: {
          eventCode,
          name,
          venue,
          category,
          dateTime: new Date(dateTime),
          ticketPrice: Number(ticketPrice),
          seatsAvailable: Number(seatsAvailable),
        },
      });

      res.status(201).json(event);
    } catch {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// PUT /api/events/:id — Admin only
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.event.findUnique({ where: { id } });

      if (!existing) {
        res.status(404).json({ message: 'Event not found' });
        return;
      }

      const {
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
      } = req.body;

      const updated = await prisma.event.update({
        where: { id },
        data: {
          ...(eventCode !== undefined && { eventCode }),
          ...(name !== undefined && { name }),
          ...(venue !== undefined && { venue }),
          ...(category !== undefined && { category }),
          ...(dateTime !== undefined && { dateTime: new Date(dateTime) }),
          ...(ticketPrice !== undefined && { ticketPrice: Number(ticketPrice) }),
          ...(seatsAvailable !== undefined && {
            seatsAvailable: Number(seatsAvailable),
          }),
        },
      });

      res.status(200).json(updated);
    } catch {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// DELETE /api/events/:id — Admin only
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.event.findUnique({ where: { id } });

      if (!existing) {
        res.status(404).json({ message: 'Event not found' });
        return;
      }

      await prisma.event.delete({ where: { id } });
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

export default router;