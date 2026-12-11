const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/me', authenticate, bookingController.getMyBookings);
router.post('/:id/cancel', authenticate, bookingController.cancelBooking);

module.exports = router;
