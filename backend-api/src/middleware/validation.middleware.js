const jsend = require("../jsend");

const validate = (schemas) => {
  return async (req, res, next) => {
    try {
      // Check if schemas is properly formatted
      if (!schemas || typeof schemas !== "object") {
        console.error(
          "Invalid schemas object passed to validation middleware:",
          schemas
        );
        return jsend.error(res, "Validation configuration error", 500);
      }

      const validationResults = {};

      // Validate params if schema provided
      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          console.log("Params validation failed:", {
            input: req.params,
            errors: result.error?.errors || "Unknown error",
          });

          const errors = result.error?.errors
            ? result.error.errors.map((err) => ({
                field: err.path ? err.path.join(".") : "unknown",
                message: err.message || "Validation error",
              }))
            : [{ field: "params", message: "Validation failed" }];

          return jsend.fail(
            res,
            {
              message: "Invalid parameters",
              errors,
            },
            400
          );
        }
        validationResults.params = result.data;
        req.params = { ...req.params, ...result.data };
      }

      // Validate body if schema provided
      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          console.log("Body validation failed:", {
            input: req.body,
            errors: result.error?.errors || "Unknown error",
          });

          const errors = result.error?.errors
            ? result.error.errors.map((err) => ({
                field: err.path ? err.path.join(".") : "unknown",
                message: err.message || "Validation error",
              }))
            : [{ field: "body", message: "Validation failed" }];

          return jsend.fail(
            res,
            {
              message: "Invalid request body",
              errors,
            },
            400
          );
        }
        validationResults.body = result.data;
        req.body = result.data;
      }

      // Validate query if schema provided
      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          console.log("Query validation failed:", {
            input: req.query,
            errors: result.error?.errors || "Unknown error",
          });

          const errors = result.error?.errors
            ? result.error.errors.map((err) => ({
                field: err.path ? err.path.join(".") : "unknown",
                message: err.message || "Validation error",
              }))
            : [{ field: "query", message: "Validation failed" }];

          return jsend.fail(
            res,
            {
              message: "Invalid query parameters",
              errors,
            },
            400
          );
        }
        validationResults.query = result.data;
        req.query = result.data;
      }

      // Store validation results for debugging if needed
      req.validationResults = validationResults;

      next();
    } catch (error) {
      console.error("Validation middleware error:", error);
      console.error("Schemas object:", schemas);
      console.error("Request details:", {
        params: req.params,
        body: req.body,
        query: req.query,
      });

      return jsend.error(res, "Validation failed", 500, {
        error: error.message,
      });
    }
  };
};

module.exports = validate;
