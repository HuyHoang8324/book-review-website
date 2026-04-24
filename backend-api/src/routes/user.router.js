const express = require("express");
const userController = require("../controllers/user.controller");
const { authenticateToken } = require("../middleware/auth.middleware");
const {
  avatarUpload,
} = require("../middleware/upload.middleware");
const validate = require("../middleware/validation.middleware");
const { rateLimiter } = require("../middleware/rateLimiting.middleware");
const {
  getUserProfileSchema,
  updateUserProfileSchema,
  changePasswordSchema,
} = require("../schemas/user.schema");

const router = express.Router();

// Apply authentication to all user routes
router.use(authenticateToken);

// GET /users/:uid - Get user profile
router.get(
  "/:uid",
  rateLimiter,
  validate(getUserProfileSchema),
  userController.getUserProfile
);

// PUT /users/:uid - Update user profile (with optional avatar)
router.put(
  "/:uid",
  rateLimiter,
  avatarUpload,
  validate(updateUserProfileSchema),
  userController.updateUserProfile
);


// DELETE /users/:uid/avatar - Delete avatar
router.delete(
  "/:uid/avatar",
  rateLimiter,
  userController.deleteAvatar);

// PUT /users/:uid/password - Change user password
router.put(
  "/:uid/password",
  rateLimiter,
  validate(changePasswordSchema),
  userController.changePassword
);


module.exports = router;