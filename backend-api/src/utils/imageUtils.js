// src/utils/imageUtils.js
const fs = require("fs");
const path = require("path");

const getBaseUrl = (req) => {
  const protocol = req.protocol;
  const host = req.get("host");
  return `${protocol}://${host}`;
};

const imageUtils = {
  // Generate full URL for avatar with fallback logic
  getAvatarUrl: (req, filename) => {
    const baseUrl = getBaseUrl(req);

    if (!filename) {
      return `${baseUrl}/uploads/avatars/default-avatar.png`;
    }

    return `${baseUrl}/uploads/avatars/${filename}`;
  },

  // Generate full URL for book cover with fallback logic
  getCoverUrl: (req, filename) => {
    const baseUrl = getBaseUrl(req);

    if (!filename) {
      return `${baseUrl}/uploads/covers/default-book.png`;
    }

    return `${baseUrl}/uploads/covers/${filename}`;
  },

  // Generate full URL for report proof with fallback logic
  getReportProofUrl: (req, filename) => {
    const baseUrl = getBaseUrl(req);

    if (!filename) {
      return `${baseUrl}/uploads/reports/default-report.png`;
    }

    return `${baseUrl}/uploads/reports/${filename}`;
  },

  // Add image URLs to user object
  addUserImageUrls: (req, user) => {
    if (!user) return user;
    return {
      ...user,
      avatarUrl: imageUtils.getAvatarUrl(req, user.avatar),
    };
  },

  // Add image URLs to book object
  addBookImageUrls: (req, book) => {
    if (!book) return book;
    return {
      ...book,
      coverUrl: imageUtils.getCoverUrl(req, book.bcover),
    };
  },

  // Add image URLs to array of books
  addBooksImageUrls: (req, books) => {
    if (!Array.isArray(books)) return books;
    return books.map((book) => imageUtils.addBookImageUrls(req, book));
  },

  // Add image URLs to array of users
  addUsersImageUrls: (req, users) => {
    if (!Array.isArray(users)) return users;
    return users.map((user) => imageUtils.addUserImageUrls(req, user));
  },

  // Add image URLs to report object
  addReportImageUrls: (req, report) => {
    if (!report) return report;
    return {
      ...report,
      proofUrl: imageUtils.getReportProofUrl(req, report.rproof),
    };
  },

  // Add image URLs to array of reports
  addReportsImageUrls: (req, reports) => {
    if (!Array.isArray(reports)) return reports;
    return reports.map((report) => imageUtils.addReportImageUrls(req, report));
  },

  // Ensure default images exist
  ensureDefaultImages: () => {
    const defaultImages = [
      "avatars/default-avatar.png",
      "covers/default-book.png",
      "reports/default-report.png",
    ];

    console.log("Checking default images...");
    defaultImages.forEach((imagePath) => {
      const fullPath = path.join(__dirname, "../../uploads", imagePath);
      if (!fs.existsSync(fullPath)) {
        console.warn(`Default image missing: ${imagePath}`);
        console.warn(`   Please add this file to: uploads/${imagePath}`);
      } else {
        console.log(`Default image found: ${imagePath}`);
      }
    });
  },
};

module.exports = imageUtils;
