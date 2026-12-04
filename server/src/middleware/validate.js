import { HttpError } from '../errors.js';

// Checks the request against zod schemas before the route handler runs.
// Usage: validate({ body: someSchema, params: otherSchema, query: ... })
// The parsed (and type-converted) values are placed on req.valid, so
// handlers only ever read data that has passed validation.
export function validate(schemas) {
  return (req, res, next) => {
    req.valid = {};
    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;

      const result = schemas[part].safeParse(req[part] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));
        throw new HttpError(400, 'Validation failed', details);
      }
      req.valid[part] = result.data;
    }
    next();
  };
}
