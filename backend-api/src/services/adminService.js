// src/services/adminService.js - Direct Database Queries
const db = require("../../database/database");
const imageUtils = require("../utils/imageUtils");
const { validateIdParameter, cleanupFile } = require("../utils/helpers");
const Paginator = require("../utils/paginator");
const ApiError = require("../api-error");
const path = require("path");

class AdminService {
  /**
   * Get all users with pagination and search
   */
  async getAllUsers(page, limit, search, req) {
    const paginator = new Paginator(page, limit);

    const query = db("users").select(
      db.raw("COUNT(*) OVER() AS record_count"),
      "uid",
      "username",
      "role",
      "address",
      "phone",
      "bio",
      "avatar"
    );

    // Apply search filter
    if (search && search.trim()) {
      query.where("username", "ilike", `%${search.trim()}%`);
    }

    const results = await query
      .orderBy("uid")
      .limit(paginator.limit)
      .offset(paginator.offset);

    const totalRecords =
      results.length > 0 ? parseInt(results[0].record_count) : 0;

    // Remove record_count from results and add image URLs
    const users = results.map(({ record_count, ...user }) => user);
    const usersWithUrls = imageUtils.addUsersImageUrls(req, users);

    return {
      users: usersWithUrls,
      totalRecords,
    };
  }

  /**
   * Delete user (admin only)
   */
  async deleteUser(uid, adminUid) {
    const validatedUid = validateIdParameter(uid, "user ID");

    if (validatedUid === adminUid) {
      throw new ApiError(400, "Cannot delete your own account");
    }

    // Get user and avatar for cleanup
    const existingUser = await db("users")
      .where("uid", validatedUid)
      .select("avatar")
      .first();

    if (!existingUser) {
      throw new ApiError(404, "User not found");
    }

    const userAvatar = existingUser.avatar;

    // Delete user and related data in transaction
    await db.transaction(async (trx) => {
      await trx("report").where("uid", validatedUid).del();
      await trx("rating").where("uid", validatedUid).del();

      // Delete booklist books first, then booklists
      await trx.raw(
        `
        DELETE FROM booklist_book 
        WHERE blid IN (SELECT blid FROM booklist WHERE uid = ?)
      `,
        [validatedUid]
      );

      await trx("booklist").where("uid", validatedUid).del();
      await trx("users").where("uid", validatedUid).del();
    });

    // Cleanup avatar file
    if (userAvatar) {
      const avatarPath = path.join(
        __dirname,
        "../../uploads/avatars",
        userAvatar
      );
      cleanupFile(avatarPath);
    }

    return {
      message: "User deleted successfully",
      deletedUserId: validatedUid,
    };
  }

  /**
   * Add new category
   */
  async addCategory(cname) {
    try {
      const [category] = await db("category").insert({ cname }).returning("*");

      return {
        message: "Category added successfully",
        category,
      };
    } catch (error) {
      if (error.code === "23505") {
        throw new ApiError(409, "Category already exists");
      }
      throw error;
    }
  }

  /**
   * Delete category with cascade support
   */
  async deleteCategory(cid, cascade = false) {
    const validatedCid = validateIdParameter(cid, "category ID");

    // Get book count for this category
    const bookCountResult = await db("book_category")
      .where("cid", validatedCid)
      .count("* as count")
      .first();

    const bookCount = parseInt(bookCountResult.count);

    // If there are associated books and cascade is not requested, return error
    if (bookCount > 0 && !cascade) {
      throw new ApiError(
        400,
        `Cannot delete category with ${bookCount} associated books. Use cascade=true to remove category from all books first.`
      );
    }

    const result = await db.transaction(async (trx) => {
      let affectedBooks = 0;

      // If cascade is true, remove category from all books first
      if (bookCount > 0 && cascade) {
        affectedBooks = await trx("book_category")
          .where("cid", validatedCid)
          .del();
      }

      // Delete the category
      const [deletedCategory] = await trx("category")
        .where("cid", validatedCid)
        .del()
        .returning("*");

      if (!deletedCategory) {
        throw new ApiError(404, "Category not found");
      }

      return {
        category: deletedCategory,
        affectedBooks,
      };
    });

    return {
      message:
        result.affectedBooks > 0
          ? `Category deleted successfully and removed from ${result.affectedBooks} books`
          : "Category deleted successfully",
      deletedCategoryId: validatedCid,
      booksAffected: result.affectedBooks,
    };
  }

