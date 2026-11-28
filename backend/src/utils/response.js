function sendSuccess(res, statusCode, message, data) {
  return res.status(statusCode).json({
    success: true,
    status_code: statusCode,
    message,
    data,
  });
}

function sendError(res, statusCode, code, message, details = null) {
  return res.status(statusCode).json({
    success: false,
    status_code: statusCode,
    error: {
      code,
      message,
      details,
    },
  });
}

module.exports = { sendSuccess, sendError };
