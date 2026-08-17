const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const auth = require('../middleware/auth');
const {
  getAllBookings,
  getBookingById,
  getCalendarSummary,
  createBooking,
  updateBooking,
  deleteBooking,
} = require('../controllers/bookingController');

const router = express.Router();

router.use(auth);
router.get('/calendar/summary', asyncHandler(getCalendarSummary));
router.get('/', asyncHandler(getAllBookings));
router.get('/:id', asyncHandler(getBookingById));
router.post('/', asyncHandler(createBooking));
router.put('/:id', asyncHandler(updateBooking));
router.delete('/:id', asyncHandler(deleteBooking));

module.exports = router;
