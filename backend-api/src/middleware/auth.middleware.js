const jwt = require("jsonwebtoken");
const db = require("../../database/database");
const jsend = require("../jsend");

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

  if (!token) {
    return jsend.fail(res, { message: "Authentication required" }, 401);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verify user still exists in database and get role
    const result = await db.raw(
      "SELECT uid, username, role FROM users WHERE uid = ?",
      [decoded.uid]
    );

    if (result.rows.length === 0) {
      return jsend.fail(
        res,
        { message: "Invalid token - user not found" },
        401
      );
    }

    const user = result.rows[0];

    // Add user info to request object including role
    req.user = {
      uid: user.uid,
      username: user.username,
      role: user.role,
    };

    next();
  } catch (error) {
    // Let the centralized error middleware handle JWT errors
    next(error);
  }
};

const requireAdmin = async (req, res, next) => {
  try {
    // Check if user is authenticated (should be called after authenticateToken)
    if (!req.user || !req.user.uid) {
      return jsend.fail(res, { message: "Authentication required" }, 401);
    }

    if (req.user.role !== "admin") {
      return jsend.fail(res, { message: "Admin privileges required" }, 403);
    }

    // Mark as admin for any downstream middleware that might need it
    req.admin = true;

    next();
  } catch (error) {
    // Let the centralized error middleware handle errors
    next(error);
  }
};

module.exports = { authenticateToken, requireAdmin };
