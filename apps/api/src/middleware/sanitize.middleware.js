function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (!isPlainObject(value)) {
    return value;
  }

  const cleaned = {};
  for (const [key, val] of Object.entries(value)) {
    // Strip MongoDB operators ($...), dot-notation keys, and prototype pollution keys.
    if (
      key.startsWith("$") ||
      key.includes(".") ||
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype"
    ) {
      continue;
    }
    cleaned[key] = sanitizeValue(val);
  }
  return cleaned;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && isPlainObject(req.body)) {
    req.body = sanitizeValue(req.body);
  }

  if (req.params && isPlainObject(req.params)) {
    req.params = sanitizeValue(req.params);
  }

  if (req.query && isPlainObject(req.query)) {
    const cleanedQuery = sanitizeValue(req.query);
    for (const key of Object.keys(req.query)) {
      delete req.query[key];
    }
    Object.assign(req.query, cleanedQuery);
  }

  next();
}

export default sanitizeRequest;
