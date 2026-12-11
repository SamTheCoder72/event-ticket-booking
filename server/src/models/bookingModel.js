const db = require('../config/db');

const BOOKING_COLUMNS =
  'id, userId, eventId, tickets, totalPrice, status, bookingTime';

function findById(id) {
  return db.prepare(`SELECT ${BOOKING_COLUMNS} FROM bookings WHERE id = ?`).get(id);
}

function findAll() {
  return db
    .prepare(
      `SELECT
         b.id,
         b.userId,
         u.name AS userName,
         u.email AS userEmail,
         b.eventId,
         e.eventCode,
         e.name AS eventTitle,
         e.dateTime AS eventDate,
         b.tickets,
         b.totalPrice,
         b.status,
         b.bookingTime AS createdAt
       FROM bookings b
       JOIN users u ON u.id = b.userId
       JOIN events e ON e.id = b.eventId
       ORDER BY b.bookingTime DESC, b.id DESC`
    )
    .all();
}

function findByUserId(userId) {
  return db
    .prepare(
      `SELECT
         b.id,
         b.userId,
         b.eventId,
         b.tickets,
         b.totalPrice,
         b.status,
         b.bookingTime,
         e.eventCode,
         e.name AS eventName,
         e.venue,
         e.category,
         e.dateTime,
         e.ticketPrice
       FROM bookings b
       JOIN events e ON e.id = b.eventId
       WHERE b.userId = ?
       ORDER BY b.id DESC`
    )
    .all(userId);
}

/**
 * Atomically book tickets using an IMMEDIATE SQLite transaction to prevent over-booking.
 */
function bookTicketsAtomic({ userId, eventId, tickets }) {
  const tx = db.transaction(() => {
    const event = db
      .prepare('SELECT id, ticketPrice, dateTime, seatsAvailable FROM events WHERE id = ?')
      .get(eventId);

    if (!event) {
      return { status: 404, error: 'Event not found' };
    }

    if (Date.parse(event.dateTime) <= Date.now()) {
      return { status: 400, error: 'Cannot book a past event' };
    }

    const seatUpdate = db
      .prepare(
        'UPDATE events SET seatsAvailable = seatsAvailable - ? WHERE id = ? AND seatsAvailable >= ?'
      )
      .run(tickets, event.id, tickets);

    if (seatUpdate.changes === 0) {
      return { status: 400, error: 'Not enough seats available' };
    }

    const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
    const insertResult = db
      .prepare(
        `INSERT INTO bookings (userId, eventId, tickets, totalPrice, status)
         VALUES (?, ?, ?, ?, 'confirmed')`
      )
      .run(userId, event.id, tickets, totalPrice);

    return { status: 201, booking: findById(insertResult.lastInsertRowid) };
  });

  return tx.immediate();
}

/**
 * Atomically cancel a confirmed booking before the event starts and restore seats.
 */
function cancelBookingAtomic({ bookingId, userId }) {
  const tx = db.transaction(() => {
    const booking = findById(bookingId);
    if (!booking) {
      return { status: 404, error: 'Booking not found' };
    }

    if (booking.userId !== userId) {
      return { status: 403, error: 'Not authorized to cancel this booking' };
    }

    if (booking.status === 'cancelled') {
      return { status: 400, error: 'Booking is already cancelled' };
    }

    const event = db
      .prepare('SELECT id, dateTime FROM events WHERE id = ?')
      .get(booking.eventId);
    if (!event) {
      return { status: 404, error: 'Event not found' };
    }

    if (Date.parse(event.dateTime) <= Date.now()) {
      return { status: 400, error: 'Cannot cancel booking after event has started' };
    }

    const cancelUpdate = db
      .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
      .run(booking.id);

    if (cancelUpdate.changes === 0) {
      return { status: 400, error: 'Booking is already cancelled' };
    }

    db.prepare('UPDATE events SET seatsAvailable = seatsAvailable + ? WHERE id = ?').run(
      booking.tickets,
      booking.eventId
    );

    return { status: 200, booking: findById(booking.id) };
  });

  return tx.immediate();
}

module.exports = {
  findById,
  findAll,
  findByUserId,
  bookTicketsAtomic,
  cancelBookingAtomic,
};
