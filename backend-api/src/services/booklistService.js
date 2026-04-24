// src/services/booklistService.js - Direct Database Queries
const db = require("../../database/database");
const imageUtils = require("../utils/imageUtils");
const { validateIdParameter } = require("../utils/helpers");
const Paginator = require("../utils/paginator");
const ApiError = require("../api-error");

class BooklistService {
  /**
   * Create new booklist
   */
  async createBooklist(userId, blname) {
    if (!blname || blname.trim() === "") {
      throw new ApiError(400, "Booklist name is required");
    }

    const [booklist] = await db("booklist")
      .insert({
        uid: userId,
        blname: blname.trim(),
      })
      .returning(["blid", "uid", "blname"]);

    return booklist;
  }

  /**
   * Update booklist name
   */
  async updateBooklist(blid, blname, userId) {
    const validatedBlid = validateIdParameter(blid, "booklist ID");

    if (!blname || blname.trim() === "") {
      throw new ApiError(400, "Booklist name is required");
    }

    // Check ownership
    await this._validateBooklistAccess(validatedBlid, userId);

    await db("booklist")
      .where({ blid: validatedBlid, uid: userId })
      .update({ blname: blname.trim() });

    return {
      message: "Booklist updated successfully",
    };
  }

  /**
   * Delete booklist
   */
  async deleteBooklist(blid, userId) {
    const validatedBlid = validateIdParameter(blid, "booklist ID");

    // Check ownership
    await this._validateBooklistAccess(validatedBlid, userId);

    await db("booklist").where({ blid: validatedBlid, uid: userId }).del();

    return {
      message: "Booklist deleted successfully",
    };
  }

  /**
   * Add book to booklist
   */
  async addBookToBooklist(blid, bid, userId) {
    const validatedBlid = validateIdParameter(blid, "booklist ID");
    const validatedBid = validateIdParameter(bid, "book ID");

    // Check ownership
    await this._validateBooklistAccess(validatedBlid, userId);

    // Check if book exists
    const bookExists = await db("book").where("bid", validatedBid).first();

    if (!bookExists) {
      throw new ApiError(404, "Book not found");
    }

    // Insert book into booklist (ignore if already exists)
    await db("booklist_book")
      .insert({ blid: validatedBlid, bid: validatedBid })
      .onConflict(["blid", "bid"])
      .ignore();

    return {
      message: "Book added to booklist successfully",
    };
  }

  /**
   * Remove book from booklist
   */
  async removeBookFromBooklist(blid, bid, userId) {
    const validatedBlid = validateIdParameter(blid, "booklist ID");
    const validatedBid = validateIdParameter(bid, "book ID");

    // Check ownership
    await this._validateBooklistAccess(validatedBlid, userId);

    // Check if book is in booklist
    const bookInList = await db("booklist_book")
      .where({ blid: validatedBlid, bid: validatedBid })
      .first();

    if (!bookInList) {
      throw new ApiError(404, "Book not found in booklist");
    }

    await db("booklist_book")
      .where({ blid: validatedBlid, bid: validatedBid })
      .del();

    return {
      message: "Book removed from booklist successfully",
    };
  }

  /**
   * Get booklist by ID with books
   */
  async getBooklistById(blid, userId, page, limit, req) {
    const validatedBlid = validateIdParameter(blid, "booklist ID");
    const paginator = new Paginator(page, limit);

    // Get booklist info
    const booklist = await db("booklist")
      .where("blid", validatedBlid)
      .select("blid", "uid", "blname")
      .first();

    if (!booklist) {
      throw new ApiError(404, "Booklist not found");
    }

    // Check access (optional - if booklists should be private)
    if (userId && booklist.uid !== userId) {
      throw new ApiError(403, "Not authorized to view this booklist");
    }

    // Get books in this booklist with pagination
    const results = await db("book")
      .join("booklist_book", "book.bid", "booklist_book.bid")
      .leftJoin("book_category", "book.bid", "book_category.bid")
      .where("booklist_book.blid", validatedBlid)
      .select(
        db.raw("COUNT(*) OVER() AS record_count"),
        "book.bid",
        "book.bname",
        "book.bauthor",
        "book.bdescription",
        "book.bcover",
        "book.brating",
        db.raw(
          "COALESCE(array_agg(book_category.cid) FILTER (WHERE book_category.cid IS NOT NULL), '{}') as categories"
        )
      )
      .groupBy(
        "book.bid",
        "book.bname",
        "book.bauthor",
        "book.bdescription",
        "book.bcover",
        "book.brating"
      )
      .orderBy("book.bid")
      .limit(paginator.limit)
      .offset(paginator.offset);

    const totalRecords =
      results.length > 0 ? parseInt(results[0].record_count) : 0;

    // Remove record_count from results and add image URLs
    const books = results.map(({ record_count, ...book }) => book);
    const booksWithUrls = imageUtils.addBooksImageUrls(req, books);

    return {
      booklist: {
        ...booklist,
        books: booksWithUrls,
      },
      totalRecords,
    };
  }

  /**
   * Get user's booklists with pagination
   */
  async getUserBooklists(userId, page, limit) {
    const paginator = new Paginator(page, limit);

    const results = await db("booklist")
      .leftJoin("booklist_book", "booklist.blid", "booklist_book.blid")
      .where("booklist.uid", userId)
      .select(
        db.raw("COUNT(*) OVER() AS record_count"),
        "booklist.blid",
        "booklist.blname",
        db.raw("COUNT(booklist_book.bid) as book_count")
      )
      .groupBy("booklist.blid", "booklist.blname")
      .orderBy("booklist.blid")
      .limit(paginator.limit)
      .offset(paginator.offset);

    const totalRecords =
      results.length > 0 ? parseInt(results[0].record_count) : 0;

    // Remove record_count from results
    const booklists = results.map(({ record_count, ...booklist }) => booklist);

    return {
      booklists,
      totalRecords,
    };
  }

  /**
   * Private method to validate booklist access
   */
  async _validateBooklistAccess(blid, userId) {
    const booklist = await db("booklist").where({ blid, uid: userId }).first();

    if (!booklist) {
      throw new ApiError(404, "Booklist not found or not authorized");
    }
  }
}

module.exports = new BooklistService();
