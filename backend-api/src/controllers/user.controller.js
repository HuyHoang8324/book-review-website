const userService = require("../services/userService");
const {
  sendSuccessResponse,
  createPaginatedResponse,
  cleanupFile,
} = require("../utils/helpers");
const Paginator = require("../utils/paginator");

const userController = {
  /**
   * GET /users/:uid
   */
  getUserProfile: async (req, res, next) => {
    try {
      const { uid } = req.params;

      const user = await userService.getUserProfile(
        parseInt(uid),
        req.user.uid,
        req.user.role,
        req
      );

      return sendSuccessResponse(res, user);
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /users/:uid
   */
  updateUserProfile: async (req, res, next) => {
    try {
      const { uid } = req.params;
      const updateData = { ...req.body };

      if (req.file) {
        updateData.avatar = req.file.filename;
      }

      const result = await userService.updateUserProfile(
        parseInt(uid),
        updateData,
        req.user.uid,
        req.user.role,
        req
      );

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      cleanupFile(req.file?.path);
      next(error);
    }
  },

  /**
   * DELETE /users/:uid/avatar
   */
  deleteAvatar: async (req, res, next) => {
    try {
      const { uid } = req.params;

      const result = await userService.deleteAvatar(
        parseInt(uid),
        req.user.uid,
        req.user.role
      );

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /users/:uid/password
   */
  changePassword: async (req, res, next) => {
    try {
      const { uid } = req.params;
      const { currentPassword, newPassword } = req.body;

      const result = await userService.changePassword(
        parseInt(uid),
        currentPassword,
        newPassword,
        req.user.uid,
        req.user.role
      );

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },


};

module.exports = userController;
