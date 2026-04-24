const booklistService = require("../services/booklistService");
const {
  sendSuccessResponse,
  createPaginatedResponse,
} = require("../utils/helpers");
const Paginator = require("../utils/paginator");

const booklistController = {
  /**
   * POST /booklists
   */
  createBooklist: async (req, res, next) => {
    try {
      const { uid, blname } = req.body;
      const userId = req.user ? req.user.uid : uid;

      const booklist = await booklistService.createBooklist(userId, blname);

      return sendSuccessResponse(res, booklist, null, 201);
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /booklists/:blid
   */
  updateBooklist: async (req, res, next) => {
    try {
      const { blid } = req.params;
      const { blname } = req.body;

      const result = await booklistService.updateBooklist(
        blid,
        blname,
        req.user.uid
      );

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /booklists/:blid
   */
  deleteBooklist: async (req, res, next) => {
    try {
      const { blid } = req.params;

      const result = await booklistService.deleteBooklist(blid, req.user.uid);

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /booklists/:blid/books
   */
  addBookToBooklist: async (req, res, next) => {
    try {
      const { blid } = req.params;
      const { bid } = req.body;

      const result = await booklistService.addBookToBooklist(
        blid,
        bid,
        req.user.uid
      );

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /booklists/:blid/books
   */
  removeBookFromBooklist: async (req, res, next) => {
    try {
      const { blid } = req.params;
      const { bid } = req.query;

      const result = await booklistService.removeBookFromBooklist(
        blid,
        bid,
        req.user.uid
      );

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /booklists/:blid
   */
  getBooklistById: async (req, res, next) => {
    try {
      const { blid } = req.params;
      const paginator = new Paginator(req.query.page, req.query.limit);
      const userId = req.user ? req.user.uid : null;

      const result = await booklistService.getBooklistById(
        blid,
        userId,
        paginator.page,
        paginator.limit,
        req
      );

      return res.jsend.success({
        booklist: result.booklist,
        ...paginator.getMetadata(result.totalRecords),
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /booklists
   */
  getUserBooklists: async (req, res, next) => {
    try {
      const paginator = new Paginator(req.query.page, req.query.limit);

      const result = await booklistService.getUserBooklists(
        req.user.uid,
        paginator.page,
        paginator.limit
      );

      return createPaginatedResponse(
        res,
        result.booklists,
        paginator,
        result.totalRecords,
        "booklists"
      );
    } catch (error) {
      next(error);
    }
  },
};

module.exports = booklistController;
