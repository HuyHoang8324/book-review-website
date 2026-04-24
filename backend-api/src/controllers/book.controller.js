const bookService = require("../services/bookService");
const { createPaginatedResponse } = require("../utils/helpers");
const Paginator = require("../utils/paginator");

const bookController = {
  /**
   * GET /books/categories
   */
  getAllCategories: async (req, res, next) => {
    try {
      const categories = await bookService.getAllCategories();
      return res.jsend.success(categories);
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /books
   */
  getAllBooks: async (req, res, next) => {
    try {
      const paginator = new Paginator(req.query.page, req.query.limit);

      const result = await bookService.getAllBooks(
        paginator.page,
        paginator.limit,
        req
      );

      return createPaginatedResponse(
        res,
        result.books,
        paginator,
        result.totalRecords,
        "books"
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /books/:bid
   */
  getBookById: async (req, res, next) => {
    try {
      const { bid } = req.params;

      const book = await bookService.getBookById(bid, req);

      return res.jsend.success(book);
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /books/search
   */
  searchBooks: async (req, res, next) => {
    try {
      const { title, author, category } = req.query;
      const paginator = new Paginator(req.query.page, req.query.limit);

      const result = await bookService.searchBooks(
        { title, author, category },
        paginator.page,
        paginator.limit,
        req
      );

      return createPaginatedResponse(
        res,
        result.books,
        paginator,
        result.totalRecords,
        "books"
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /books/:bid/ratings
   */
  getBookRatings: async (req, res, next) => {
    try {
      const { bid } = req.params;
      const paginator = new Paginator(req.query.page, req.query.limit);

      const result = await bookService.getBookRatings(
        bid,
        paginator.page,
        paginator.limit,
        req
      );

      return createPaginatedResponse(
        res,
        result.ratings,
        paginator,
        result.totalRecords,
        "ratings"
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /books/:bid/rate
   */
  rateBook: async (req, res, next) => {
    try {
      const { bid } = req.params;
      const { uid, rpoint, rcontent } = req.body;

      const result = await bookService.rateBook(bid, uid, rpoint, rcontent);

      return res.jsend.success({ message: result.message });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = bookController;
