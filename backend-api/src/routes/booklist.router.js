const express = require("express");
const booklistController = require("../controllers/booklist.controller");
const { authenticateToken } = require("../middleware/auth.middleware"); 
const validate = require("../middleware/validation.middleware");
const { rateLimiter } = require("../middleware/rateLimiting.middleware");
const booklistSchemas = require("../schemas/booklist.schema");

const router = express.Router();

// Apply authentication to all booklist routes
router.use(authenticateToken); // FIXED: use authenticateToken instead of authMiddleware

// GET /booklists - Get all booklists for the authenticated user with pagination
router.get(
  "/",
  rateLimiter,
  validate(booklistSchemas.getUserBooklists),
  booklistController.getUserBooklists
);

// POST /booklists - Create a new booklist
router.post(
  "/",
  rateLimiter,
  validate(booklistSchemas.createBooklist),
  booklistController.createBooklist
);

// GET /booklists/:blid - Get a specific booklist by ID with paginated books
router.get(
  "/:blid",
  rateLimiter,
  validate(booklistSchemas.getBooklistById),
  booklistController.getBooklistById
);

// PUT /booklists/:blid - Update a booklist
router.put(
  "/:blid",
  rateLimiter,
  validate(booklistSchemas.updateBooklist),
  booklistController.updateBooklist
);

// DELETE /booklists/:blid - Delete a booklist
router.delete(
  "/:blid",
  rateLimiter,
  validate(booklistSchemas.deleteBooklist),
  booklistController.deleteBooklist
);

// POST /booklists/:blid/books - Add a book to a booklist
router.post(
  "/:blid/books",
  rateLimiter,
  validate(booklistSchemas.addBookToBooklist),
  booklistController.addBookToBooklist
);

// DELETE /booklists/:blid/books - Remove a book from a booklist
router.delete(
  "/:blid/books",
  rateLimiter,
  validate(booklistSchemas.removeBookFromBooklist),
  booklistController.removeBookFromBooklist
);

module.exports = router;
