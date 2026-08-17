function normalizeOrigin(origin) {
  return origin ? origin.trim().replace(/\/$/, '') : '';
}

function getCorsOptions() {
  try {
    const configuredOrigins = [
      ...(process.env.CORS_ORIGINS || '').split(','),
      process.env.CLIENT_URL,
      process.env.PRODUCTION_CLIENT_URL,
    ]
      .map(normalizeOrigin)
      .filter(Boolean);

    const allowedOrigins = [...new Set(configuredOrigins)];

    return {
      origin(origin, callback) {
        try {
          // Requests without an Origin header are allowed for health checks,
          // server-to-server calls, and local CLI tooling.
          if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
            return callback(null, true);
          }

          return callback(new Error(`CORS blocked for origin: ${origin}`));
        } catch (error) {
          console.error('CORS origin check error:', error);
          return callback(error);
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    };
  } catch (error) {
    console.error('Failed to build CORS options:', error);
    throw error;
  }
}

module.exports = { getCorsOptions };
