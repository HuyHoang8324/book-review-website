const { z } = require("zod");

// ========== COMMON REUSABLE SCHEMAS ==========

const commonSchemas = {
  // Pagination schema used across multiple endpoints
  pagination: z.object({
    page: z
      .string()
      .regex(/^\d+$/, "Page must be a valid number")
      .transform(Number)
      .optional(),
    limit: z
      .string()
      .regex(/^\d+$/, "Limit must be a valid number")
      .transform(Number)
      .optional(),
  }),

  // Positive integer ID schema
  positiveId: z
    .string()
    .regex(/^\d+$/, "ID must be a valid number")
    .transform(Number)
    .refine((val) => val > 0, "ID must be a positive number"),

  // Category name schema
  categoryName: z
    .string()
    .min(1, "Category name is required")
    .max(100, "Category name must not exceed 100 characters")
    .trim(),


  // Categories array schema
  categoriesArray: z
    .array(z.number().int().positive("Category ID must be a positive integer"))
    .min(0, "Categories array can be empty")
    .max(10, "Maximum 10 categories allowed"),

  // Book field schemas
  bookName: z
    .string()
    .min(1, "Book name is required")
    .max(255, "Book name must not exceed 255 characters")
    .trim(),

  bookAuthor: z
    .string()
    .min(1, "Book author is required")
    .max(255, "Book author must not exceed 255 characters")
    .trim(),

  bookDescription: z
    .string()
    .min(1, "Book description is required")
    .max(5000, "Book description must not exceed 5000 characters")
    .trim(),

  // User ID in body schema
  userIdInBody: z
    .number()
    .int("User ID must be an integer")
    .positive("User ID must be a positive number"),


  // Search query schema
  searchQuery: z
    .string()
    .min(1, "Search query cannot be empty")
    .max(100, "Search query must not exceed 100 characters")
    .trim()
    .optional(),
};

// ========== ADMIN SCHEMAS (Optimized) ==========

const adminSchemas = {
  // User management with pagination and search
  getAllUsers: {
    query: commonSchemas.pagination.extend({
      search: commonSchemas.searchQuery,
    }),
  },

  deleteUser: {
    params: z.object({
      uid: commonSchemas.positiveId,
    }),
  },


  // Category management schemas
  addCategory: {
    body: z.object({
      cname: commonSchemas.categoryName,
    }),
  },

  deleteCategory: {
    params: z.object({
      cid: commonSchemas.positiveId,
    }),
  },

  // Book management schemas
  addBook: {
    body: z.object({
      bname: commonSchemas.bookName,
      bauthor: commonSchemas.bookAuthor,
      bdescription: commonSchemas.bookDescription,
      categories: commonSchemas.categoriesArray,
    }),
  },

  updateBook: {
    params: z.object({
      bid: commonSchemas.positiveId,
    }),
    body: z.object({
      bname: commonSchemas.bookName,
      bauthor: commonSchemas.bookAuthor,
      bdescription: commonSchemas.bookDescription,
      categories: commonSchemas.categoriesArray,
    }),
  },

  deleteBook: {
    params: z.object({
      bid: commonSchemas.positiveId,
    }),
  },

  
};

module.exports = adminSchemas;
