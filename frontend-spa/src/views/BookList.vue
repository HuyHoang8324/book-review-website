<!-- src/views/BookList.vue -->
<template>
  <div class="container mt-4">
    <div class="row">
      <div class="col-md-12">
        <h1 class="h3">
          <i class="fas fa-book-open me-2"></i>
          Books Collection
        </h1>

        <!-- Search Component -->
        <BookSearch :categories="categories" :showing-results="showingResults" :search-results="displayBooks"
          :is-searching="searchLoading" :initial-category="initialCategory" @search="handleSearch"
          @clear="clearSearch" />

        <!-- Results Summary -->
        <div v-if="!showingResults && !isLoadingBooks && !errorBooks" class="mt-3 mb-3">
          <span class="text-muted">
            <i class="fas fa-info-circle me-1"></i>
            Browse all books
          </span>
        </div>

        <!-- Loading State -->
        <div v-if="isLoadingBooks || searchLoading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">{{ searchLoading ? 'Searching...' : 'Loading...' }}</span>
          </div>
        </div>

        <!-- Error State -->
        <div v-if="errorBooks || searchError" class="alert alert-danger" role="alert">
          <i class="fas fa-exclamation-triangle me-2"></i>
          {{ errorBooks?.message || searchError?.message || 'An error occurred' }}
        </div>

        <!-- Books Grid -->
        <div v-if="!isLoadingBooks && !searchLoading && !errorBooks && !searchError" class="row">
          <div v-for="book in displayBooks" :key="book.bid" class="col-xl-4 col-lg-6 col-md-6 mb-4">
            <div class="card h-100 shadow-sm book-card">
              <div class="card-body">
                <h5 class="card-title">{{ book.bname }}</h5>
                <p class="card-text text-muted"><i class="fas fa-user me-1"></i> {{ book.bauthor }}</p>
                <p class="card-text">{{ truncateText(book.bdescription, 100) }}</p>
                <div class="mb-3">
                  <div class="d-flex align-items-center justify-content-between">
                    <div>
                      <span class="text-warning">
                        <i v-for="n in 5" :key="n"
                          :class="n <= Math.floor(book.brating || 0) ? 'fas fa-star' : 'far fa-star'"></i>
                      </span>
                      <span class="text-muted ms-2">{{ book.brating ? book.brating.toFixed(1) : 'No rating' }}</span>
                    </div>
                    <div v-if="book.categories && book.categories.length > 0">
                      <span v-for="categoryId in book.categories" :key="categoryId" class="badge bg-secondary me-1">
                        {{ getCategoryName(categoryId) }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="card-footer bg-transparent">
                <div class="d-flex justify-content-center">
                  <router-link :to="`/books/${book.bid}`" class="btn btn-outline-primary btn-sm">
                    <i class="fas fa-eye me-1"></i> View Details
                  </router-link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="!isLoadingBooks && !searchLoading && !errorBooks && !searchError && displayBooks.length === 0"
          class="text-center py-5">
          <i class="fas fa-book-open text-muted" style="font-size: 4rem;"></i>
          <h3 class="text-muted mt-3">{{ showingResults ? 'No books found' : 'No books available' }}</h3>
          <p class="text-muted">
            {{ showingResults ? 'Try adjusting your search criteria.' : 'No books are currently available.' }}
          </p>
          <button v-if="showingResults" @click="clearSearch" class="btn btn-outline-primary">
            <i class="fas fa-times me-2"></i> Clear Search
          </button>
        </div>

        <!-- Pagination - Updated to work with backend structure -->
        <Pagination
          v-if="!isLoadingBooks && !searchLoading && !errorBooks && !searchError && paginationInfo.totalPages > 1"
          :current-page="paginationInfo.currentPage" :total-pages="paginationInfo.totalPages"
          :total-items="paginationInfo.totalItems" @update:current-page="handlePageChange" />
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { useRoute, useRouter } from 'vue-router';
import BookSearch from '@/components/BookSearch.vue';
import Pagination from '@/components/Pagination.vue';
import apiService from '@/services/api.service';

export default {
  name: 'BookList',
  components: { BookSearch, Pagination },
  setup() {
    const route = useRoute();
    const router = useRouter();

    // State
    const currentPage = ref(1);
    const itemsPerPage = ref(12); // Match backend default
    const searchQuery = ref(null);
    const showingResults = ref(false);
    const initialCategory = ref(null);

    // Regular Books Query
    const {
      data: booksData,
      isLoading: isLoadingBooks,
      error: errorBooks,
    } = useQuery({
      queryKey: computed(() => ['books', 'list', currentPage.value, itemsPerPage.value]),
      queryFn: () => apiService.books.fetchBooks({
        page: currentPage.value,
        limit: itemsPerPage.value,
      }),
      enabled: computed(() => !showingResults.value),
      staleTime: 2 * 60 * 1000, // 2 minutes
      gcTime: 5 * 60 * 1000, // 5 minutes
      keepPreviousData: true,
    });

    // Search Books Query
    const {
      data: searchData,
      isLoading: searchLoading,
      error: searchError,
    } = useQuery({
      queryKey: computed(() => ['books', 'search', searchQuery.value, currentPage.value, itemsPerPage.value]),
      queryFn: () => {
        if (!searchQuery.value) return Promise.resolve({
          books: [],
          totalRecords: 0,
          lastPage: 1,
          page: 1,
          limit: itemsPerPage.value
        });
        return apiService.books.searchBooks({
          ...searchQuery.value,
          page: currentPage.value,
          limit: itemsPerPage.value,
        });
      },
      enabled: computed(() => showingResults.value),
      staleTime: 2 * 60 * 1000,
      gcTime: 5 * 60 * 1000,
      keepPreviousData: true,
    });

    // Computed Properties
    const displayBooks = computed(() => {
      return showingResults.value ? (searchData.value?.books || []) : (booksData.value?.books || []);
    });

    // Transform backend pagination data to match frontend expectations
    const paginationInfo = computed(() => {
      const data = showingResults.value ? searchData.value : booksData.value;

      if (!data) {
        return {
          currentPage: 1,
          totalPages: 1,
          totalItems: 0
        };
      }

      return {
        currentPage: data.page || currentPage.value,
        totalPages: data.lastPage || 1,
        totalItems: data.totalRecords || 0
      };
    });

    const isAuthenticated = computed(() => apiService.isAuthenticated());

    // Categories Query
    const { data: categories } = useQuery({
      queryKey: ['categories'],
      queryFn: () => apiService.fetchCategories(),
      staleTime: 10 * 60 * 1000, // 10 minutes
    });

    // Methods
    const handleSearch = (searchParams) => {
      currentPage.value = 1; // Reset to page 1 for new search
      searchQuery.value = searchParams;
      showingResults.value = true;

      // Update URL query params
      const query = { ...searchParams };
      // Convert category ID to string for URL
      if (query.category) {
        query.category = String(query.category);
      }
      router.push({ query });
    };

    const clearSearch = () => {
      currentPage.value = 1; // Reset to page 1
      searchQuery.value = null;
      showingResults.value = false;
      initialCategory.value = null;

      // Clear URL query params
      router.push({ query: {} });
    };

    const handlePageChange = (page) => {
      currentPage.value = page;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const getCategoryName = (categoryId) => {
      const category = categories.value?.find((cat) => cat.cid === categoryId);
      return category ? category.cname : 'Unknown';
    };

    const truncateText = (text, limit) => {
      if (!text) return '';
      return text.length > limit ? text.substring(0, limit) + '...' : text;
    };

    // Initialize search from URL params
    const initializeFromURL = () => {
      const categoryParam = route.query.category;
      const titleParam = route.query.title;
      const authorParam = route.query.author;

      // Check if we have any search parameters in the URL
      if (categoryParam || titleParam || authorParam) {
        const searchParams = {};

        if (categoryParam) {
          // Convert string back to number for API
          searchParams.category = parseInt(categoryParam);
          initialCategory.value = parseInt(categoryParam);
        }

        if (titleParam) {
          searchParams.title = titleParam;
        }

        if (authorParam) {
          searchParams.author = authorParam;
        }

        // Set up the search
        searchQuery.value = searchParams;
        showingResults.value = true;
        currentPage.value = 1;
      }
    };

    // Keeping the function as requested (even though button is removed)
    const showAddToListModal = (book) => {
      console.log('Add to list:', book);
      // Implement modal logic here
    };

    // Initialize on component mount
    onMounted(() => {
      initializeFromURL();
    });

    return {
      currentPage,
      itemsPerPage,
      showingResults,
      isLoadingBooks,
      searchLoading,
      errorBooks,
      searchError,
      displayBooks,
      paginationInfo,
      categories,
      isAuthenticated,
      initialCategory,
      handleSearch,
      clearSearch,
      handlePageChange,
      getCategoryName,
      truncateText,
      showAddToListModal,
    };
  },
};
</script>

<style scoped>
.book-card {
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
}

.book-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1) !important;
}

.card-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 0.5rem;
}

.card-text {
  font-size: 0.9rem;
  line-height: 1.4;
}

.badge {
  font-size: 0.75rem;
  padding: 0.25rem 0.5rem;
}

.spinner-border {
  width: 2rem;
  height: 2rem;
}

@media (max-width: 768px) {
  .col-xl-4.col-lg-6.col-md-6 {
    margin-bottom: 1rem;
  }

  .card-footer .d-flex {
    flex-direction: column;
    gap: 0.5rem;
  }

  .btn-group {
    width: 100%;
  }

  .btn-group .btn {
    width: 100%;
  }
}
</style>
