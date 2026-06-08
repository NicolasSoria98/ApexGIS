require('dotenv').config();

const REQUIRED = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'DB_HOST',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
];

const missing = REQUIRED.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`[config] Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

module.exports = {
  server: {
    nodeEnv: process.env.NODE_ENV || 'development',
    port:    parseInt(process.env.PORT, 10) || 4000,
  },
  db: {
    host:     process.env.DB_HOST,
    port:     parseInt(process.env.DB_PORT, 10) || 5432,
    name:     process.env.DB_NAME,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    poolMin:  parseInt(process.env.DB_POOL_MIN, 10) || 2,
    poolMax:  parseInt(process.env.DB_POOL_MAX, 10) || 10,
  },
  jwt: {
    accessSecret:     process.env.JWT_ACCESS_SECRET,
    accessExpiresIn:  process.env.JWT_ACCESS_EXPIRES_IN  || '15m',
    refreshSecret:    process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  admin: {
    email:     process.env.ADMIN_EMAIL     || 'admin@apexgis.com',
    password:  process.env.ADMIN_PASSWORD  || 'Admin1234!',
    firstName: process.env.ADMIN_FIRST_NAME || 'Admin',
    lastName:  process.env.ADMIN_LAST_NAME  || 'ApexGIS',
  },
};
