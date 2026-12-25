import multer from 'multer';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Uploaded file exceeds the maximum allowed size.' });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource identifier format.' });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'resource';
    return res.status(409).json({ error: `A duplicate ${field} entry already exists.` });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ error: messages.join(' ') || 'Validation failed.' });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    error: statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred. Please try again.'
      : err.message || 'Internal server error.',
  });
}
