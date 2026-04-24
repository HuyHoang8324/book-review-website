const reportService = require("../services/reportService");
const { sendSuccessResponse, cleanupFile } = require("../utils/helpers");

const reportController = {
  /**
   * POST /reports
   */
  createReport: async (req, res, next) => {
    try {
      const { rtype, rcontent } = req.body;
      const rproof = req.file ? req.file.filename : null;

      const result = await reportService.createReport(
        req.user.uid,
        rtype,
        rcontent,
        rproof,
        req
      );

      return sendSuccessResponse(res, result, result.message, 201);
    } catch (error) {
      cleanupFile(req.file?.path);
      next(error);
    }
  },

  /**
   * GET /reports/:rid (admin only)
   */
  getReport: async (req, res, next) => {
    try {
      const { rid } = req.params;

      const report = await reportService.getReport(rid, req);

      return sendSuccessResponse(res, report);
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /reports (admin only)
   */
  getAllReports: async (req, res, next) => {
    try {
      const { page = 1, limit = 10, rtype } = req.query;

      const result = await reportService.getAllReports(
        parseInt(page),
        parseInt(limit),
        rtype,
        req
      );

      return sendSuccessResponse(res, result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /reports/:rid (admin only)
   */
  deleteReport: async (req, res, next) => {
    try {
      const { rid } = req.params;

      const result = await reportService.deleteReport(rid);

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = reportController;
