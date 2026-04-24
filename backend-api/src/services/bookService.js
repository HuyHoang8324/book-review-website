// src/services/bookService.js - FIXED with simpler queries
const db = require("../../database/database");
const imageUtils = require("../utils/imageUtils");
const { validateIdParameter } = require("../utils/helpers");
const Paginator = require("../utils/paginator");
const ApiError = require("../api-error");

class BookService {
  /**
   * Get all categories
   */
  async getAllCategories() {
    const categories = await db("category")
      .select("cid", "cname")
      .orderBy("cid");

    return categories;
  }

  /**
   * Get all books with pagination - SIMPLIFIED
   */
  async getAllBooks(page, limit, req) {
    const paginator = new Paginator(page, limit);

    // Get total count first
    const countResult = await db("book").count("* as count").first();
    const totalRecords = parseInt(countResult.count);

    // Get books with pagination
    const books = await db("book")
      .select("bid", "bname", "bauthor", "bdescription", "bcover", "brating")
      .orderBy("bid")
      .limit(paginator.limit)
      .offset(paginator.offset);

    // Get categories for each book separately (simpler approach)
    const booksWithCategories = await Promise.all(
      books.map(async (book) => {
        const categories = await db("book_category")
          .where("bid", book.bid)
          .pluck("cid");

        return {
          ...book,
          categories: categories,
        };
      })
    );

    const booksWithUrls = imageUtils.addBooksImageUrls(
      req,
      booksWithCategories
    );

    return {
      books: booksWithUrls,
      totalRecords,
    };
  }

  /**
   * Get book by ID - SIMPLIFIED
   */
  async getBookById(bid, req) {
    const validatedBid = validateIdParameter(bid, "book ID");

    const book = await db("book").where("bid", validatedBid).first();

    if (!book) {
      throw new ApiError(404, "Book not found");
    }

    // Get categories for this book
    const categories = await db("book_category")
      .where("bid", validatedBid)
      .pluck("cid");

    const bookWithCategories = {
      ...book,
      categories: categories,
    };

    return imageUtils.addBookImageUrls(req, bookWithCategories);
  }

  /**
   * Search books with filters - SIMPLIFIED
   */
  async searchBooks(filters, page, limit, req) {
    const { title, author, category } = filters;
    const paginator = new Paginator(page, limit);

    // Build basic query
    let query = db("book").select(
      "bid",
      "bname",
      "bauthor",
      "bdescription",
      "bcover",
      "brating"
    );
    let countQuery = db("book");

    // Apply title filter
    if (title && title.trim()) {
      const titleFilter = `%${title.trim()}%`;
      query = query.where("bname", "ilike", titleFilter);
      countQuery = countQuery.where("bname", "ilike", titleFilter);
    }

    // Apply author filter
    if (author && author.trim()) {
      const authorFilter = `%${author.trim()}%`;
      query = query.where("bauthor", "ilike", authorFilter);
      countQuery = countQuery.where("bauthor", "ilike", authorFilter);
    }

    // Apply category filter
    if (category) {
      // Validate category exists first
      const categoryExists = await db("category")
        .where("cid", category)
        .first();
      if (!categoryExists) {
        throw new ApiError(404, "Category not found");
      }

      // Filter by category using subquery
      const bookIdsWithCategory = db("book_category")
        .select("bid")
        .where("cid", category);

      query = query.whereIn("bid", bookIdsWithCategory);
      countQuery = countQuery.whereIn("bid", bookIdsWithCategory);
    }

    // Get total count
    const countResult = await countQuery.count("* as count").first();
    const totalRecords = parseInt(countResult.count);

    // Get paginated results
    const books = await query
      .orderBy("bid")
      .limit(paginator.limit)
      .offset(paginator.offset);

    // Add categories to each book
    const booksWithCategories = await Promise.all(
      books.map(async (book) => {
        const categories = await db("book_category")
          .where("bid", book.bid)
          .pluck("cid");

        return {
          ...book,
          categories: categories,
        };
      })
    );

    const booksWithUrls = imageUtils.addBooksImageUrls(
      req,
      booksWithCategories
    );

    return {
      books: booksWithUrls,
      totalRecords,
    };
  }

  /**
   * Get book ratings with pagination 
   */
  async getBookRatings(bid, page, limit, req) {
    const validatedBid = validateIdParameter(bid, "book ID");
    const paginator = new Paginator(page, limit);

    // Check if book exists
    const bookExists = await db("book").where("bid", validatedBid).first();
    if (!bookExists) {
      throw new ApiError(404, "Book not found");
    }

    // Get total count of ratings
    const countResult = await db("rating")
      .where("bid", validatedBid)
      .count("* as count")
      .first();
    const totalRecords = parseInt(countResult.count);

    // Get paginated ratings with user info
    const ratings = await db("rating")
      .leftJoin("users", "rating.uid", "users.uid")
      .where("rating.bid", validatedBid)
      .select(
        "rating.uid",
        "rating.bid",
        "rating.rpoint",
        "rating.rcontent",
        "users.username",
        "users.avatar"
      )
      .orderBy("rating.rpoint", "desc")
      .orderBy("users.username", "asc")
      .limit(paginator.limit)
      .offset(paginator.offset);

    // Transform the data to include user object and avatar URLs
    const ratingsWithUserData = ratings.map((rating) => ({
      uid: rating.uid,
      bid: rating.bid,
      rpoint: rating.rpoint,
      rcontent: rating.rcontent,
      user: {
        uid: rating.uid,
        username: rating.username,
        avatar: rating.avatar,
        avatarUrl: imageUtils.getAvatarUrl(req, rating.avatar),
      },
    }));

    return {
      ratings: ratingsWithUserData,
      totalRecords,
    };
  }

  /**
   * Rate a book
   */
async rateBook(bid, uid, rpoint, rcontent) {
    const validatedBid = validateIdParameter(bid, "book ID");
    const validatedUid = validateIdParameter(uid, "user ID");

    // Check if book exists
    const bookExists = await db("book").where("bid", validatedBid).first();
    if (!bookExists) {
      throw new ApiError(404, "Book not found");
    }

    // Use upsert with Knex query builder
    await db('rating')
      .insert({
        uid: validatedUid,
        bid: validatedBid,
        rpoint,
        rcontent
      })
      .onConflict(['uid', 'bid'])
      .merge({
        rpoint,
        rcontent
      });

    // Update book's average rating
    const avgResult = await db("rating")
      .where("bid", validatedBid)
      .avg("rpoint as average")
      .first();

    if (avgResult.average !== null) {
      await db("book")
        .where("bid", validatedBid)
        .update({ brating: parseFloat(avgResult.average) });
    }

    return {
      message: "Book rated successfully",
    };
  }

}

module.exports = new BookService();
