// api.service.js

// ========== API CONFIGURATION ==========
// Detect environment and set correct API base URL
const API_BASE_URL = import.meta.env.PROD
  ? 'https://api.nguyenhuyhoangtpvl.id.vn' // Production: tunnel
  : '';

function getToken() {
  return sessionStorage.getItem('token');
}

function setToken(token) {
  sessionStorage.setItem('token', token);
}

function removeToken() {
  sessionStorage.removeItem('token');
}

function getCurrentUser() {
  const token = getToken();
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload;
  } catch (error) {
    return null;
  }
}

function isAuthenticated() {
  return !!getToken();
}

/**
 * @param {string} url
 * @param {RequestInit} options
 * @returns Promise<any>
 */
async function efetch(url, options = {}) {
  let result = {};
  let json = {};

  // Add authentication token if available
  const token = getToken();
  if (token) {
    options.headers = {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };
  }

  // Add Content-Type for JSON requests
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    options.headers = {
      ...options.headers,
      'Content-Type': 'application/json',
    };
    options.body = JSON.stringify(options.body);
  }

  try {
    result = await fetch(url, options);
    json = await result.json();
  } catch (error) {
    throw new Error(error.message);
  }

  if (!result.ok || json.status !== 'success') {
    const errorMessage =
      json.data?.message ||
      json.message || // Direct message format
      json.error || // Alternative error format
      `HTTP ${result.status}: ${result.statusText}` ||
      'Request failed';
    throw new Error(errorMessage);
  }

  return json.data;
}

// ========== USER SERVICE ==========
function makeUserService() {
  const baseUrl = `${API_BASE_URL}/api/users`;

  async function getUserProfile(uid) {
    return efetch(`${baseUrl}/${uid}`);
  }

  async function updateUserProfile(uid, profileData) {
    const isFormData = profileData instanceof FormData;

    if (isFormData) {
      return efetch(`${baseUrl}/${uid}`, {
        method: 'PUT',
        body: profileData,
      });
    } else {
      return efetch(`${baseUrl}/${uid}`, {
        method: 'PUT',
        body: profileData,
      });
    }
  }

  async function changePassword(uid, passwordData) {
    return efetch(`${baseUrl}/${uid}/password`, {
      method: 'PUT',
      body: passwordData,
    });
  }

  async function deleteAvatar(uid) {
    return efetch(`${baseUrl}/${uid}/avatar`, {
      method: 'DELETE',
    });
  }

  async function getUserBooklists(uid, page = 1, limit = 10) {
    return efetch(`${baseUrl}/${uid}/booklists?page=${page}&limit=${limit}`);
  }

  return {
    getUserProfile,
    updateUserProfile,
    changePassword,
    deleteAvatar,
    getUserBooklists,
  };
}

// ========== AUTH SERVICE ==========
function makeAuthService() {
  async function login(credentials) {
    try {
      const response = await efetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        body: credentials,
      });

      if (response.token) {
        setToken(response.token);
      }

      return response;
    } catch (error) {
      throw error;
    }
  }

  async function register(userData) {
    try {
      const isFormData = userData instanceof FormData;

      const options = {
        method: 'POST',
      };

      if (isFormData) {
        options.body = userData;
      } else {
        options.headers = {
          'Content-Type': 'application/json',
        };
        options.body = JSON.stringify(userData);
      }

      const response = await fetch(`${API_BASE_URL}/api/auth/register`, options);
      const json = await response.json(); // <- This line was missing!

      if (!response.ok || json.status !== 'success') {
        throw new Error(json.message || 'Registration failed');
      }

      return json.data;
    } catch (error) {
      throw error;
    }
  }

  function logout() {
    removeToken();
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('userPreferences');
    window.location.href = '/login';
  }

  function isLoggedIn() {
    const token = getToken();
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Date.now() / 1000;

      if (payload.exp < currentTime) {
        logout();
        return false;
      }

      return true;
    } catch (error) {
      logout();
      return false;
    }
  }

  return {
    login,
    register,
    logout,
    isLoggedIn,
  };
}

// ========== BOOKS SERVICE ==========
function makeBooksService() {
  const baseUrl = `${API_BASE_URL}/api/books`;

  async function fetchBooks(params = {}) {
    const { page = 1, limit = 10 } = params;

    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('limit', limit.toString());

    const url = `${baseUrl}?${queryParams.toString()}`;
    return efetch(url);
  }

  async function fetchBook(bid) {
    return efetch(`${baseUrl}/${bid}`);
  }

  async function searchBooks(searchParams) {
    const queryParams = new URLSearchParams();

    if (searchParams.title && searchParams.title.trim()) {
      queryParams.append('title', searchParams.title.trim());
    }
    if (searchParams.author && searchParams.author.trim()) {
      queryParams.append('author', searchParams.author.trim());
    }
    if (searchParams.category) {
      queryParams.append('category', searchParams.category.toString());
    }

    queryParams.append('page', (searchParams.page || 1).toString());
    queryParams.append('limit', (searchParams.limit || 10).toString());

    const url = `${baseUrl}/search?${queryParams.toString()}`;
    return efetch(url);
  }

  async function rateBook(bid, ratingData) {
    return efetch(`${baseUrl}/${bid}/rate`, {
      method: 'POST',
      body: ratingData,
    });
  }

  async function fetchBookRatings(bid, params = {}) {
    const { page = 1, limit = 10 } = params;

    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('limit', limit.toString());

    const url = `${baseUrl}/${bid}/ratings?${queryParams.toString()}`;
    return efetch(url);
  }

  return {
    fetchBooks,
    fetchBook,
    searchBooks,
    rateBook,
    fetchBookRatings,
  };
}

