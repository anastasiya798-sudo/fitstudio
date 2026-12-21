class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message || code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const badRequest = (message, code = 'BAD_REQUEST', details) => new ApiError(400, code, message, details);
const unauthorized = (message = 'Требуется авторизация') => new ApiError(401, 'UNAUTHORIZED', message);
const forbidden = (message = 'Недостаточно прав', details) => new ApiError(403, 'FORBIDDEN', message, details);
const notFound = (message = 'Не найдено') => new ApiError(404, 'NOT_FOUND', message);
const conflict = (message, code = 'CONFLICT', details) => new ApiError(409, code, message, details);

module.exports = { ApiError, badRequest, unauthorized, forbidden, notFound, conflict };
