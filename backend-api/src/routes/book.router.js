const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth.middleware");
const validate = require("../middleware/validation.middleware");
const bookController = require("../controllers/book.controller");
const { rateLimiter } = require("../middleware/rateLimiting.middleware");
const bookSchemas = require("../schemas/book.schema");

// Public routes (no authentication required)

// Categories route - MUST come before /:bid route to avoid conflicts
router.get(
  "/categories",
  rateLimiter,
  validate(bookSchemas.getAllCategories),
  bookController.getAllCategories
);

router.get(
  "/",
  rateLimiter,
  validate(bookSchemas.getAllBooks),
  bookController.getAllBooks
);

router.get(
  "/search",
  rateLimiter,
  validate(bookSchemas.searchBooks),
  bookController.searchBooks
);

router.get(
  "/:bid",
  rateLimiter,
  validate(bookSchemas.getBookById),
  bookController.getBookById
);

// GET /books/{bid}/ratings - Get all ratings for a book (public endpoint)
router.get(
  "/:bid/ratings",
  rateLimiter,
  validate(bookSchemas.getBookRatings),
  bookController.getBookRatings
);

// POST /books/{bid}/rate -Rate a book - Protected routes (authentication required)
router.post(
  "/:bid/rate",
  rateLimiter,
  authenticateToken,
  validate(bookSchemas.rateBook),
  bookController.rateBook
);

module.exports = router;
