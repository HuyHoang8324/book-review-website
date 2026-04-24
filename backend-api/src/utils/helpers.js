// src/utils/helpers.js
const fs = require("fs");
const jsend = require("../jsend");
const ApiError = require("../api-error");

/**
 * Validate ID parameters
 * Eliminates 4+ duplicate implementations
 */
const validateIdParameter = (id, paramName = "ID") => {
  if (!id || isNaN(id) || parseInt(id) <= 0) {
    throw new ApiError(400, `Valid ${paramName} is required`);
  }
  return parseInt(id);
};

/**
 * Clean up uploaded file
 * Centralized file cleanup utility
 */
const cleanupFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      console.log(`Cleaned up file: ${filePath}`);
    } catch (error) {
      console.error("File cleanup error:", error);
    }
  }
};

/**
 * Create paginated response
 * Eliminates duplicate pagination response logic
 */
const createPaginatedResponse = (
  res,
  data,
  paginator,
  totalRecords,
  dataKey = "data"
) => {
  return jsend.success(res, {
    [dataKey]: data,
    ...paginator.getMetadata(totalRecords),
  });
};

/**
 * Validate user access (used in multiple controllers)
 */
const validateUserAccess = (req, uid) => {
  const validatedUid = validateIdParameter(uid, "user ID");

  if (req.user.uid !== validatedUid && req.user.role !== "admin") {
    throw new ApiError(403, "Access denied");
  }

  return validatedUid;
};



/**
 * Standard success response with optional data transformation
 */
const sendSuccessResponse = (res, data, message = null, statusCode = 200) => {
  const response = { ...data };
  if (message) response.message = message;
  return jsend.success(res, response, statusCode);
};

module.exports = {
  validateIdParameter,
  cleanupFile,
  createPaginatedResponse,
  validateUserAccess,
  sendSuccessResponse,
};
