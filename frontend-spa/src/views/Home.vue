<template>
  <div class="home-page">
    <!-- Hero Section -->
    <section class="hero bg-primary text-white py-5 mb-5">
      <div class="container">
        <div class="row align-items-center">
          <div class="col-lg-6">
            <h1 class="display-4 fw-bold mb-3">Welcome to BookLibrary</h1>
            <p class="lead mb-4">
              Discover, explore, and manage your favorite books. Join our community of readers and build your personal
              library.
            </p>
            <div class="d-flex gap-3">
              <router-link to="/books" class="btn btn-light btn-lg">
                Browse Books
              </router-link>
              <router-link to="/register" class="btn btn-outline-light btn-lg" v-if="!isAuthenticated">
                Join Now
              </router-link>
            </div>
          </div>
          <div class="col-lg-6">
            <div class="text-center">
              <i class="fas fa-book-open fa-9x opacity-75"></i>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Books by Category Section -->
    <section class="books-by-category mb-5">
      <div class="container">
        <!-- Loading State -->
        <div v-if="isLoading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading books...</span>
          </div>
          <p class="mt-3 text-muted">Loading featured books...</p>
        </div>

        <!-- Error State -->
        <div v-else-if="isError" class="alert alert-danger">
          <i class="fas fa-exclamation-triangle me-2"></i>
          Error loading content: {{ error?.message || 'Failed to load books and categories' }}
          <button @click="refetchAll" class="btn btn-sm btn-outline-danger ms-3">
            <i class="fas fa-refresh me-1"></i>
            Retry
          </button>
        </div>

        <!-- Categories with Books -->
        <div v-else-if="categoriesWithBooks.length > 0">
          <div v-for="category in categoriesWithBooks" :key="category.cid" class="category-section mb-5">
            <!-- Category Header -->
            <div class="d-flex justify-content-between align-items-center mb-4">
              <div class="category-header">
                <h3 class="category-title mb-1">{{ category.cname }}</h3>
                <p class="text-muted small mb-0">{{ category.books.length }} books available</p>
              </div>
              <router-link :to="{ name: 'books', query: { category: category.cid } }"
                class="btn btn-outline-primary btn-sm">
                View All in {{ category.cname }}
                <i class="fas fa-arrow-right ms-1"></i>
              </router-link>
            </div>

            <!-- Books Row -->
            <div class="row">
              <div v-for="book in category.books" :key="book.bid" class="col-lg-4 col-md-6 mb-4">
                <div class="card h-100 shadow-sm book-card">
                  <!-- Book Cover Image -->
                  <div class="book-cover-container">
                    <!-- Show image if available and loaded successfully -->
                    <img v-if="!imageErrors[book.bid] && book.coverUrl" :src="book.coverUrl" :alt="book.bname"
                      class="card-img-top book-cover" @error="handleImageError(book.bid)" loading="lazy">

                    <!-- Show placeholder if no image or error -->
                    <div v-else class="book-cover-placeholder d-flex align-items-center justify-content-center">
                      <div class="placeholder-content text-center">
                        <i class="fas fa-book fa-3x text-white opacity-75 mb-2"></i>
                        <div class="text-white small opacity-75">No Cover</div>
                      </div>
                    </div>

                    <div class="book-rating-overlay">
                      <span class="badge bg-warning text-dark">
                        ★ {{ formatRating(book.brating) }}
                      </span>
                    </div>
                  </div>

                  <div class="card-body d-flex flex-column">
                    <h6 class="card-title mb-2" :title="book.bname">
                      {{ truncateTitle(book.bname) }}
                    </h6>
                    <p class="card-text text-muted small mb-2">
                      <i class="fas fa-user me-1"></i>{{ book.bauthor }}
                    </p>
                    <p class="card-text text-muted small mb-3 flex-grow-1">
                      {{ truncateDescription(book.bdescription) }}
                    </p>

                    <div class="d-flex justify-content-between align-items-center mt-auto">
                      <div class="book-categories">
                        <span v-if="category.cname" class="badge bg-light text-dark small">
                          {{ category.cname }}
                        </span>
                      </div>
                      <router-link :to="{ name: 'book.detail', params: { id: book.bid } }"
                        class="btn btn-sm btn-primary">
                        View Details
                      </router-link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="text-center py-5">
          <i class="fas fa-book fa-3x text-muted mb-3"></i>
          <h5 class="text-muted">No books available</h5>
          <p class="text-muted">Check back later for featured books.</p>
        </div>
      </div>
    </section>

    <!-- Quick Actions Section -->
    <section class="quick-actions bg-light py-5">
      <div class="container">
        <div class="row text-center">
          <div class="col-md-4 mb-4">
            <div class="card border-0 bg-transparent">
              <div class="card-body">
                <i class="fas fa-book fa-3x text-primary mb-3"></i>
                <h5>Browse Books</h5>
                <p class="text-muted">
                  Explore our collection of books across various genres and categories.
                </p>
                <router-link to="/books" class="btn btn-primary">
                  Start Browsing
                </router-link>
              </div>
            </div>
          </div>
          <div class="col-md-4 mb-4">
            <div class="card border-0 bg-transparent">
              <div class="card-body">
                <i class="fas fa-list fa-3x text-success mb-3"></i>
                <h5>Create Lists</h5>
                <p class="text-muted">
                  Organize your favorite books into personalized reading lists.
                </p>
                <router-link v-if="isAuthenticated" to="/booklists" class="btn btn-success">
                  My Lists
                </router-link>
                <router-link v-else to="/login" class="btn btn-success">
                  Login to Create Lists
                </router-link>
              </div>
            </div>
          </div>
          <div class="col-md-4 mb-4">
            <div class="card border-0 bg-transparent">
              <div class="card-body">
                <i class="fas fa-search fa-3x text-info mb-3"></i>
                <h5>Search Books</h5>
                <p class="text-muted">
                  Find exactly what you're looking for with our powerful search tools.
                </p>
                <router-link to="/books" class="btn btn-info">
                  Search Books
                </router-link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import { computed, ref, reactive } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import apiService from '@/services/api.service';

