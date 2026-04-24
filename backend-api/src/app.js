const swaggerUi = require("swagger-ui-express");
const express = require("express");
const cors = require("cors");
const path = require("path");
const jsend = require("./jsend.js");
const app = express();
const swaggerDocument = require("../docs/openApiSpecs.json");
const { errorHandler } = require("./middleware/error.middleware.js");

// Import image middleware and utils
const { imageMiddleware } = require("./middleware/upload.middleware"); 
const imageUtils = require("./utils/imageUtils");

// Basic middleware (BEFORE routes)
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(jsend.middleware);

// Image fallback middleware BEFORE static file serving
app.use("/uploads", imageMiddleware);

// Static file serving AFTER the image middleware (FIXED PATH)
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Swagger docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Routes
const authRoutes = require("./routes/auth.router");
const bookRoutes = require("./routes/book.router.js");
const booklistRoutes = require("./routes/booklist.router.js");
const adminRoutes = require("./routes/admin.router.js");
const reportRoutes = require("./routes/report.router.js");
const userRoutes = require("./routes/user.router.js");

// Health check
app.get("/", (req, res) => {
  return res.jsend.success({
    message: "Book Review API is running",
    status: "ok",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/booklists", booklistRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/users", userRoutes);

// 404 handler - BEFORE error handler
app.use((req, res) => {
  return res.jsend.fail({ message: "Route not found" }, 404);
});

// Error handler MUST be last
app.use(errorHandler);

// Check for default images on startup
imageUtils.ensureDefaultImages();

module.exports = app;
