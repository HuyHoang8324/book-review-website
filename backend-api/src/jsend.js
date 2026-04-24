module.exports = {
  /**
   * Success response (direct usage)
   * @param {Response} res - Express response object
   * @param {Object|Array} data - Payload data
   * @param {Number} [code=200] - HTTP status code
   */
  success: (res, data, code = 200) => {
    return res.status(code).json({
      status: "success",
      data: data,
    });
  },

  /**
   * Fail response (client error like validation fail)
   * @param {Response} res - Express response object
   * @param {Object} data - Description of what failed
   * @param {Number} [code=400] - HTTP status code
   */
  fail: (res, data, code = 400) => {
    return res.status(code).json({
      status: "fail",
      data: data,
    });
  },

  /**
   * Error response (server or unexpected error)
   * @param {Response} res - Express response object
   * @param {String} message - Error message
   * @param {Number} [code=500] - HTTP status code
   * @param {Object|null} [data=null] - Optional error details
   */
  error: (res, message, code = 500, data = null) => {
    const response = {
      status: "error",
      message: message,
    };
    if (data !== null) {
      response.data = data;
    }
    return res.status(code).json(response);
  },

  /**
   * Express middleware to attach jsend-style response methods to res
   * Usage: app.use(jsend.middleware)
   */
  middleware: (req, res, next) => {
    res.jsend = {
      /**
       * res.jsend.success(data, code)
       */
      success: (data, code = 200) => {
        return res.status(code).json({
          status: "success",
          data: data,
        });
      },

      /**
       * res.jsend.fail(data, code)
       */
      fail: (data, code = 400) => {
        return res.status(code).json({
          status: "fail",
          data: data,
        });
      },

      /**
       * res.jsend.error(message, code, data)
       */
      error: (message, code = 500, data = null) => {
        const response = {
          status: "error",
          message: message,
        };
        if (data !== null) {
          response.data = data;
        }
        return res.status(code).json(response);
      },
    };
    next();
  },
};
