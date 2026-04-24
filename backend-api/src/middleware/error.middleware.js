const jsend = require("../jsend");
const ApiError = require("../api-error");
const { cleanupFile } = require("../utils/helpers");

const errorHandler = (err, req, res, next) => {
  // Don't log errors in test environment
  if (process.env.NODE_ENV !== "test") {
    console.error("Error caught by middleware:", {
      message: err.message,
      code: err.code,
      constraint: err.constraint,
      detail: err.detail,
    });
  }

  // Clean up uploaded file on any error if file exists
  if (req.file?.path) {
    cleanupFile(req.file.path);
  }

  // Handle ApiError instances (our custom errors)
  if (err instanceof ApiError) {
    return jsend.fail(res, { message: err.message }, err.statusCode);
  }

  // Handle Multer errors (file upload errors) - ENHANCED
  if (
    err instanceof require("multer").MulterError ||
    err.code?.startsWith("LIMIT_")
  ) {
    const multerErrorMessages = {
      LIMIT_FILE_SIZE: "File too large. Maximum size exceeded.",
      LIMIT_UNEXPECTED_FILE: "Unexpected file field. Check field name.",
      LIMIT_FILE_COUNT: "Too many files uploaded.",
      LIMIT_PART_COUNT: "Too many parts in multipart form.",
      LIMIT_FIELD_KEY: "Field name too long.",
      LIMIT_FIELD_VALUE: "Field value too long.",
      LIMIT_FIELD_COUNT: "Too many fields.",
    };

    const message =
      multerErrorMessages[err.code] || `Upload error: ${err.message}`;
    return jsend.fail(res, { message }, 400);
  }

  // Handle file type validation errors (from custom file filters)
  if (err.message && err.message.includes("Invalid file type")) {
    return jsend.fail(res, { message: err.message }, 400);
  }

  // Handle JWT errors (centralized from auth middlewares)
  if (err.name === "JsonWebTokenError") {
    return jsend.fail(res, { message: "Invalid token" }, 401);
  }

  if (err.name === "TokenExpiredError") {
    return jsend.fail(res, { message: "Token expired" }, 401);
  }

  // Handle validation errors
  if (err.name === "ValidationError") {
    return jsend.fail(res, { message: err.message }, 400);
  }

  // Handle database errors with better messages
  if (err.code === "23505") {
    // PostgreSQL unique violation
    let message = "Duplicate entry";

    if (err.constraint) {
      if (err.constraint.includes("username")) {
        message = "Username already exists";
      } else if (err.constraint.includes("email")) {
        message = "Email already exists";
      } else if (err.constraint.includes("notification")) {
        message = "Notification already exists";
      } else if (err.constraint.includes("category")) {
        message = "Category already exists";
      } else if (err.constraint.includes("pkey")) {
        message = "Record already exists";
      }
    }

    return jsend.fail(res, { message }, 409);
  }

  if (err.code === "23503") {
    // PostgreSQL foreign key violation
    return jsend.fail(res, { message: "Referenced record not found" }, 400);
  }

  if (err.code === "23514") {
    // PostgreSQL check constraint violation
    return jsend.fail(res, { message: "Invalid data format" }, 400);
  }

  if (err.code === "23502") {
    // PostgreSQL not null violation
    return jsend.fail(res, { message: "Required field is missing" }, 400);
  }

  if (err.code === "42P01") {
    // PostgreSQL undefined table
    return jsend.error(res, "Database table not found", 500);
  }

  if (err.code === "42703") {
    // PostgreSQL undefined column
    return jsend.error(res, "Database column not found", 500);
  }

  // Handle syntax errors (malformed JSON)
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return jsend.fail(res, { message: "Invalid JSON format" }, 400);
  }

  // Handle request entity too large
  if (err.type === "entity.too.large") {
    return jsend.fail(res, { message: "Request entity too large" }, 413);
  }

  // Handle timeout errors
  if (err.code === "TIMEOUT" || err.code === "ETIMEDOUT") {
    return jsend.error(res, "Request timeout", 408);
  }

  // Handle connection errors
  if (err.code === "ECONNREFUSED" || err.code === "ENOTFOUND") {
    return jsend.error(res, "Service unavailable", 503);
  }

  // Default error response
  const statusCode = err.statusCode || err.status || 500;
  const message =
    process.env.NODE_ENV === "development"
      ? err.message
      : "Internal server error";

  return jsend.error(res, message, statusCode, {
    error:
      process.env.NODE_ENV === "development"
        ? {
            message: err.message,
            stack: err.stack,
            code: err.code,
            constraint: err.constraint,
          }
        : undefined,
  });
};

module.exports = { errorHandler };
