const multer = require("multer");
const path = require("path");
const fs = require("fs");
const ApiError = require("../api-error");

const UPLOAD_CONFIG = {
  avatar: {
    destination: "avatars",
    fileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: /jpeg|jpg|png|gif|webp/,
    mimeTypes: /^image\/(jpeg|jpg|png|gif|webp)$/,
    fieldName: "avatar",
    prefix: "avatar",
  },
  cover: {
    destination: "covers",
    fileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: /jpeg|jpg|png|gif|webp/,
    mimeTypes: /^image\/(jpeg|jpg|png|gif|webp)$/,
    fieldName: "bcover",
    prefix: "cover",
  },
  report: {
    destination: "reports",
    fileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: /jpeg|jpg|png|gif|pdf|doc|docx|txt/,
    mimeTypes:
      /^(image\/(jpeg|jpg|png|gif)|application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)|text\/plain)$/,
    fieldName: "rproof",
    prefix: "report",
  },
};

/**
 * Create storage configuration for specific upload type
 */
const createStorage = (uploadType) => {
  const config = UPLOAD_CONFIG[uploadType];

  return multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = path.join(
        __dirname,
        `../../uploads/${config.destination}`
      );
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const extension = path.extname(file.originalname);
      cb(null, `${config.prefix}-${uniqueSuffix}${extension}`);
    },
  });
};

/**
 * Create file filter for specific upload type
 */
const createFileFilter = (uploadType) => {
  const config = UPLOAD_CONFIG[uploadType];

  return (req, file, cb) => {
    const extname = config.allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = config.mimeTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      const allowedExtensions = config.allowedTypes.source
        .replace(/[^a-z|]/g, "")
        .split("|")
        .join(", ");
      cb(
        new ApiError(
          400,
          `Invalid file type. Allowed types: ${allowedExtensions}`
        )
      );
    }
  };
};

/**
 * Create upload middleware for specific type
 * Simplified to delegate error handling to centralized error middleware
 */
const createUploadMiddleware = (uploadType) => {
  const config = UPLOAD_CONFIG[uploadType];

  if (!config) {
    throw new Error(`Unknown upload type: ${uploadType}`);
  }

  const upload = multer({
    storage: createStorage(uploadType),
    limits: {
      fileSize: config.fileSize,
      fieldSize: 2 * 1024 * 1024, // 2MB for text fields
      fields: 10,
    },
    fileFilter: createFileFilter(uploadType),
  });

  return (req, res, next) => {
    upload.single(config.fieldName)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            new ApiError(
              400,
              `File size exceeds ${Math.floor(
                config.fileSize / (1024 * 1024)
              )}MB limit`
            )
          );
        }
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return next(
            new ApiError(
              400,
              `Unexpected field name. Expected: ${config.fieldName}`
            )
          );
        }
        return next(err);
      } else if (err) {
        return next(err);
      }
      next();
    });
  };
};

/**
 * Multipart form data preprocessor
 * Handles category parsing for book uploads
 */
const multipartPreprocessor = (req, res, next) => {
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    if (req.body.categories && typeof req.body.categories === "string") {
      try {
        req.body.categories = req.body.categories
          .split(",")
          .map((id) => parseInt(id.trim()))
          .filter((id) => !isNaN(id) && id > 0);
      } catch (error) {
        req.body.categories = [];
      }
    }
  }
  next();
};

/**
 * IMAGE MIDDLEWARE - serve default images when requested image doesn't exist
 */
const imageMiddleware = (req, res, next) => {
  const requestedPath = req.path;
  const fullPath = path.join(
    __dirname,
    "../../uploads",
    requestedPath.replace("/uploads", "")
  );

  fs.access(fullPath, fs.constants.F_OK, (err) => {
    if (err) {
      let defaultImage = "";

      if (requestedPath.includes("/avatars/")) {
        defaultImage = path.join(
          __dirname,
          "../../uploads/avatars/default-avatar.png"
        );
      } else if (requestedPath.includes("/covers/")) {
        defaultImage = path.join(
          __dirname,
          "../../uploads/covers/default-book.png"
        );
      } else if (requestedPath.includes("/reports/")) {
        defaultImage = path.join(
          __dirname,
          "../../uploads/reports/default-report.png"
        );
      } else {
        return next();
      }

      fs.access(defaultImage, fs.constants.F_OK, (defaultErr) => {
        if (defaultErr) {
          return next();
        }

        const ext = path.extname(defaultImage).toLowerCase();
        let contentType = "image/png";

        switch (ext) {
          case ".jpg":
          case ".jpeg":
            contentType = "image/jpeg";
            break;
          case ".png":
            contentType = "image/png";
            break;
          case ".gif":
            contentType = "image/gif";
            break;
          case ".webp":
            contentType = "image/webp";
            break;
        }

        res.setHeader("Content-Type", contentType);
        res.setHeader("Cache-Control", "public, max-age=86400");

        const defaultImageStream = fs.createReadStream(defaultImage);
        defaultImageStream.pipe(res);

        defaultImageStream.on("error", () => {
          next();
        });
      });
    } else {
      next();
    }
  });
};

module.exports = {
  imageMiddleware,
  avatarUpload: createUploadMiddleware("avatar"),
  coverUpload: createUploadMiddleware("cover"),
  reportUpload: createUploadMiddleware("report"),
  createUploadMiddleware,
  multipartPreprocessor,
  UPLOAD_CONFIG,
};
