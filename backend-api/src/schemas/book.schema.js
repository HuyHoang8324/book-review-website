const { z } = require("zod");

// Reusable components within this file
const paginationQuery = z.object({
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
});

const positiveIdParam = (name) =>
  z.object({
    [name]: z
      .string()
      .regex(/^\d+$/, `${name.toUpperCase()} must be a valid number`)
      .transform(Number)
      .refine(
        (val) => val > 0,
        `${name.toUpperCase()} must be a positive number`
      ),
  });

const searchTermSchema = (fieldName, maxLength = 100) =>
  z
    .string()
    .min(1, `${fieldName} search term cannot be empty`)
    .max(
      maxLength,
      `${fieldName} search term must not exceed ${maxLength} characters`
    )
    .trim()
    .optional();

const bookSchemas = {
  // GET /books/categories
  getAllCategories: {
    // No validation needed - public endpoint with no parameters
  },

  // GET /books - with pagination
  getAllBooks: {
    query: paginationQuery,
  },

  // GET /books/{bid}
  getBookById: {
    params: positiveIdParam("bid"),
  },

  // GET /books/{bid}/ratings - Get all ratings for a book with pagination
  getBookRatings: {
    params: positiveIdParam("bid"),
    query: paginationQuery,
  },

  // GET /books/search - with search and pagination
  searchBooks: {
    query: paginationQuery.extend({
      title: searchTermSchema("Title"),
      author: searchTermSchema("Author"),
      category: z
        .string()
        .regex(/^\d+$/, "Category ID must be a valid number")
        .transform(Number)
        .refine((val) => val > 0, "Category ID must be a positive number")
        .optional(),
    }),
  },

  // POST /books/{bid}/rate
  rateBook: {
    params: positiveIdParam("bid"),
    body: z.object({
      uid: z
        .number()
        .int("User ID must be an integer")
        .positive("User ID must be a positive number"),
      rpoint: z
        .number()
        .int("Rating point must be an integer")
        .min(1, "Rating point must be at least 1")
        .max(5, "Rating point must be at most 5"),
      rcontent: z
        .string()
        .max(1000, "Rating content must not exceed 1000 characters")
        .trim()
        .optional(),
    }),
  },
};

module.exports = bookSchemas;
