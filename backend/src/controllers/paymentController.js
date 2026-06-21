const Stripe = require('stripe');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// --- Customer initiates payment for a booking ---
async function createPaymentIntent(req, res, next) {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: req.params.bookingId } });
    if (!booking) return next(new AppError(req.t('booking.notFound'), 404));
    if (booking.customerId !== req.user.id) return next(new AppError('Insufficient permissions', 403));

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(Number(booking.price) * 100), // Stripe expects the smallest currency unit
      currency: booking.currency.toLowerCase(),
      metadata: { bookingId: booking.id },
      automatic_payment_methods: { enabled: true },
    });

    res.json({ success: true, data: { clientSecret: intent.client_secret, paymentIntentId: intent.id } });
  } catch (err) {
    next(err);
  }
}

// --- Stripe webhook: source of truth for payment status, never trust the client ---
async function handleWebhook(req, res) {
  const signature = req.headers['stripe-signature'];
  let event;

  try {
    // req.body is the raw Buffer here because this route is mounted before express.json()
    event = stripe.webhooks.constructEvent(req.body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    logger.error(`Stripe webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const intent = event.data.object;
        const bookingId = intent.metadata.bookingId;

        await prisma.payment.upsert({
          where: { bookingId },
          update: { status: 'succeeded', stripePaymentId: intent.id, amount: intent.amount / 100, currency: intent.currency },
          create: {
            bookingId,
            stripePaymentId: intent.id,
            amount: intent.amount / 100,
            currency: intent.currency,
            status: 'succeeded',
          },
        });
        break;
      }
      case 'payment_intent.payment_failed': {
        const intent = event.data.object;
        const bookingId = intent.metadata.bookingId;

        await prisma.payment.upsert({
          where: { bookingId },
          update: { status: 'failed', stripePaymentId: intent.id, amount: intent.amount / 100, currency: intent.currency },
          create: {
            bookingId,
            stripePaymentId: intent.id,
            amount: intent.amount / 100,
            currency: intent.currency,
            status: 'failed',
          },
        });
        break;
      }
      default:
        logger.info(`Unhandled Stripe event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (err) {
    logger.error(`Webhook handling error: ${err.message}`);
    res.status(500).json({ received: false });
  }
}

module.exports = { createPaymentIntent, handleWebhook };