// ========== CATEGORIES SERVICE ==========
async function fetchCategories() {
  return efetch(`${API_BASE_URL}/api/books/categories`);
}

// ========== BOOKLIST SERVICE ==========
function makeBooklistService() {
  const baseUrl = `${API_BASE_URL}/api/booklists`;

  async function fetchUserLists(page = 1, limit = 50) {
    try {
      const response = await efetch(`${baseUrl}?page=${page}&limit=${limit}`);

      // Transform the response to match frontend expectations
      if (response.booklists) {
        return response.booklists.map((booklist) => ({
          id: booklist.blid,
          name: booklist.blname,
          createdAt: booklist.created_at,
          books: booklist.books || [],
          bookCount: booklist.book_count || 0,
        }));
      }

      return response;
    } catch (error) {
      console.error('Error fetching user lists:', error);
      throw error;
    }
  }

  async function getBooklistById(booklistId, page = 1, limit = 10) {
    return efetch(`${baseUrl}/${booklistId}?page=${page}&limit=${limit}`);
  }

  async function createBooklist(listData) {
    try {
      const requestBody = {
        blname: listData.name?.trim() || '',
      };

      const response = await efetch(baseUrl, {
        method: 'POST',
        body: requestBody,
      });

      // Transform response to match frontend expectations
      return {
        id: response.blid,
        name: response.blname,
        createdAt: response.created_at,
        books: [],
      };
    } catch (error) {
      console.error('Error creating booklist:', error);
      throw error;
    }
  }

  async function renameBooklist(listId, newName) {
    try {
      const requestBody = {
        blname: newName?.trim() || '',
      };

      await efetch(`${baseUrl}/${listId}`, {
        method: 'PUT',
        body: requestBody,
      });

      return { message: 'Booklist renamed successfully' };
    } catch (error) {
      console.error('Error renaming booklist:', error);
      throw error;
    }
  }

  async function deleteBooklist(listId) {
    try {
      await efetch(`${baseUrl}/${listId}`, {
        method: 'DELETE',
      });

      return { message: 'Booklist deleted successfully' };
    } catch (error) {
      console.error('Error deleting booklist:', error);
      throw error;
    }
  }

  async function addBookToList(listId, bookId) {
    try {
      // Ensure both IDs are properly converted to integers
      const numericListId = parseInt(listId, 10);
      const numericBookId = parseInt(bookId, 10);

      if (isNaN(numericListId) || isNaN(numericBookId)) {
        throw new Error(`Invalid list ID (${listId}) or book ID (${bookId})`);
      }

      const requestBody = {
        bid: numericBookId,
      };

      await efetch(`${baseUrl}/${numericListId}/books`, {
        method: 'POST',
        body: requestBody,
      });

      return { message: 'Book added to booklist successfully' };
    } catch (error) {
      console.error('Error adding book to list:', error);
      throw error;
    }
  }

  async function removeBookFromList(listId, bookId) {
    try {
      // Ensure both IDs are properly converted to integers
      const numericListId = parseInt(listId, 10);
      const numericBookId = parseInt(bookId, 10);

      if (isNaN(numericListId) || isNaN(numericBookId)) {
        throw new Error(`Invalid list ID (${listId}) or book ID (${bookId})`);
      }

      await efetch(`${baseUrl}/${numericListId}/books?bid=${numericBookId}`, {
        method: 'DELETE',
      });

      return { message: 'Book removed from booklist successfully' };
    } catch (error) {
      console.error('Error removing book from list:', error);
      throw error;
    }
  }

  return {
    fetchUserLists,
    getBooklistById,
    createBooklist,
    renameBooklist,
    deleteBooklist,
    addBookToList,
    removeBookFromList,
  };
}

// ========== ADMIN SERVICES ==========

function makeAdminCategoriesService() {
  const baseUrl = `${API_BASE_URL}/api/admin/categories`;

  async function fetchCategories() {
    return efetch(`${API_BASE_URL}/api/books/categories`);
  }

  async function addCategory(categoryData) {
    return efetch(baseUrl, {
      method: 'POST',
      body: categoryData,
    });
  }

  // MODIFIED: Support cascade parameter
  async function deleteCategory(cid, cascade = false) {
    const url = cascade ? `${baseUrl}/${cid}?cascade=true` : `${baseUrl}/${cid}`;
    return efetch(url, {
      method: 'DELETE',
    });
  }

  return {
    fetchCategories,
    addCategory,
    deleteCategory,
  };
}

