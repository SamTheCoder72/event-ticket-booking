const express = require('express');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', eventController.getUpcomingEvents);
router.get('/search', eventController.searchEvents);
router.post('/', authenticate, requireAdmin, eventController.createEvent);
router.put('/:id', authenticate, requireAdmin, eventController.updateEvent);
router.delete('/:id', authenticate, requireAdmin, eventController.deleteEvent);
router.post('/:id/book', authenticate, bookingController.bookEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, eventController.addSeats);

module.exports = router;
