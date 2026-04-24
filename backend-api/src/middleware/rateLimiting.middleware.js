const rateLimit = require("express-rate-limit");

exports.rateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 3000,
  message: {
    status: "fail",
    data: { message: "Too many requests" },
  },
});
