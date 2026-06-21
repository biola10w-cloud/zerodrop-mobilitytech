const winston = require('winston');

const transports = [
  new winston.transports.Console({
    silent: process.env.NODE_ENV === 'test',
    format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
  }),
];

// File transports are skipped in test runs so CI doesn't need a writable logs/ dir
if (process.env.NODE_ENV !== 'test') {
  transports.push(
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports,
});

module.exports = logger;