  /**
   * Add new book
   */
  async addBook(bookData, req) {
    const { bname, bauthor, bdescription, categories } = bookData;
    const bcover = bookData.bcover; // filename from upload

    try {
      const validatedCategories = await this._validateCategories(categories);

      const result = await db.transaction(async (trx) => {
        const [book] = await trx("book")
          .insert({
            bname,
            bauthor,
            bdescription,
            bcover,
          })
          .returning("*");

        if (validatedCategories.length > 0) {
          const categoryInserts = validatedCategories.map((cid) => ({
            bid: book.bid,
            cid: cid,
          }));

          await trx("book_category").insert(categoryInserts);
        }

        return book;
      });

      const bookWithUrls = imageUtils.addBookImageUrls(req, result);

      return {
        message: "Book added successfully",
        book: {
          ...bookWithUrls,
          categories: validatedCategories,
        },
      };
    } catch (error) {
      // Cleanup uploaded cover on error
      if (bcover) {
        const coverPath = path.join(__dirname, "../../uploads/covers", bcover);
        cleanupFile(coverPath);
      }
      throw error;
    }
  }

  /**
   * Update book
   */
  async updateBook(bid, bookData, req) {
    const validatedBid = validateIdParameter(bid, "book ID");
    const { bname, bauthor, bdescription, categories } = bookData;
    const bcover = bookData.bcover; // filename from upload

    try {
      const validatedCategories = await this._validateCategories(categories);

      const result = await db.transaction(async (trx) => {
        // Get current book and cover
        const currentBook = await trx("book")
          .where("bid", validatedBid)
          .first();

        if (!currentBook) {
          throw new ApiError(404, "Book not found");
        }

        const oldCover = currentBook.bcover;

        // Update book
        const updateData = {
          bname,
          bauthor,
          bdescription,
        };

        if (bcover !== undefined) {
          updateData.bcover = bcover;
        }

        const [updatedBook] = await trx("book")
          .where("bid", validatedBid)
          .update(updateData)
          .returning("*");

        // Update categories
        await trx("book_category").where("bid", validatedBid).del();

        if (validatedCategories.length > 0) {
          const categoryInserts = validatedCategories.map((cid) => ({
            bid: validatedBid,
            cid: cid,
          }));

          await trx("book_category").insert(categoryInserts);
        }

        // Cleanup old cover if new one uploaded
        if (bcover && oldCover) {
          const oldCoverPath = path.join(
            __dirname,
            "../../uploads/covers",
            oldCover
          );
          cleanupFile(oldCoverPath);
        }

        return updatedBook;
      });

      const bookWithUrls = imageUtils.addBookImageUrls(req, result);

      return {
        message: "Book updated successfully",
        book: {
          ...bookWithUrls,
          categories: validatedCategories,
        },
      };
    } catch (error) {
      // Cleanup uploaded cover on error
      if (bcover) {
        const coverPath = path.join(__dirname, "../../uploads/covers", bcover);
        cleanupFile(coverPath);
      }
      throw error;
    }
  }

  /**
   * Delete book
   */
  async deleteBook(bid) {
    const validatedBid = validateIdParameter(bid, "book ID");

    const book = await db("book").where("bid", validatedBid).first();

    if (!book) {
      throw new ApiError(404, "Book not found");
    }

    const bookCover = book.bcover;

    // Delete book and related data in transaction
    await db.transaction(async (trx) => {
      await trx("book_category").where("bid", validatedBid).del();
      await trx("booklist_book").where("bid", validatedBid).del();
      await trx("rating").where("bid", validatedBid).del();
      await trx("book").where("bid", validatedBid).del();
    });

    // Cleanup cover file
    if (bookCover) {
      const coverPath = path.join(__dirname, "../../uploads/covers", bookCover);
      cleanupFile(coverPath);
    }

    return {
      message: "Book deleted successfully",
      deletedBookId: validatedBid,
    };
  }



  /**
   * Validate categories exist in database
   * DATABASE VALIDATION - can't be done in Zod schema
   */
  async _validateCategories(categories) {
    const categoriesArray = categories;

    const invalidCategories = categoriesArray.filter(
      (id) => isNaN(id) || id <= 0
    );
    if (invalidCategories.length > 0) {
      throw new ApiError(400, "All category IDs must be positive numbers");
    }

    if (categoriesArray.length > 10) {
      throw new ApiError(
        400,
        "Cannot assign more than 10 categories to a book"
      );
    }

    if (categoriesArray.length > 0) {
      const existingCategories = await db.raw(
        `SELECT cid FROM category WHERE cid IN (${categoriesArray
          .map(() => "?")
          .join(",")})`,
        categoriesArray
      );
      const existingCategoryIds = existingCategories.rows.map((row) => row.cid);
      const missingCategories = categoriesArray.filter(
        (id) => !existingCategoryIds.includes(id)
      );

      if (missingCategories.length > 0) {
        throw new ApiError(
          404,
          `Categories not found: ${missingCategories.join(", ")}`
        );
      }
    }

    return categoriesArray;
  }
}

module.exports = new AdminService();
