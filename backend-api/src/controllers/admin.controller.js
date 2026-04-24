const adminService = require("../services/adminService");
const {
  sendSuccessResponse,
  createPaginatedResponse,
  cleanupFile,
} = require("../utils/helpers");
const Paginator = require("../utils/paginator");

const adminController = {
  /**
   * GET /admin/users
   */
  getAllUsers: async (req, res, next) => {
    try {
      const paginator = new Paginator(req.query.page, req.query.limit);
      const { search } = req.query;

      const result = await adminService.getAllUsers(
        paginator.page,
        paginator.limit,
        search,
        req
      );

      return createPaginatedResponse(
        res,
        result.users,
        paginator,
        result.totalRecords,
        "users"
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /admin/users/:uid
   */
  deleteUser: async (req, res, next) => {
    try {
      const { uid } = req.params;

      const result = await adminService.deleteUser(uid, req.user.uid);

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /admin/categories
   */
  addCategory: async (req, res, next) => {
    try {
      const { cname } = req.body;

      const result = await adminService.addCategory(cname);

      return sendSuccessResponse(res, result, result.message, 201);
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /admin/categories/:cid
   */
  deleteCategory: async (req, res, next) => {
    try {
      const { cid } = req.params;
      const { cascade } = req.query;

      const result = await adminService.deleteCategory(cid, cascade === "true");

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /admin/books
   */
  addBook: async (req, res, next) => {
    try {
      const { bname, bauthor, bdescription, categories } = req.body;
      const bcover = req.file ? req.file.filename : null;

      const result = await adminService.addBook(
        { bname, bauthor, bdescription, categories, bcover },
        req
      );

      return sendSuccessResponse(res, result, result.message, 201);
    } catch (error) {
      cleanupFile(req.file?.path);
      next(error);
    }
  },

  /**
   * PUT /admin/books/:bid
   */
  updateBook: async (req, res, next) => {
    try {
      const { bid } = req.params;
      const { bname, bauthor, bdescription, categories } = req.body;
      const bcover = req.file ? req.file.filename : null;

      const result = await adminService.updateBook(
        bid,
        { bname, bauthor, bdescription, categories, bcover },
        req
      );

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      cleanupFile(req.file?.path);
      next(error);
    }
  },

  /**
   * DELETE /admin/books/:bid
   */
  deleteBook: async (req, res, next) => {
    try {
      const { bid } = req.params;

      const result = await adminService.deleteBook(bid);

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = adminController;
