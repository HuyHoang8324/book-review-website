const authService = require("../services/authService");
const { sendSuccessResponse, cleanupFile } = require("../utils/helpers");

const authController = {
  /**
   * POST /auth/register
   */
  register: async (req, res, next) => {
    try {
      const { username, password, address, phone, bio } = req.body;
      const avatar = req.file ? req.file.filename : null;

      const result = await authService.register(
        { username, password, address, phone, bio, avatar },
        req
      );

      return sendSuccessResponse(res, result, result.message, 201);
    } catch (error) {
      cleanupFile(req.file?.path);
      next(error);
    }
  },

  /**
   * POST /auth/login
   */
  login: async (req, res, next) => {
    try {
      const { username, password } = req.body;

      const result = await authService.login(username, password);

      return sendSuccessResponse(res, result, result.message);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = authController;
