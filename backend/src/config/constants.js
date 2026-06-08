const ROLES = Object.freeze({
  ADMIN:          'ADMIN',
  CLIENT_SUCCESS: 'CLIENT_SUCCESS',
  CLIENT:         'CLIENT',
});

const HTTP_STATUS = Object.freeze({
  OK:                    200,
  CREATED:               201,
  NO_CONTENT:            204,
  BAD_REQUEST:           400,
  UNAUTHORIZED:          401,
  FORBIDDEN:             403,
  NOT_FOUND:             404,
  CONFLICT:              409,
  UNPROCESSABLE_ENTITY:  422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE:   503,
});

const TOKEN_TYPES = Object.freeze({
  ACCESS:  'access',
  REFRESH: 'refresh',
});

const SIMULATION_STATUS = Object.freeze({
  DRAFT:     'DRAFT',
  ACTIVE:    'ACTIVE',
  PAUSED:    'PAUSED',
  COMPLETED: 'COMPLETED',
});

const CONTACT_STATUS = Object.freeze({
  OPEN:    'OPEN',
  CLOSED:  'CLOSED',
  PENDING: 'PENDING',
});

const CONTACT_CHANNELS = Object.freeze({
  PHONE:     'PHONE',
  EMAIL:     'EMAIL',
  CHAT:      'CHAT',
  WHATSAPP:  'WHATSAPP',
});

module.exports = {
  ROLES,
  HTTP_STATUS,
  TOKEN_TYPES,
  SIMULATION_STATUS,
  CONTACT_STATUS,
  CONTACT_CHANNELS,
};
