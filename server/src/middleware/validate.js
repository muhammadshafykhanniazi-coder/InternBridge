const ApiError = require('../utils/ApiError');

// validate({ body, params, query }) where each is a Zod schema.
// Parsed (cleaned) values go to req.body and req.valid.{params,query}.
function validate(schemas) {
  return function validateRequest(req, res, next) {
    req.valid = {};
    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((i) => ({ field: [part, ...i.path].join('.'), message: i.message }));
        throw ApiError.badRequest('Some fields are invalid.', details);
      }
      if (part === 'body') req.body = result.data;
      req.valid[part] = result.data;
    }
    next();
  };
}

module.exports = validate;
