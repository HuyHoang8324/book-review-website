// src/services/reportService.js - Direct Database Queries
const db = require("../../database/database");
const imageUtils = require("../utils/imageUtils");
const { validateIdParameter, cleanupFile } = require("../utils/helpers");
const Paginator = require("../utils/paginator");
const ApiError = require("../api-error");
const path = require("path");

class ReportService {
  /**
   * Create new report
   */
  async createReport(uid, rtype, rcontent, rproof, req) {

    try {
      const [report] = await db("report")
        .insert({
          uid,
          rtype, 
          rcontent, 
          rproof,
        })
        .returning("*");

      const reportWithUrls = imageUtils.addReportImageUrls(req, report);

      return {
        message: "Report created successfully",
        report: reportWithUrls,
      };
    } catch (error) {
      // Cleanup uploaded proof on error
      if (rproof) {
        const proofPath = path.join(__dirname, "../../uploads/reports", rproof);
        cleanupFile(proofPath);
      }
      throw error;
    }
  }

  /**
   * Get specific report (admin only)
   */
  async getReport(rid, req) {

    const validatedRid = validateIdParameter(rid, "report ID");

    const report = await db("report")
      .join("users", "report.uid", "users.uid")
      .where("report.rid", validatedRid)
      .select("report.*", "users.username as reporter_username")
      .first();

    if (!report) {
      throw new ApiError(404, "Report not found");
    }

    return imageUtils.addReportImageUrls(req, report);
  }

  /**
   * Get all reports with pagination and filtering (admin only)
   */
  async getAllReports( page, limit, rtype, req) {

    const paginator = new Paginator(page, limit);

    const query = db("report")
      .join("users", "report.uid", "users.uid")
      .select(
        db.raw("COUNT(*) OVER() AS record_count"),
        "report.*",
        "users.username as reporter_username"
      );

    // Apply filter if provided
    if (rtype) {
      query.where("report.rtype", rtype);
    }

    const results = await query
      .orderBy("report.rid", "desc")
      .limit(paginator.limit)
      .offset(paginator.offset);

    const totalRecords =
      results.length > 0 ? parseInt(results[0].record_count) : 0;

    // Remove record_count from results and add image URLs
    const reports = results.map(({ record_count, ...report }) => report);
    const reportsWithUrls = imageUtils.addReportsImageUrls(req, reports);

    return {
      reports: reportsWithUrls,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalRecords / limit),
        totalReports: totalRecords,
        limit,
      },
    };
  }

  /**
   * Delete report (admin only)
   */
  async deleteReport(rid) {

    const validatedRid = validateIdParameter(rid, "report ID");

    // Get report proof before deletion
    const report = await db("report")
      .where("rid", validatedRid)
      .select("rproof")
      .first();

    if (!report) {
      throw new ApiError(404, "Report not found");
    }

    const reportProof = report.rproof;

    // Delete report from database
    await db("report").where("rid", validatedRid).del();

    // Delete proof file if exists
    if (reportProof) {
      const proofPath = path.join(
        __dirname,
        "../../uploads/reports",
        reportProof
      );
      cleanupFile(proofPath);
    }

    return {
      message: "Report deleted successfully",
    };
  }

  /**
   * Get user's reports (for users to see their own reports)
   */
  async getUserReports(uid, requestingUid, page, limit, req) {
    // Users can only see their own reports (unless admin)
    if (uid !== requestingUid) {
      throw new ApiError(403, "Access denied");
    }

    const paginator = new Paginator(page, limit);

    const results = await db("report")
      .where("uid", uid)
      .select(db.raw("COUNT(*) OVER() AS record_count"), "report.*")
      .orderBy("rid", "desc")
      .limit(paginator.limit)
      .offset(paginator.offset);

    const totalRecords =
      results.length > 0 ? parseInt(results[0].record_count) : 0;

    // Remove record_count from results and add image URLs
    const reports = results.map(({ record_count, ...report }) => report);
    const reportsWithUrls = imageUtils.addReportsImageUrls(req, reports);

    return {
      reports: reportsWithUrls,
      totalRecords,
    };
  }

  /**
   * Get reports by type (admin only)
   */
  async getReportsByType(rtype, page, limit, req) {

    const paginator = new Paginator(page, limit);

    const results = await db("report")
      .join("users", "report.uid", "users.uid")
      .where("report.rtype", rtype)
      .select(
        db.raw("COUNT(*) OVER() AS record_count"),
        "report.*",
        "users.username as reporter_username"
      )
      .orderBy("report.rid", "desc")
      .limit(paginator.limit)
      .offset(paginator.offset);

    const totalRecords =
      results.length > 0 ? parseInt(results[0].record_count) : 0;

    // Remove record_count from results and add image URLs
    const reports = results.map(({ record_count, ...report }) => report);
    const reportsWithUrls = imageUtils.addReportsImageUrls(req, reports);

    return {
      reports: reportsWithUrls,
      totalRecords,
    };
  }

}

module.exports = new ReportService();
