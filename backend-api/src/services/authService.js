// src/services/authService.js - Direct Database Queries
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../../database/database");
const imageUtils = require("../utils/imageUtils");
const { cleanupFile } = require("../utils/helpers");
const ApiError = require("../api-error");
const path = require("path");

class AuthService {
  /**
   * Register new user
   */
  async register(userData, req) {
    const { username, password, address, phone, bio } = userData;
    const avatar = userData.avatar; // filename from upload

    try {
      // Check if username already exists
      const existingUser = await db("users")
        .where(db.raw("LOWER(username) = LOWER(?)", [username.trim()]))
        .first();

      if (existingUser) {
        throw new ApiError(409, "Username already exists");
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const [user] = await db("users")
        .insert({
          username: username.trim(),
          password: hashedPassword,
          address: address || null,
          phone: phone || null,
          bio: bio || null,
          avatar,
        })
        .returning([
          "uid",
          "username",
          "address",
          "phone",
          "bio",
          "avatar",
          "role",
        ]);

      // Add image URLs and create token
      const userWithUrls = imageUtils.addUserImageUrls(req, user);
      const token = this.generateToken(user);

      return {
        message: "User registered successfully",
        user: userWithUrls,
        token,
      };
    } catch (error) {
      // Clean up uploaded avatar on error
      if (avatar) {
        const avatarPath = path.join(
          __dirname,
          "../../uploads/avatars",
          avatar
        );
        cleanupFile(avatarPath);
      }
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(username, password) {
    // Get user with password
    const user = await db("users")
      .where(db.raw("LOWER(username) = LOWER(?)", [username.trim()]))
      .select("uid", "username", "password", "role")
      .first();

    if (!user) {
      throw new ApiError(401, "Invalid credentials");
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid credentials");
    }

    // Create token
    const token = this.generateToken(user);

    return {
      message: "Login successful",
      token,
    };
  }

  /**
   * Generate JWT token
   */
  generateToken(user) {
    return jwt.sign(
      {
        uid: user.uid,
        username: user.username,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
  }

}

module.exports = new AuthService();