function makeAdminBooksService() {
  const baseUrl = `${API_BASE_URL}/api/admin/books`;

  async function fetchBooks(page = 1, limit = 10) {
    return efetch(`${API_BASE_URL}/api/books?page=${page}&limit=${limit}`);
  }

  async function fetchBook(bid) {
    return efetch(`${API_BASE_URL}/api/books/${bid}`);
  }

  async function addBook(bookData) {
    return efetch(baseUrl, {
      method: 'POST',
      body: bookData,
    });
  }

  async function updateBook(bid, bookData) {
    return efetch(`${baseUrl}/${bid}`, {
      method: 'PUT',
      body: bookData,
    });
  }

  async function deleteBook(bid) {
    return efetch(`${baseUrl}/${bid}`, {
      method: 'DELETE',
    });
  }

  return {
    fetchBooks,
    fetchBook,
    addBook,
    updateBook,
    deleteBook,
  };
}

function makeAdminReportsService() {
  // Use the actual endpoint that exists
  const baseUrl = `${API_BASE_URL}/api/reports`;

  async function fetchReports(page = 1, limit = 10, rtype = null) {
    try {
      // Build query parameters
      const queryParams = new URLSearchParams();
      queryParams.append('page', page.toString());
      queryParams.append('limit', Math.min(limit, 100).toString());

      if (rtype && typeof rtype === 'string' && rtype.trim()) {
        queryParams.append('rtype', rtype.trim());
      }

      console.log('Fetching reports from:', `${baseUrl}?${queryParams.toString()}`);
      const url = `${baseUrl}?${queryParams.toString()}`;
      const response = await efetch(url);

      return {
        reports: response.reports || [],
        pagination: response.pagination || {
          currentPage: page,
          totalPages: 1,
          totalReports: 0,
          limit: limit,
        },
      };
    } catch (error) {
      console.error('Error fetching reports:', error);
      throw error;
    }
  }

  async function fetchReport(rid) {
    try {
      const numericId = parseInt(rid, 10);
      if (!numericId || isNaN(numericId) || numericId <= 0) {
        throw new Error('Valid report ID is required');
      }

      console.log('Fetching report from:', `${baseUrl}/${numericId}`);
      const response = await efetch(`${baseUrl}/${numericId}`);
      return response;
    } catch (error) {
      console.error('Error fetching report:', error);
      throw error;
    }
  }

  async function deleteReport(rid) {
    try {
      const numericId = parseInt(rid, 10);
      if (!numericId || isNaN(numericId) || numericId <= 0) {
        throw new Error('Valid report ID is required');
      }

      console.log('Deleting report at:', `${baseUrl}/${numericId}`);
      const response = await efetch(`${baseUrl}/${numericId}`, {
        method: 'DELETE',
      });
      return response || { message: 'Report deleted successfully' };
    } catch (error) {
      console.error('Error deleting report:', error);
      throw error;
    }
  }

  return {
    fetchReports,
    fetchReport,
    deleteReport,
  };
}

function makeAdminUsersService() {
  const baseUrl = `${API_BASE_URL}/api/admin/users`;

  async function fetchUsers(page = 1, limit = 10, search = '') {
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('limit', limit.toString());

    // Add search parameter if provided
    if (search && search.trim()) {
      queryParams.append('search', search.trim());
    }

    return efetch(`${baseUrl}?${queryParams.toString()}`);
  }

  async function deleteUser(uid) {
    return efetch(`${baseUrl}/${uid}`, {
      method: 'DELETE',
    });
  }

  return {
    fetchUsers,
    deleteUser,
  };
}

// ========== OTHER SERVICES ==========
function makeReportsService() {
  const baseUrl = `${API_BASE_URL}/api/reports`;

  async function createReport(reportData) {
    return efetch(baseUrl, {
      method: 'POST',
      body: reportData,
    });
  }

  return {
    createReport,
  };
}

// ========== SERVICE INSTANCES ==========
export const userService = makeUserService();
export const authService = makeAuthService();
export const booksService = makeBooksService();
export const booklistService = makeBooklistService();
export const adminCategoriesService = makeAdminCategoriesService();
export const adminBooksService = makeAdminBooksService();
export const adminReportsService = makeAdminReportsService();
export const adminUsersService = makeAdminUsersService();
export const reportsService = makeReportsService();

// ========== MAIN API SERVICE ==========
const apiService = {
  // Core methods
  getCurrentUser,
  isAuthenticated,

  // Auth service
  auth: authService,

  // User service
  user: userService,

  // Books service
  books: booksService,

  // Categories
  fetchCategories,

  // Booklist methods (using the dedicated booklist service)
  fetchUserLists: booklistService.fetchUserLists,
  getBooklistById: booklistService.getBooklistById,
  createBooklist: booklistService.createBooklist,
  renameBooklist: booklistService.renameBooklist,
  deleteBooklist: booklistService.deleteBooklist,
  addBookToList: booklistService.addBookToList,
  removeBookFromList: booklistService.removeBookFromList,

  // Admin services
  admin: {
    categories: adminCategoriesService,
    books: adminBooksService,
    reports: adminReportsService,
    users: adminUsersService,
  },

  // Other services
  reports: reportsService,
};

// Default export
export default apiService;
