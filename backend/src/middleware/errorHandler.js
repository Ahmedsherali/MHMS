function errorHandler(err, req, res, _next) {
  try {
    console.error('Unhandled error:', err);

    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired' });
    }

    if (err.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'A record with this value already exists',
      });
    }

    if (err.message && err.message.startsWith('CORS blocked')) {
      return res.status(403).json({ success: false, message: err.message });
    }

    const statusCode = err.statusCode || 500;
    const message =
      statusCode === 500
        ? 'Internal server error'
        : err.message || 'Something went wrong';

    return res.status(statusCode).json({ success: false, message });
  } catch (handlerError) {
    console.error('Error in error handler:', handlerError);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

module.exports = errorHandler;
