const morgan = require('morgan');
const logger = require('../shared/utils/logger');

const stream = {
  write: (message) => logger.info(message.trim()),
};

const requestLogger = morgan(
  ':method :url :status :res[content-length]b - :response-time ms',
  {
    stream,
    skip: () => process.env.NODE_ENV === 'test',
  }
);

module.exports = requestLogger;
