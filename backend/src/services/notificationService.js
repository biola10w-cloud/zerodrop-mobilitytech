const sgMail = require('@sendgrid/mail');
const logger = require('../utils/logger');

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

async function sendEmail(to, subject, text) {
  if (!process.env.SENDGRID_API_KEY) {
    logger.info(`[email skipped - no SENDGRID_API_KEY] to=${to} subject=${subject}`);
    return;
  }
  try {
    await sgMail.send({ to, from: 'no-reply@zerodrop.app', subject, text });
  } catch (err) {
    logger.error(`SendGrid error: ${err.message}`);
  }
}

async function sendPush(deviceToken, title, body, data = {}) {
  if (!process.env.FCM_SERVER_KEY || !deviceToken) {
    logger.info(`[push skipped] title=${title}`);
    return;
  }
  try {
    await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `key=${process.env.FCM_SERVER_KEY}`,
      },
      body: JSON.stringify({
        to: deviceToken,
        notification: { title, body },
        data,
      }),
    });
  } catch (err) {
    logger.error(`FCM error: ${err.message}`);
  }
}

module.exports = { sendEmail, sendPush };
