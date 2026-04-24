// src/services/userService.js - Direct Database Queries
const bcrypt = require("bcrypt");
const db = require("../../database/database");
const imageUtils = require("../utils/imageUtils");
const { validateUserAccess, cleanupFile } = require("../utils/helpers");
const Paginator = require("../utils/paginator");
const ApiError = require("../api-error");
const path = require("path");

class UserService {
  /**
   * Get user profile with access control
   */
  async getUserProfile(uid, requestingUserId, requestingUserRole, req) {
    // Validate access
    const validatedUid = validateUserAccess(
      { user: { uid: requestingUserId, role: requestingUserRole } },
      uid
    );

    const user = await db("users")
      .where("uid", validatedUid)
      .select("uid", "username", "address", "phone", "bio", "avatar", "role")
      .first();

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Add image URLs
    return imageUtils.addUserImageUrls(req, user);
  }

  /**
   * Update user profile
   */
  async updateUserProfile(
    uid,
    updateData,
    requestingUserId,
    requestingUserRole,
    req
  ) {
    // Validate access
    const validatedUid = validateUserAccess(
      { user: { uid: requestingUserId, role: requestingUserRole } },
      uid
    );

    const { address, phone, bio } = updateData;
    const avatar = updateData.avatar; // filename from upload

    try {
      let oldAvatar = null;
      if (avatar) {
        const currentUser = await db("users")
          .where("uid", validatedUid)
          .select("avatar")
          .first();

        if (currentUser) {
          oldAvatar = currentUser.avatar;
        }
      }

      // Prepare update data
      const updateFields = {};
      if (address !== undefined) updateFields.address = address || null;
      if (phone !== undefined) updateFields.phone = phone || null;
      if (bio !== undefined) updateFields.bio = bio || null;
      if (avatar) updateFields.avatar = avatar;

      if (Object.keys(updateFields).length === 0) {
        throw new ApiError(400, "No fields to update");
      }

      // Update user
      const [updatedUser] = await db("users")
        .where("uid", validatedUid)
        .update(updateFields)
        .returning([
          "uid",
          "username",
          "address",
          "phone",
          "bio",
          "avatar",
          "role",
        ]);

      if (!updatedUser) {
        throw new ApiError(404, "User not found");
      }

      // Cleanup old avatar
      if (avatar && oldAvatar) {
        const oldAvatarPath = path.join(
          __dirname,
          "../../uploads/avatars",
          oldAvatar
        );
        cleanupFile(oldAvatarPath);
      }

      // Add image URLs
      const userWithUrls = imageUtils.addUserImageUrls(req, updatedUser);

      return {
        message: "Profile updated successfully",
        user: userWithUrls,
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
   * Delete avatar
   */
  async deleteAvatar(uid, requestingUserId, requestingUserRole) {
    // Validate access
    const validatedUid = validateUserAccess(
      { user: { uid: requestingUserId, role: requestingUserRole } },
      uid
    );

    const currentUser = await db("users")
      .where("uid", validatedUid)
      .select("avatar")
      .first();

    if (!currentUser) {
      throw new ApiError(404, "User not found");
    }

    const currentAvatar = currentUser.avatar;
    if (!currentAvatar) {
      throw new ApiError(400, "No avatar to delete");
    }

    // Remove avatar from database
    const [updatedUser] = await db("users")
      .where("uid", validatedUid)
      .update({ avatar: null })
      .returning([
        "uid",
        "username",
        "address",
        "phone",
        "bio",
        "avatar",
        "role",
      ]);

    // Delete avatar file
    const avatarPath = path.join(
      __dirname,
      "../../uploads/avatars",
      currentAvatar
    );
    cleanupFile(avatarPath);

    return {
      message: "Avatar deleted successfully",
      user: updatedUser,
    };
  }

  /**
   * Change password
   */
  async changePassword(
    uid,
    currentPassword,
    newPassword,
    requestingUserId,
    requestingUserRole
  ) {
    // Validate access
    const validatedUid = validateUserAccess(
      { user: { uid: requestingUserId, role: requestingUserRole } },
      uid
    );

    // Get user with password
    const user = await db("users")
      .where("uid", validatedUid)
      .select("password")
      .first();

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Compare current password with stored hashed password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new ApiError(400, "Current password is incorrect");
    }
    // Hash new password and update
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db("users")
      .where("uid", validatedUid)
      .update({ password: hashedNewPassword });

    return {
      message: "Password changed successfully",
    };
  }

}

module.exports = new UserService();