export default {
  name: 'Home',
  setup() {
    // Track image loading errors
    const imageErrors = reactive({});

    // Authentication state
    const isAuthenticated = computed(() => apiService.isAuthenticated());

    // Fetch categories
    const categoriesQuery = useQuery({
      queryKey: ['categories'],
      queryFn: () => apiService.fetchCategories(),
      staleTime: 10 * 60 * 1000, // 10 minutes
      cacheTime: 15 * 60 * 1000, // 15 minutes
    });

    // Fetch books for each category
    const booksQuery = useQuery({
      queryKey: ['books', 'home'],
      queryFn: () => apiService.books.fetchBooks({ page: 1, limit: 50 }), // Fetch more books to distribute across categories
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    });

    // Combine categories with their books (3 books per category)
    const categoriesWithBooks = computed(() => {
      if (!categoriesQuery.data?.value || !booksQuery.data?.value?.books) {
        return [];
      }

      const categories = categoriesQuery.data.value;
      const books = booksQuery.data.value.books;

      // Debug: Log the structure of books to verify coverUrl property
      console.log('Books data structure:', books.length > 0 ? books[0] : 'No books');

      return categories.map(category => {
        // Filter books that belong to this category
        const categoryBooks = books.filter(book =>
          book.categories && book.categories.includes(category.cid)
        ).slice(0, 3); // Take only first 3 books

        return {
          ...category,
          books: categoryBooks
        };
      }).filter(category => category.books.length > 0); // Only show categories that have books
    });

    // Loading and error states
    const isLoading = computed(() =>
      categoriesQuery.isLoading.value || booksQuery.isLoading.value
    );

    const isError = computed(() =>
      categoriesQuery.isError.value || booksQuery.isError.value
    );

    const error = computed(() =>
      categoriesQuery.error?.value || booksQuery.error?.value
    );

    // Refetch function
    const refetchAll = () => {
      categoriesQuery.refetch();
      booksQuery.refetch();
      // Clear image errors on refetch
      Object.keys(imageErrors).forEach(key => {
        delete imageErrors[key];
      });
    };

    // Utility functions
    const truncateTitle = (title) => {
      if (!title) return '';
      return title.length > 40 ? title.substring(0, 40) + '...' : title;
    };

    const truncateDescription = (description) => {
      if (!description) return 'No description available';
      return description.length > 80 ? description.substring(0, 80) + '...' : description;
    };

    const formatRating = (rating) => {
      if (!rating || rating === 0) return 'N/A';
      return parseFloat(rating).toFixed(1);
    };

    // Handle image load errors
    const handleImageError = (bookId) => {
      console.log(`Image load error for book ${bookId}`);
      imageErrors[bookId] = true;
    };

    return {
      // State
      isAuthenticated,
      imageErrors,

      // Data
      categoriesWithBooks,

      // Loading states
      isLoading,
      isError,
      error,

      // Methods
      refetchAll,
      truncateTitle,
      truncateDescription,
      formatRating,
      handleImageError,
    };
  },
};
</script>

<style scoped>
.hero {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.category-section {
  border-bottom: 1px solid #e9ecef;
  padding-bottom: 2rem;
}

.category-section:last-child {
  border-bottom: none;
}

.category-title {
  color: #2c3e50;
  font-weight: 600;
  font-size: 1.5rem;
}

.book-card {
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
  border: 1px solid #e9ecef;
  overflow: hidden;
}

.book-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15) !important;
}

.book-cover-container {
  position: relative;
  height: 250px;
  overflow: hidden;
  background-color: #f8f9fa;
}

.book-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.book-card:hover .book-cover {
  transform: scale(1.05);
}

.book-cover-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  transition: transform 0.3s ease;
}

.book-card:hover .book-cover-placeholder {
  transform: scale(1.05);
}

.placeholder-content {
  pointer-events: none;
}

.book-rating-overlay {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
}

.book-categories .badge {
  font-size: 0.7rem;
}

.card-title {
  font-weight: 600;
  color: #2c3e50;
  line-height: 1.4;
  min-height: 2.8rem;
}

.badge {
  font-size: 0.75rem;
  padding: 0.375rem 0.75rem;
}

.quick-actions {
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
}

.spinner-border {
  width: 3rem;
  height: 3rem;
}

.category-header {
  flex-grow: 1;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .hero .display-4 {
    font-size: 2.5rem;
  }

  .hero .lead {
    font-size: 1.1rem;
  }

  .d-flex.gap-3 {
    flex-direction: column;
    gap: 0.5rem !important;
  }

  .book-cover-container {
    height: 200px;
  }

  .category-title {
    font-size: 1.3rem;
  }
}

@media (max-width: 576px) {
  .hero .display-4 {
    font-size: 2rem;
  }

  .book-cover-container {
    height: 180px;
  }

  .card-body {
    padding: 1rem;
  }

  .category-section {
    margin-bottom: 2rem !important;
  }
}
</style>
