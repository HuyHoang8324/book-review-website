<template>
  <div class="container mt-4">
    <div class="row">
      <!-- Main Content -->
      <div class="col-md-8">
        <!-- Loading State -->
        <div v-if="bookQuery.isPending.value" class="d-flex justify-content-center">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
        </div>

        <!-- Error State -->
        <div v-else-if="bookQuery.isError.value" class="alert alert-danger" role="alert">
          <strong>Error!</strong>
          {{ bookQuery.error.value?.message || 'Failed to load book details.' }}
          <button type="button" class="btn btn-outline-danger btn-sm ms-2" @click="bookQuery.refetch()">
            Retry
          </button>
        </div>

        <!-- Book Details -->
        <div v-else-if="bookQuery.isSuccess.value && book" class="card">
          <div class="card-header">
            <div class="d-flex justify-content-between align-items-center">
              <h2 class="card-title mb-0">{{ book.bname }}</h2>
              <div class="btn-group" role="group">
                <router-link :to="{ name: 'books' }" class="btn btn-outline-secondary btn-sm">
                  <i class="fas fa-arrow-left"></i> Back to Books
                </router-link>
              </div>
            </div>
          </div>

          <div class="card-body">
            <div class="row">
              <!-- Book Cover -->
              <div class="col-md-4 mb-3">
                <div class="book-cover-container">
                  <img v-if="!imageError && book.coverUrl" :src="book.coverUrl" :alt="book.bname"
                    class="img-fluid book-cover rounded shadow" @error="handleImageError" @load="handleImageLoad">

                  <div v-else
                    class="book-cover-placeholder d-flex align-items-center justify-content-center rounded shadow">
                    <div class="placeholder-content text-center">
                      <i class="fas fa-book fa-3x text-muted mb-2"></i>
                      <div class="text-muted small">No Cover Available</div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Book Info -->
              <div class="col-md-8">
                <div class="mb-3">
                  <h5 class="text-muted">Author</h5>
                  <p class="h6">{{ book.bauthor }}</p>
                </div>

                <div class="mb-3">
                  <h5 class="text-muted">Description</h5>
                  <p class="lead">{{ book.bdescription }}</p>
                </div>

                <div class="mb-3">
                  <h5 class="text-muted">Rating</h5>
                  <div class="d-flex align-items-center">
                    <div class="me-3">
                      <span class="h4 text-warning">
                        <i class="fas fa-star"></i>
                        {{ book.brating ? book.brating.toFixed(1) : 'No ratings yet' }}
                      </span>
                    </div>
                    <div>
                      <div class="rating-stars">
                        <i v-for="i in 5" :key="i" class="fas fa-star"
                          :class="i <= Math.floor(book.brating || 0) ? 'text-warning' : 'text-muted'">
                        </i>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Categories -->
                <div class="mb-3" v-if="categoryNames.length > 0">
                  <h5 class="text-muted">Categories</h5>
                  <div class="d-flex flex-wrap gap-2">
                    <span v-for="categoryName in categoryNames" :key="categoryName" class="badge bg-primary">
                      {{ categoryName }}
                    </span>
                  </div>
                </div>

                <!-- Loading categories -->
                <div class="mb-3"
                  v-else-if="categoriesQuery.isPending.value && book.categories && book.categories.length > 0">
                  <h5 class="text-muted">Categories</h5>
                  <div class="d-flex flex-wrap gap-2">
                    <span class="badge bg-secondary">
                      <div class="spinner-border spinner-border-sm" role="status">
                        <span class="visually-hidden">Loading...</span>
                      </div>
                      Loading categories...
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- User Ratings Section -->
        <div v-if="bookQuery.isSuccess.value && book" class="card mt-4">
          <div class="card-header">
            <h5 class="card-title mb-0">
              <i class="fas fa-comments me-2"></i>User Reviews & Ratings
            </h5>
          </div>
          <div class="card-body">
            <!-- Ratings Loading State -->
            <div v-if="ratingsQuery.isPending.value" class="d-flex justify-content-center py-4">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading ratings...</span>
              </div>
            </div>

            <!-- Ratings Error State -->
            <div v-else-if="ratingsQuery.isError.value" class="alert alert-warning" role="alert">
              <i class="fas fa-exclamation-triangle"></i>
              Failed to load ratings: {{ ratingsQuery.error.value?.message || 'Unknown error' }}
              <button type="button" class="btn btn-outline-warning btn-sm ms-2" @click="ratingsQuery.refetch()">
                Try Again
              </button>
            </div>

            <!-- No Ratings -->
            <div v-else-if="!ratings || ratings.length === 0" class="text-center py-4 text-muted">
              <i class="fas fa-star-o fa-2x mb-3"></i>
              <p class="mb-0">No reviews yet. Be the first to rate this book!</p>
            </div>

            <!-- Ratings List -->
            <div v-else>
              <div v-for="rating in ratings" :key="`${rating.uid}-${rating.bid}`"
                class="rating-item mb-3 p-3 border rounded">
                <div class="d-flex align-items-start">
                  <!-- User Avatar -->
                  <div class="me-3">
                    <img v-if="rating.user.avatarUrl" :src="rating.user.avatarUrl" :alt="rating.user.username"
                      class="rounded-circle" style="width: 40px; height: 40px; object-fit: cover;">
                    <div v-else class="rounded-circle bg-secondary d-flex align-items-center justify-content-center"
                      style="width: 40px; height: 40px;">
                      <i class="fas fa-user text-white"></i>
                    </div>
                  </div>

                  <!-- Rating Content -->
                  <div class="flex-grow-1">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <h6 class="mb-1">{{ rating.user.username }}</h6>
                        <div class="rating-stars">
                          <i v-for="i in 5" :key="i" class="fas fa-star me-1"
                            :class="i <= rating.rpoint ? 'text-warning' : 'text-muted'" style="font-size: 0.9rem;">
                          </i>
                          <span class="ms-2 text-muted small">{{ rating.rpoint }}/5</span>
                        </div>
                      </div>
                    </div>

                    <div v-if="rating.rcontent && rating.rcontent.trim()" class="rating-content">
                      <p class="mb-0">{{ rating.rcontent }}</p>
                    </div>
                    <div v-else class="text-muted fst-italic">
                      <small>No written review</small>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Pagination -->
              <div v-if="ratingsPagination && ratingsPagination.totalPages > 1"
                class="d-flex justify-content-center mt-4">
                <nav aria-label="Ratings pagination">
                  <ul class="pagination pagination-sm">
                    <li class="page-item" :class="{ disabled: ratingsCurrentPage <= 1 }">
                      <button class="page-link" @click="changeRatingsPage(ratingsCurrentPage - 1)"
                        :disabled="ratingsCurrentPage <= 1">
                        <i class="fas fa-chevron-left"></i>
                      </button>
                    </li>

                    <li v-for="page in getVisiblePages(ratingsPagination.totalPages, ratingsCurrentPage)" :key="page"
                      class="page-item" :class="{ active: page === ratingsCurrentPage }">
                      <button class="page-link" @click="changeRatingsPage(page)">
                        {{ page }}
                      </button>
                    </li>

                    <li class="page-item" :class="{ disabled: ratingsCurrentPage >= ratingsPagination.totalPages }">
                      <button class="page-link" @click="changeRatingsPage(ratingsCurrentPage + 1)"
                        :disabled="ratingsCurrentPage >= ratingsPagination.totalPages">
                        <i class="fas fa-chevron-right"></i>
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="col-md-4">
        <!-- Rate This Book (Only for authenticated users) -->
        <div v-if="isAuthenticated" class="card mb-4">
          <div class="card-header">
            <h5 class="card-title mb-0">Rate This Book</h5>
          </div>
          <div class="card-body">
            <form @submit.prevent="submitRating">
              <div class="mb-3">
                <label for="rating" class="form-label">Your Rating</label>
                <div class="rating-input mb-2">
                  <button v-for="i in 5" :key="i" type="button" class="btn btn-outline-warning btn-sm me-1"
                    :class="{ 'active': i <= ratingForm.rpoint }" @click="ratingForm.rpoint = i">
                    <i class="fas fa-star"></i>
                  </button>
                </div>
                <small class="form-text text-muted">
                  {{ ratingForm.rpoint }} out of 5 stars
                </small>
              </div>

              <div class="mb-3">
                <label for="review" class="form-label">Review (Optional)</label>
                <textarea id="review" v-model="ratingForm.rcontent" class="form-control" rows="3"
                  placeholder="Share your thoughts about this book..."></textarea>
              </div>

              <button type="submit" class="btn btn-primary btn-sm"
                :disabled="!ratingForm.rpoint || rateBookMutation.isPending.value">
                <span v-if="rateBookMutation.isPending.value" class="spinner-border spinner-border-sm me-2"
                  role="status">
                </span>
                {{ rateBookMutation.isPending.value ? 'Submitting...' : 'Submit Rating' }}
              </button>
            </form>

            <!-- Rating Success/Error Messages -->
            <div v-if="rateBookMutation.isSuccess.value" class="alert alert-success alert-sm mt-3">
              <i class="fas fa-check-circle"></i> Your rating has been submitted!
            </div>
            <div v-if="rateBookMutation.isError.value" class="alert alert-danger alert-sm mt-3">
              <i class="fas fa-exclamation-circle"></i>
              {{ rateBookMutation.error.value?.message || 'Failed to submit rating.' }}
            </div>
          </div>
        </div>

        <!-- Add to Booklist (Only for authenticated users) -->
        <div v-if="isAuthenticated" class="card mb-4">
          <div class="card-header">
            <h5 class="card-title mb-0">Add to Booklist</h5>
          </div>
          <div class="card-body">
            <div class="mb-3">
              <label for="booklist" class="form-label">Select Booklist</label>
              <select id="booklist" v-model="selectedBooklist" class="form-select">
                <option value="">Choose a booklist...</option>
                <option v-for="booklist in booklists" :key="booklist.id" :value="booklist.id">
                  {{ booklist.name }}
                </option>
              </select>
            </div>

            <div class="d-flex gap-2">
              <button type="button" class="btn btn-success btn-sm"
                :disabled="!selectedBooklist || addToBooklistMutation.isPending.value" @click="addToBooklist">
                <span v-if="addToBooklistMutation.isPending.value" class="spinner-border spinner-border-sm me-2"
                  role="status">
                </span>
                {{ addToBooklistMutation.isPending.value ? 'Adding...' : 'Add to List' }}
              </button>

              <button type="button" class="btn btn-outline-primary btn-sm" data-bs-toggle="modal"
                data-bs-target="#createBooklistModal" @click="resetCreateBooklistForm">
                <i class="fas fa-plus"></i> New List
              </button>
            </div>

            <!-- Add to Booklist Success/Error Messages -->
            <div v-if="addToBooklistMutation.isSuccess.value" class="alert alert-success alert-sm mt-3">
              <i class="fas fa-check-circle"></i> Book added to booklist!
            </div>
            <div v-if="addToBooklistMutation.isError.value" class="alert alert-danger alert-sm mt-3">
              <i class="fas fa-exclamation-circle"></i>
              {{ addToBooklistMutation.error.value?.message || 'Failed to add book to list.' }}
            </div>
          </div>
        </div>

        <!-- Authentication Prompt -->
        <div v-else class="card">
          <div class="card-body text-center">
            <h5 class="card-title">Want to rate this book?</h5>
            <p class="card-text">Login to rate books and create your own reading lists.</p>
            <router-link :to="{ name: 'login' }" class="btn btn-primary btn-sm me-2">
              Login
            </router-link>
            <router-link :to="{ name: 'register' }" class="btn btn-outline-primary btn-sm">
              Register
            </router-link>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Booklist Modal -->
    <div class="modal fade" id="createBooklistModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Create New Booklist</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <!-- Success Message -->
            <div v-if="createBooklistMutation.isSuccess.value && createdBooklistName" class="alert alert-success">
              <i class="fas fa-check-circle"></i>
              Booklist "{{ createdBooklistName }}" created successfully!
            </div>

            <!-- Error Message -->
            <div v-if="createBooklistMutation.isError.value" class="alert alert-danger">
              <i class="fas fa-exclamation-circle"></i>
              {{ createBooklistMutation.error.value?.message || 'Failed to create booklist.' }}
            </div>

            <form @submit.prevent="createBooklist" v-if="!createBooklistMutation.isSuccess.value">
              <div class="mb-3">
                <label for="newBooklistName" class="form-label">Booklist Name</label>
                <input type="text" id="newBooklistName" v-model="newBooklistName" class="form-control"
                  placeholder="Enter booklist name..." required>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
              {{ createBooklistMutation.isSuccess.value ? 'Close' : 'Cancel' }}
            </button>
            <button type="button" class="btn btn-primary" v-if="!createBooklistMutation.isSuccess.value"
              :disabled="!newBooklistName || createBooklistMutation.isPending.value" @click="createBooklist">
              <span v-if="createBooklistMutation.isPending.value" class="spinner-border spinner-border-sm me-2"
                role="status">
              </span>
              {{ createBooklistMutation.isPending.value ? 'Creating...' : 'Create Booklist' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useQuery } from '@tanstack/vue-query';
// Import from the correct composables
import { useBookQuery, useRateBookMutation, useCategories } from '@/composables/useBooks';
import {
  useBooklistsQuery,
  useAddBookToListMutation,
  useCreateBooklistMutation
} from '@/composables/useBooklist';
import { booksService } from '@/services/api.service';
import apiService from '@/services/api.service';

export default {
  name: 'BookInfo',
  props: {
    // Changed from 'id' to 'bookId' to match the router prop
    bookId: {
      type: [String, Number],
      required: true
    }
  },
  setup(props) {
    const router = useRouter();

    // Authentication state
    const isAuthenticated = computed(() => apiService.isAuthenticated());
    const currentUser = computed(() => apiService.getCurrentUser());

    // Book query - using bookId prop
    const bookQuery = useBookQuery(props.bookId);
    const book = computed(() => bookQuery.data.value);

    // Image error handling
    const imageError = ref(false);

    const handleImageError = () => {
      imageError.value = true;
    };

    const handleImageLoad = () => {
      imageError.value = false;
    };

    // Reset image error when book changes
    watch(book, () => {
      imageError.value = false;
    });

    // Categories query
    const categoriesQuery = useCategories();

    // Computed property to get category names
    const categoryNames = computed(() => {
      if (!book.value?.categories || !categoriesQuery.data?.value) {
        return [];
      }

      const allCategories = categoriesQuery.data.value;
      return book.value.categories
        .map(categoryId => {
          const category = allCategories.find(cat => cat.cid === categoryId);
          return category ? category.cname : null;
        })
        .filter(name => name !== null);
    });

    // Rating form
    const ratingForm = ref({
      rpoint: 0,
      rcontent: ''
    });

    // Rating mutation
    const rateBookMutation = useRateBookMutation();

    const submitRating = async () => {
      if (!ratingForm.value.rpoint || !currentUser.value) return;

      try {
        // Include uid as required by the API
        const ratingData = {
          uid: currentUser.value.uid,
          rpoint: ratingForm.value.rpoint,
          rcontent: ratingForm.value.rcontent || ''
        };

        await rateBookMutation.mutateAsync({
          id: props.bookId,
          rating: ratingData
        });

        // Reset form on success
        ratingForm.value = {
          rpoint: 0,
          rcontent: ''
        };

        // Refetch ratings to show the new rating
        ratingsQuery.refetch();
      } catch (error) {
        console.error('Failed to submit rating:', error);
      }
    };

    // Ratings functionality with proper reactive handling
    const ratingsCurrentPage = ref(1);
    const ratingsLimit = 5;

    // Create a computed that returns the actual book ID value
    const bookIdForRatings = computed(() => {
      // Try to get from the loaded book data first, fallback to props
      const id = book.value?.bid || props.bookId;
      return Number(id); // Ensure it's a number
    });

    // Book ratings query with properly unwrapped values
    const ratingsQuery = useQuery({
      queryKey: ['book-ratings', bookIdForRatings, ratingsCurrentPage, ratingsLimit],
      queryFn: async () => {
        const bookId = bookIdForRatings.value;
        const page = ratingsCurrentPage.value;

        if (!bookId) {
          throw new Error('Book ID is required');
        }

        return booksService.fetchBookRatings(bookId, { page, limit: ratingsLimit });
      },
      enabled: computed(() => !!bookIdForRatings.value),
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 2,
    });

    const ratings = computed(() => ratingsQuery.data.value?.ratings || []);
    const ratingsPagination = computed(() => ratingsQuery.data.value?.pagination || null);

    const changeRatingsPage = (page) => {
      if (page >= 1 && page <= (ratingsPagination.value?.totalPages || 1)) {
        ratingsCurrentPage.value = page;
      }
    };

    // Helper function for pagination display
    const getVisiblePages = (totalPages, currentPage) => {
      const pages = [];
      const delta = 2; // Show 2 pages before and after current page

      for (let i = Math.max(1, currentPage - delta); i <= Math.min(totalPages, currentPage + delta); i++) {
        pages.push(i);
      }

      return pages;
    };

    // Reset ratings page when book changes
    watch(() => props.bookId, () => {
      ratingsCurrentPage.value = 1;
    });

    // Booklists
    const booklistsQuery = useBooklistsQuery();
    const booklists = computed(() => booklistsQuery.data.value || []);
    const selectedBooklist = ref('');

    // Add to booklist mutation
    const addToBooklistMutation = useAddBookToListMutation();

    const addToBooklist = async () => {
      if (!selectedBooklist.value || !book.value) return;

      try {
        // Ensure both IDs are properly formatted
        const listId = parseInt(selectedBooklist.value);
        const bookId = parseInt(book.value.bid || props.bookId);

        if (isNaN(listId) || isNaN(bookId)) {
          throw new Error('Invalid list ID or book ID');
        }

        await addToBooklistMutation.mutateAsync({
          listId: listId,
          bookId: bookId
        });

        selectedBooklist.value = '';
      } catch (error) {
        console.error('Failed to add book to list:', error);
      }
    };

    // Create booklist
    const newBooklistName = ref('');
    const createdBooklistName = ref('');
    const createBooklistMutation = useCreateBooklistMutation();

    const resetCreateBooklistForm = () => {
      newBooklistName.value = '';
      createdBooklistName.value = '';
      createBooklistMutation.reset();
    };

    const createBooklist = async () => {
      if (!newBooklistName.value) return;

      try {
        // Store the name before clearing the form
        const booklistName = newBooklistName.value;

        await createBooklistMutation.mutateAsync({
          name: booklistName
        });

        // Store the created booklist name for success message
        createdBooklistName.value = booklistName;
        newBooklistName.value = '';

        // Refetch booklists to update the dropdown
        booklistsQuery.refetch();

        // Auto-close modal after showing success message for 2 seconds
        setTimeout(() => {
          const modal = document.getElementById('createBooklistModal');
          const bootstrapModal = window.bootstrap?.Modal?.getInstance(modal);
          if (bootstrapModal) {
            bootstrapModal.hide();
          }
          // Reset form after modal is closed
          setTimeout(() => {
            resetCreateBooklistForm();
          }, 300);
        }, 2000);

      } catch (error) {
        console.error('Failed to create booklist:', error);
      }
    };

    return {
      // Props
      bookId: props.bookId,

      // Queries
      bookQuery,
      book,
      booklists,
      categoriesQuery,
      categoryNames,

      // Auth
      isAuthenticated,
      currentUser,

      // Image handling
      imageError,
      handleImageError,
      handleImageLoad,

      // Rating
      ratingForm,
      rateBookMutation,
      submitRating,

      // Ratings display
      ratingsQuery,
      ratings,
      ratingsPagination,
      ratingsCurrentPage,
      changeRatingsPage,
      getVisiblePages,

      // Booklists
      selectedBooklist,
      addToBooklistMutation,
      addToBooklist,
      newBooklistName,
      createdBooklistName,
      createBooklistMutation,
      createBooklist,
      resetCreateBooklistForm,
      booklistsQuery
    };
  }
};
</script>

<style scoped>
.rating-stars {
  font-size: 1.1em;
}

.rating-input .btn {
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  margin-right: 0.25rem;
}

.rating-input .btn.active {
  background-color: #ffc107;
  border-color: #ffc107;
  color: #000;
}

.alert-sm {
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
}

.card-header {
  background-color: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
}

.btn-group .btn {
  white-space: nowrap;
}

.badge {
  font-size: 0.75em;
}

.modal-content {
  border-radius: 0.5rem;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

/* Book cover styles */
.book-cover-container {
  position: relative;
  width: 100%;
  max-width: 300px;
  margin: 0 auto;
}

.book-cover {
  max-width: 100%;
  height: auto;
  max-height: 400px;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.book-cover:hover {
  transform: scale(1.02);
}

.book-cover-placeholder {
  width: 100%;
  height: 300px;
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  border: 2px dashed #dee2e6;
  transition: all 0.3s ease;
}

.book-cover-placeholder:hover {
  background: linear-gradient(135deg, #e9ecef 0%, #dee2e6 100%);
  border-color: #adb5bd;
}

.placeholder-content {
  pointer-events: none;
}

/* Rating item styles */
.rating-item {
  background-color: #f8f9fa;
  transition: background-color 0.2s ease;
}

.rating-item:hover {
  background-color: #e9ecef;
}

.rating-content {
  margin-top: 0.5rem;
  line-height: 1.4;
}

/* Pagination styles */
.pagination-sm .page-link {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

@media (max-width: 768px) {
  .book-cover {
    max-height: 250px;
  }

  .book-cover-placeholder {
    height: 200px;
  }

  .book-cover-container {
    max-width: 250px;
  }

  .rating-item {
    padding: 1rem !important;
  }
}
</style>
