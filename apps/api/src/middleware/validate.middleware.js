import { ZodError } from "zod";
import ApiError from "../utils/ApiError.js";

export function validate(schema) {
  return (req, _res, next) => {
    try {
      const target = schema.shape && (schema.shape.body || schema.shape.params || schema.shape.query)
        ? { body: req.body, params: req.params, query: req.query }
        : req.body;

      const parsed = schema.parse(target);

      if (schema.shape && (schema.shape.body || schema.shape.params || schema.shape.query)) {
        if (parsed.body !== undefined) req.body = parsed.body;
        if (parsed.params !== undefined) req.params = parsed.params;
        if (parsed.query !== undefined) req.query = parsed.query;
      } else {
        req.body = parsed;
      }

      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }));
        const summary = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join("; ");
        return next(new ApiError(400, summary || "Validation failed", details));
      }
      return next(err);
    }
  };
}

export default validate;
