const eventModel = require('../models/eventModel');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseNonNegativeNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function parseNonNegativeInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

function isValidDateTime(value) {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value));
}

function parseOptionalQueryString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function parseOptionalQueryNumber(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { valid: true, value: undefined };
  }
  const num = Number(value);
  return Number.isFinite(num) ? { valid: true, value: num } : { valid: false, value: undefined };
}

/**
 * Create a new event (Admin only).
 */
function createEvent(req, res) {
  const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } =
    req.body || {};

  if (
    !isNonEmptyString(eventCode) ||
    !isNonEmptyString(name) ||
    !isNonEmptyString(venue) ||
    !isNonEmptyString(category) ||
    !isValidDateTime(dateTime)
  ) {
    return res.status(400).json({ error: 'All event text fields and a valid dateTime are required' });
  }

  const parsedPrice = parseNonNegativeNumber(ticketPrice);
  const parsedSeats = parseNonNegativeInt(seatsAvailable);
  if (parsedPrice === null || parsedSeats === null) {
    return res.status(400).json({
      error: 'ticketPrice must be a non-negative number and seatsAvailable must be a non-negative integer',
    });
  }

  const normalizedCode = eventCode.trim();
  if (eventModel.findByCode(normalizedCode)) {
    return res.status(400).json({ error: 'Event code already exists' });
  }

  try {
    const created = eventModel.createEvent({
      eventCode: normalizedCode,
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      dateTime: dateTime.trim(),
      ticketPrice: parsedPrice,
      seatsAvailable: parsedSeats,
    });
    return res.status(201).json(created);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Event code already exists' });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * List all upcoming events.
 */
function getUpcomingEvents(req, res) {
  const events = eventModel.findUpcoming();
  return res.status(200).json(events);
}

/**
 * Filter events by query parameters.
 */
function searchEvents(req, res) {
  const minPrice = parseOptionalQueryNumber(req.query.minPrice);
  const maxPrice = parseOptionalQueryNumber(req.query.maxPrice);

  if (!minPrice.valid || !maxPrice.valid) {
    return res.status(400).json({ error: 'minPrice and maxPrice must be valid numbers' });
  }

  const events = eventModel.searchEvents({
    q: parseOptionalQueryString(req.query.q),
    name: parseOptionalQueryString(req.query.name),
    venue: parseOptionalQueryString(req.query.venue),
    category: parseOptionalQueryString(req.query.category),
    fromDate: parseOptionalQueryString(req.query.fromDate),
    toDate: parseOptionalQueryString(req.query.toDate),
    minPrice: minPrice.value,
    maxPrice: maxPrice.value,
  });

  return res.status(200).json(events);
}

/**
 * Update an existing event by ID (Admin only).
 */
function updateEvent(req, res) {
  const existing = eventModel.findById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const body = req.body || {};
  const nextEvent = { ...existing };

  for (const field of ['eventCode', 'name', 'venue', 'category']) {
    if (body[field] !== undefined) {
      if (!isNonEmptyString(body[field])) {
        return res.status(400).json({ error: `${field} must be a non-empty string` });
      }
      nextEvent[field] = body[field].trim();
    }
  }

  if (body.dateTime !== undefined) {
    if (!isValidDateTime(body.dateTime)) {
      return res.status(400).json({ error: 'dateTime must be a valid date' });
    }
    nextEvent.dateTime = body.dateTime.trim();
  }

  if (body.ticketPrice !== undefined) {
    const parsedPrice = parseNonNegativeNumber(body.ticketPrice);
    if (parsedPrice === null) {
      return res.status(400).json({ error: 'ticketPrice must be a non-negative number' });
    }
    nextEvent.ticketPrice = parsedPrice;
  }

  if (body.seatsAvailable !== undefined) {
    const parsedSeats = parseNonNegativeInt(body.seatsAvailable);
    if (parsedSeats === null) {
      return res.status(400).json({ error: 'seatsAvailable must be a non-negative integer' });
    }
    nextEvent.seatsAvailable = parsedSeats;
  }

  if (nextEvent.eventCode !== existing.eventCode && eventModel.findByCode(nextEvent.eventCode)) {
    return res.status(400).json({ error: 'Event code already exists' });
  }

  try {
    const updated = eventModel.updateEvent(existing.id, nextEvent);
    return res.status(200).json(updated);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Event code already exists' });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Delete an event by ID (Admin only).
 */
function deleteEvent(req, res) {
  const existing = eventModel.findById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Event not found' });
  }

  eventModel.deleteEvent(existing.id);
  return res.status(200).json({ message: 'Event deleted' });
}

/**
 * Add seats to an existing event (Admin only).
 */
function addSeats(req, res) {
  const { seats } = req.body || {};
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats <= 0) {
    return res.status(400).json({ error: 'seats must be a positive integer' });
  }

  const existing = eventModel.findById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const updated = eventModel.addSeats(existing.id, seats);
  return res.status(200).json(updated);
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
