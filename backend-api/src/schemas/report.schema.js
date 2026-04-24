const { z } = require("zod");

// Reusable components within this file
const reportIdParam = z.object({
  rid: z
    .string()
    .regex(/^\d+$/, "Report ID must be a valid number")
    .transform(Number)
    .refine((val) => val > 0, "Report ID must be a positive number"),
});

const reportTypeSchema = z.enum(
  ["user", "rating", "content", "spam", "abuse", "other"],
  {
    errorMap: () => ({
      message:
        "Invalid report type. Valid types: user, rating, content, spam, abuse, other",
    }),
  }
);

const reportSchema = {
  // POST /reports - Create report (uid comes from auth, not body)
  createReport: {
    body: z.object({
      rtype: reportTypeSchema,
      rcontent: z
        .string()
        .min(10, "Report content must be at least 10 characters long") // Match controller validation
        .max(1000, "Report content must not exceed 1000 characters")
        .trim(),
    }),
  },

  // GET /reports/:rid - Get specific report (admin only)
  getReport: {
    params: reportIdParam,
  },

  // GET /reports - Get all reports with filtering and pagination
  getAllReports: {
    query: z.object({
      page: z
        .string()
        .optional()
        .default("1")
        .transform(Number)
        .refine((val) => val > 0, "Page must be greater than 0"),
      limit: z
        .string()
        .optional()
        .default("10")
        .transform(Number)
        .refine(
          (val) => val > 0 && val <= 100,
          "Limit must be between 1 and 100"
        ),
      rtype: reportTypeSchema.optional(),
    }),
  },

  // DELETE /reports/:rid - Delete report (admin only)
  deleteReport: {
    params: reportIdParam,
  },
};

module.exports = reportSchema;
