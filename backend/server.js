require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { getCorsOptions } = require('./src/config/cors');
const { initRuntimeDirs } = require('./src/utils/paths');
const { disconnectDatabase } = require('./src/config/database');
const errorHandler = require('./src/middleware/errorHandler');

const authRoutes = require('./src/routes/authRoutes');
const hallRoutes = require('./src/routes/hallRoutes');
const menuRoutes = require('./src/routes/menuRoutes');
const pricingRoutes = require('./src/routes/pricingRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const cateringRoutes = require('./src/routes/cateringRoutes');
const expenseRoutes = require('./src/routes/expenseRoutes');
const employeeRoutes = require('./src/routes/employeeRoutes');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

try {
  initRuntimeDirs();
} catch (error) {
  if (process.env.NODE_ENV === 'production') {
    console.warn('Warning: initRuntimeDirs failed in production (non-fatal):', error.message);
  } else {
    console.error('Failed to initialize runtime directories on startup:', error);
    process.exit(1);
  }
}

app.use(cors(getCorsOptions()));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => {
  try {
    res.json({ success: true, message: 'MHMS API is running' });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({ success: false, message: 'Health check failed' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/halls', hallRoutes);
app.use('/api/menu-packages', menuRoutes);
app.use('/api/pricing-settings', pricingRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/catering-orders', cateringRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/employees', employeeRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

const server = app.listen(PORT, HOST, () => {
  console.log(`MHMS backend running on http://${HOST}:${PORT}`);
});

async function shutdown(signal) {
  try {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await disconnectDatabase();
        process.exit(0);
      } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
      }
    });
  } catch (error) {
    console.error('Shutdown error:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = app;
