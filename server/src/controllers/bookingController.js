const bookingModel = require('../models/bookingModel');

/**
 * Book tickets for an event for the authenticated user.
 */
function bookEvent(req, res) {
  const { tickets } = req.body || {};
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets <= 0) {
    return res.status(400).json({ error: 'tickets must be a positive integer' });
  }

  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'Invalid event ID' });
  }

  const result = bookingModel.bookTicketsAtomic({
    userId: req.user.id,
    eventId,
    tickets,
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  return res.status(201).json(result.booking);
}

/**
 * List all bookings with joined user and event details (Admin only).
 */
function getAllBookings(req, res) {
  const bookings = bookingModel.findAll();
  return res.status(200).json(bookings);
}

/**
 * List bookings belonging to the authenticated user.
 */
function getMyBookings(req, res) {
  const bookings = bookingModel.findByUserId(req.user.id);
  return res.status(200).json(bookings);
}

/**
 * Cancel a booking owned by the authenticated user before the event starts.
 */
function cancelBooking(req, res) {
  const bookingId = Number(req.params.id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({ error: 'Invalid booking ID' });
  }

  const result = bookingModel.cancelBookingAtomic({
    bookingId,
    userId: req.user.id,
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  return res.status(200).json(result.booking);
}

module.exports = {
  bookEvent,
  getAllBookings,
  getMyBookings,
  cancelBooking,
};
