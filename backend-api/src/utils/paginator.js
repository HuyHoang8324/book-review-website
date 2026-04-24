class Paginator {
  constructor(page = 1, limit = 12) {
    
    this.limit = parseInt(limit, 10);
    if (isNaN(this.limit) || this.limit < 1) {
      this.limit = 12; 
    }

    // Add max limit to prevent abuse
    if (this.limit > 100) {
      this.limit = 100;
    }

    this.page = parseInt(page, 10);
    if (isNaN(this.page) || this.page < 1) {
      this.page = 1;
    }

    this.offset = (this.page - 1) * this.limit;
  }

  getMetadata(totalRecords) {
    if (totalRecords === 0) {
      return {
        totalRecords: 0,
        firstPage: 1,
        lastPage: 1,
        page: this.page,
        limit: this.limit,
        hasNextPage: false,
        hasPrevPage: false,
        nextPage: null,
        prevPage: null,
      };
    }

    let totalPages = Math.ceil(totalRecords / this.limit);

    return {
      totalRecords,
      firstPage: 1,
      lastPage: totalPages,
      page: this.page,
      limit: this.limit,
      hasNextPage: this.page < totalPages,
      hasPrevPage: this.page > 1,
      nextPage: this.page < totalPages ? this.page + 1 : null,
      prevPage: this.page > 1 ? this.page - 1 : null,
    };
  }

}

module.exports = Paginator;
