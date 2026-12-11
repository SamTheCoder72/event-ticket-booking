const db = require('../config/db');

const EVENT_COLUMNS =
  'id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable';

function findById(id) {
  return db.prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE id = ?`).get(id);
}

function findByCode(eventCode) {
  return db
    .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE eventCode = ?`)
    .get(eventCode);
}

function createEvent({ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }) {
  const result = db
    .prepare(
      `INSERT INTO events (eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable);

  return findById(result.lastInsertRowid);
}

function findUpcoming() {
  return db
    .prepare(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE datetime(dateTime) >= datetime('now')
       ORDER BY datetime(dateTime) ASC`
    )
    .all();
}

function searchEvents({ q, name, venue, category, fromDate, toDate, minPrice, maxPrice }) {
  const conditions = [];
  const params = [];

  if (q) {
    conditions.push('(LOWER(name) LIKE LOWER(?) OR LOWER(venue) LIKE LOWER(?))');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (name) {
    conditions.push('LOWER(name) LIKE LOWER(?)');
    params.push(`%${name}%`);
  }
  if (venue) {
    conditions.push('LOWER(venue) LIKE LOWER(?)');
    params.push(`%${venue}%`);
  }
  if (category) {
    conditions.push('LOWER(category) = LOWER(?)');
    params.push(category);
  }
  if (fromDate) {
    conditions.push('datetime(dateTime) >= datetime(?)');
    params.push(fromDate);
  }
  if (toDate) {
    const normalizedToDate = /^\d{4}-\d{2}-\d{2}$/.test(toDate)
      ? `${toDate}T23:59:59.999Z`
      : toDate;
    conditions.push('datetime(dateTime) <= datetime(?)');
    params.push(normalizedToDate);
  }
  if (minPrice !== undefined) {
    conditions.push('ticketPrice >= ?');
    params.push(minPrice);
  }
  if (maxPrice !== undefined) {
    conditions.push('ticketPrice <= ?');
    params.push(maxPrice);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return db
    .prepare(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       ${whereClause}
       ORDER BY datetime(dateTime) ASC`
    )
    .all(...params);
}

function updateEvent(id, { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }) {
  db.prepare(
    `UPDATE events
     SET eventCode = ?, name = ?, venue = ?, category = ?, dateTime = ?, ticketPrice = ?, seatsAvailable = ?
     WHERE id = ?`
  ).run(eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, id);

  return findById(id);
}

function deleteEvent(id) {
  const result = db.prepare('DELETE FROM events WHERE id = ?').run(id);
  return result.changes > 0;
}

function addSeats(id, seats) {
  db.prepare('UPDATE events SET seatsAvailable = seatsAvailable + ? WHERE id = ?').run(seats, id);
  return findById(id);
}

module.exports = {
  findById,
  findByCode,
  createEvent,
  findUpcoming,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
