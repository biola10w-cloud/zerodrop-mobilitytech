const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', authenticate, authorize('CUSTOMER'), bookingController.createBooking);
router.get('/', authenticate, bookingController.listBookings);
router.get('/:id', authenticate, bookingController.getBooking);
router.patch('/:id/status', authenticate, authorize('TECHNICIAN', 'ADMIN'), bookingController.updateStatus);
router.post('/:id/cancel', authenticate, bookingController.cancelBooking);
router.post(
  '/:id/photo/:type',
  authenticate,
  authorize('TECHNICIAN', 'ADMIN'),
  upload.single('photo'),
  bookingController.uploadPhoto
);
router.post('/:id/review', authenticate, authorize('CUSTOMER'), bookingController.leaveReview);

module.exports = router;
