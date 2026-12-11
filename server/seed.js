require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./src/config/db');

const SALT_ROUNDS = 10;

async function seed() {
  const adminHash = await bcrypt.hash('Admin123', SALT_ROUNDS);
  const userHash = await bcrypt.hash('User123', SALT_ROUNDS);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, passwordHash, role)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET
      name = excluded.name,
      passwordHash = excluded.passwordHash,
      role = excluded.role
  `);

  const insertEvent = db.prepare(`
    INSERT OR IGNORE INTO events (eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const futureDate = (daysAhead, hour) => {
    const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  const sampleEvents = [
    {
      eventCode: 'CON-101',
      name: 'Midnight Echoes Live',
      venue: 'Madison Square Garden',
      category: 'concert',
      dateTime: futureDate(14, 20),
      ticketPrice: 85.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CON-102',
      name: 'Symphonic Nights Tour',
      venue: 'Royal Albert Hall',
      category: 'concert',
      dateTime: futureDate(28, 19),
      ticketPrice: 110.0,
      seatsAvailable: 90,
    },
    {
      eventCode: 'SPT-201',
      name: 'Championship Finals: Titans vs Falcons',
      venue: 'Metro Olympic Stadium',
      category: 'sports',
      dateTime: futureDate(21, 18),
      ticketPrice: 65.0,
      seatsAvailable: 250,
    },
    {
      eventCode: 'SPT-202',
      name: 'Grand Slam Open Quarterfinals',
      venue: 'National Tennis Center',
      category: 'sports',
      dateTime: futureDate(35, 15),
      ticketPrice: 95.0,
      seatsAvailable: 150,
    },
    {
      eventCode: 'CNF-301',
      name: 'Global Cloud & AI Summit',
      venue: 'Moscone Convention Center',
      category: 'conference',
      dateTime: futureDate(18, 9),
      ticketPrice: 199.0,
      seatsAvailable: 300,
    },
    {
      eventCode: 'CNF-302',
      name: 'Frontend Architecture Forum',
      venue: 'TechHub Auditorium',
      category: 'conference',
      dateTime: futureDate(42, 10),
      ticketPrice: 149.0,
      seatsAvailable: 180,
    },
    {
      eventCode: 'THT-401',
      name: 'The Phantom Clockmaker',
      venue: 'Lyric Grand Theatre',
      category: 'theatre',
      dateTime: futureDate(12, 19),
      ticketPrice: 70.0,
      seatsAvailable: 75,
    },
    {
      eventCode: 'THT-402',
      name: 'A Winter Tale Reimagined',
      venue: 'Broadway Playhouse',
      category: 'theatre',
      dateTime: futureDate(30, 20),
      ticketPrice: 80.0,
      seatsAvailable: 60,
    },
  ];

  const runSeed = db.transaction(() => {
    insertUser.run('Admin User', 'admin@test.com', adminHash, 'admin');
    insertUser.run('Demo User', 'user@test.com', userHash, 'user');

    for (const ev of sampleEvents) {
      insertEvent.run(
        ev.eventCode,
        ev.name,
        ev.venue,
        ev.category,
        ev.dateTime,
        ev.ticketPrice,
        ev.seatsAvailable
      );
    }
  });

  runSeed();

  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get().count;
  console.log(`Seed complete. Users: ${userCount}, Events: ${eventCount}`);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
