import multer from 'multer'

/**
 * Handle unmatched routes by forwarding a 404 error.
 */
export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`)
  res.status(404)
  next(error)
}

/**
 * Centralized Express error handler.
 */
export const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      message: err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 5 MB per document)' : err.message,
    })
  }

  if (err?.message?.includes('Invalid file type')) {
    return res.status(400).json({ message: err.message })
  }

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500
  return res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  })
}
