import { badRequest } from '../lib/httpError.js';

/** validate req.body against a zod schema; replaces body with the parsed value */
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_';
      fields[key] ??= issue.message;
    }
    return next(badRequest('Check the highlighted fields', { fields }));
  }
  req.body = result.data;
  next();
};
