const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { avatarUpload } = require("../middleware/upload.middleware");
const validate = require("../middleware/validation.middleware");
const { rateLimiter } = require("../middleware/rateLimiting.middleware");
const authSchemas = require("../schemas/auth.schema");

// POST /register - with validation and avatar upload support
router.post(
  "/register",
  rateLimiter,
  avatarUpload, // Use centralized avatar upload middleware
  validate(authSchemas.register), 
  authController.register
);

// POST /login - with validation
router.post(
  "/login",
  rateLimiter,
  validate(authSchemas.login),
  authController.login
);

module.exports = router;
