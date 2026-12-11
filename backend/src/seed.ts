import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from './prisma';

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const userPassword = await bcrypt.hash('user123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@eventbook.com' },
    update: {},
    create: {
      name: 'Admin Organizer',
      email: 'admin@eventbook.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@eventbook.com' },
    update: {},
    create: {
      name: 'Aarav Patel',
      email: 'user@eventbook.com',
      password: userPassword,
      role: 'USER',
    },
  });

  const events = [
    {
      eventCode: 'EVT-101',
      name: 'Sunburn Arena Live',
      venue: 'Navlakhi Ground, Vadodara',
      category: 'Music',
      dateTime: new Date('2026-12-28T19:00:00.000Z'),
      ticketPrice: 1500,
      seatsAvailable: 120,
    },
    {
      eventCode: 'EVT-102',
      name: 'Full-Stack TypeScript Summit',
      venue: 'GIFT City Convention Center',
      category: 'Tech',
      dateTime: new Date('2027-01-12T09:30:00.000Z'),
      ticketPrice: 1200,
      seatsAvailable: 200,
    },
    {
      eventCode: 'EVT-103',
      name: 'Saturday Night Standup Special',
      venue: 'Pandit Dindayal Auditorium',
      category: 'Comedy',
      dateTime: new Date('2027-01-18T20:00:00.000Z'),
      ticketPrice: 600,
      seatsAvailable: 80,
    },
    {
      eventCode: 'EVT-104',
      name: 'Clean Code & TDD Hands-On Workshop',
      venue: 'Incubyte Tech Hub, Ahmedabad',
      category: 'Workshop',
      dateTime: new Date('2027-01-25T10:00:00.000Z'),
      ticketPrice: 800,
      seatsAvailable: 40,
    },
    {
      eventCode: 'EVT-105',
      name: 'Indie Acoustic Sunset Session',
      venue: 'Riverfront Amphitheatre',
      category: 'Music',
      dateTime: new Date('2027-02-06T17:30:00.000Z'),
      ticketPrice: 950,
      seatsAvailable: 60,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed completed: 2 users and 5 events ready.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });