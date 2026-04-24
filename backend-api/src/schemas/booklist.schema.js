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

const positiveIdParam = (idName, displayName) =>
  z.object({
    [idName]: z
      .string()
      .regex(/^\d+$/, `${displayName} must be a valid number`)
      .transform(Number)
      .refine((val) => val > 0, `${displayName} must be a positive number`),
  });

const booklistNameSchema = z
  .string()
  .min(1, "Booklist name is required")
  .max(100, "Booklist name must not exceed 100 characters")
  .trim()
  .refine(
    (val) => val.length > 0,
    "Booklist name cannot be empty or only whitespace"
  );

const booklistSchemas = {
  // GET /booklists - with pagination
  getUserBooklists: {
    query: paginationQuery,
  },

  // POST /booklists
  createBooklist: {
    body: z.object({
      blname: booklistNameSchema,
      uid: z
        .number()
        .int("User ID must be an integer")
        .positive("User ID must be a positive number")
        .optional(),
    }),
  },

  // GET /booklists/{blid} - with pagination for books
  getBooklistById: {
    params: positiveIdParam("blid", "Booklist ID"),
    query: paginationQuery,
  },

  // PUT /booklists/{blid}
  updateBooklist: {
    params: positiveIdParam("blid", "Booklist ID"),
    body: z.object({
      blname: booklistNameSchema,
    }),
  },

  // DELETE /booklists/{blid}
  deleteBooklist: {
    params: positiveIdParam("blid", "Booklist ID"),
  },

  // POST /booklists/{blid}/books
  addBookToBooklist: {
    params: positiveIdParam("blid", "Booklist ID"),
    body: z.object({
      bid: z
        .number()
        .int("Book ID must be an integer")
        .positive("Book ID must be a positive number"),
    }),
  },

  // DELETE /booklists/{blid}/books
  removeBookFromBooklist: {
    params: positiveIdParam("blid", "Booklist ID"),
    query: z.object({
      bid: z
        .string()
        .regex(/^\d+$/, "Book ID must be a valid number")
        .transform(Number)
        .refine((val) => val > 0, "Book ID must be a positive number"),
    }),
  },
};

module.exports = booklistSchemas;
