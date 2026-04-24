const express = require("express");
const reportController = require("../controllers/report.controller");
const {
  authenticateToken,
  requireAdmin,
} = require("../middleware/auth.middleware");
const { reportUpload } = require("../middleware/upload.middleware");
const validate = require("../middleware/validation.middleware");
const { rateLimiter } = require("../middleware/rateLimiting.middleware");
const reportSchema = require("../schemas/report.schema");

const router = express.Router();

// Apply authentication to all report routes
router.use(authenticateToken);

// POST /reports - Create a new report with optional file upload
router.post(
  "/",
  rateLimiter,
  reportUpload, // Use centralized report upload middleware
  validate(reportSchema.createReport),
  reportController.createReport
);

// GET /reports/:rid - Get specific report (admin only)
router.get(
  "/:rid",
  rateLimiter,
  requireAdmin,
  validate(reportSchema.getReport),
  reportController.getReport
);

// GET /reports - Get all reports (admin only)
router.get(
  "/",
  rateLimiter,
  requireAdmin,
  validate(reportSchema.getAllReports),
  reportController.getAllReports
);

// DELETE /reports/:rid - Delete report (admin only)
router.delete(
  "/:rid",
  rateLimiter,
  requireAdmin,
  validate(reportSchema.deleteReport),
  reportController.deleteReport
);

module.exports = router;
