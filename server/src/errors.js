export function fail(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

// Express 4 does not forward a rejected async route to the error handler.
// Every async route is wrapped so a throw becomes next(err) and one JSON shape.
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err.name === "ZodError") {
    const message = err.issues.map((issue) => issue.message).join(" ");
    res.status(400).json({ error: { code: "VALIDATION", message } });
    return;
  }

  if (err.name === "MulterError") {
    const message = err.code === "LIMIT_FILE_SIZE"
      ? "The file is larger than 8 MB."
      : "The upload could not be read.";
    res.status(400).json({ error: { code: "VALIDATION", message } });
    return;
  }

  if (err.code === 11000) {
    res.status(409).json({
      error: { code: "DUPLICATE", message: "An account with that email already exists." },
    });
    return;
  }

  const status = err.status || 500;
  if (status >= 500) {
    // A missing Places or model key is expected. Log one line, not a stack trace.
    if (typeof err.code === "string" && err.code !== "INTERNAL") {
      console.error(`${err.code}: ${err.message}`);
    } else {
      console.error(err);
    }
  }

  const code = typeof err.code === "string" ? err.code : "INTERNAL";
  // fail() sets a string code and a message the user can act on, including 503.
  // An unexpected crash has no code, so the browser does not see a stack trace.
  const message = code === "INTERNAL"
    ? "Something went wrong on the server."
    : err.message;

  res.status(status).json({ error: { code, message } });
}
