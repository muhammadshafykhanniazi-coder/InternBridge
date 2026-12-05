const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { removeFile } = require('../utils/storage');

function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'This API route does not exist.' } });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    error = ApiError.badRequest('Some fields are invalid.', details);
  } else if (err instanceof mongoose.Error.CastError) {
    error = ApiError.badRequest(`Invalid value for ${err.path}.`);
  } else if (err && err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    error = ApiError.conflict(`That ${field} is already in use.`);
  } else if (err && err.type === 'entity.parse.failed') {
    error = ApiError.badRequest('Request body is not valid JSON.');
  }

  if (!(error instanceof ApiError)) {
    if (!env.isTest) console.error(err); // eslint-disable-line no-console
    error = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong on the server.');
  }

  // A request that failed must not leave its uploaded file behind on disk.
  if (req.file && req.file.filename) removeFile(req.file.filename);

  const body = { error: { code: error.code, message: error.message } };
  if (error.details) body.error.details = error.details;
  if (Number.isInteger(err?.attemptsLeft)) body.error.attemptsLeft = err.attemptsLeft;
  res.status(error.status).json(body);
}

module.exports = { errorHandler, notFoundHandler };
