const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');

// NOTE: this route is mounted with express.raw() in server.js BEFORE express.json(),
// which is required for Stripe's signature verification to work.
router.post('/webhook', paymentController.handleWebhook);

router.post('/:bookingId/intent', authenticate, authorize('CUSTOMER'), paymentController.createPaymentIntent);

module.exports = router;
