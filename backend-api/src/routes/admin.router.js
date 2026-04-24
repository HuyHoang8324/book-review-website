const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin.controller");
const {
  authenticateToken,
  requireAdmin,
} = require("../middleware/auth.middleware");
const {
  coverUpload,
  multipartPreprocessor,
} = require("../middleware/upload.middleware");
const validate = require("../middleware/validation.middleware");
const { rateLimiter } = require("../middleware/rateLimiting.middleware");
const adminSchemas = require("../schemas/admin.schema");

// Apply authentication middleware first, then admin middleware to all routes
router.use(authenticateToken);
router.use(requireAdmin);

// ========== USER MANAGEMENT ROUTES ==========
router.get(
  "/users",
  rateLimiter,
  validate(adminSchemas.getAllUsers),
  adminController.getAllUsers
);

router.delete(
  "/users/:uid",
  rateLimiter,
  validate(adminSchemas.deleteUser),
  adminController.deleteUser
);

// ========== CATEGORY MANAGEMENT ROUTES ==========
router.post(
  "/categories",
  rateLimiter,
  validate(adminSchemas.addCategory),
  adminController.addCategory
);


router.delete(
  "/categories/:cid",
  rateLimiter,
  validate(adminSchemas.deleteCategory),
  adminController.deleteCategory
);

// ========== BOOK MANAGEMENT ROUTES ==========
router.post(
  "/books",
  rateLimiter,
  coverUpload,
  multipartPreprocessor,
  validate(adminSchemas.addBook),
  adminController.addBook
);

router.put(
  "/books/:bid",
  rateLimiter,
  coverUpload,
  multipartPreprocessor,
  validate(adminSchemas.updateBook),
  adminController.updateBook
);

router.delete(
  "/books/:bid",
  rateLimiter,
  validate(adminSchemas.deleteBook),
  adminController.deleteBook
);

module.exports = router;
