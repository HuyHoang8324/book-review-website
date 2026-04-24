<template>
  <div class="container mt-4">
    <div class="row">
      <div class="col-12">
        <div class="d-flex justify-content-between align-items-center mb-4">
          <h1 class="h3">
            <i class="fas fa-list me-2"></i>
            My Booklists
          </h1>
          <button class="btn btn-primary" @click="showCreateModal = true">
            <i class="fas fa-plus me-2"></i>
            Create New List
          </button>
        </div>

        <!-- Loading State -->
        <div v-if="isLoading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
        </div>

        <!-- Error State -->
        <div v-else-if="error" class="alert alert-danger" role="alert">
          <i class="fas fa-exclamation-triangle me-2"></i>
          Error loading booklists: {{ error.message }}
          <button class="btn btn-sm btn-outline-danger ms-2" @click="refetch">
            Retry
          </button>
        </div>

        <!-- Empty State -->
        <div v-else-if="!booklists?.length" class="text-center py-5">
          <i class="fas fa-book-open fa-3x text-muted mb-3"></i>
          <h4 class="text-muted">No booklists yet</h4>
          <p class="text-muted">Create your first booklist to start organizing your books!</p>
          <button class="btn btn-primary" @click="showCreateModal = true">
            <i class="fas fa-plus me-2"></i>
            Create Your First List
          </button>
        </div>

        <!-- Booklists Grid -->
        <div v-else class="row">
          <div v-for="booklist in booklists" :key="booklist.id" class="col-md-6 col-lg-4 mb-4">
            <div class="card h-100 shadow-sm">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-3">
                  <h5 class="card-title mb-0">{{ booklist.name }}</h5>
                  <div class="dropdown">
                    <button class="btn btn-sm btn-outline-secondary dropdown-toggle" type="button"
                      :id="`dropdown-${booklist.id}`" data-bs-toggle="dropdown" aria-expanded="false">
                      <i class="fas fa-ellipsis-v"></i>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end">
                      <li>
                        <a class="dropdown-item" href="#" @click.prevent="renameBooklist(booklist)">
                          <i class="fas fa-edit me-2"></i>
                          Rename
                        </a>
                      </li>
                      <li>
                        <hr class="dropdown-divider">
                      </li>
                      <li>
                        <a class="dropdown-item text-danger" href="#" @click.prevent="deleteBooklist(booklist.id)">
                          <i class="fas fa-trash me-2"></i>
                          Delete
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>

                <div class="d-flex justify-content-between align-items-center mb-3">
                  <span class="badge bg-secondary">
                    {{ booklist.books?.length || booklist.bookCount || 0 }} books
                  </span>
                  <small class="text-muted">
                    Created {{ formatDate(booklist.createdAt) }}
                  </small>
                </div>

                <div class="d-flex gap-2">
                  <button class="btn btn-sm btn-outline-primary flex-fill" @click="viewBooklist(booklist)">
                    <i class="fas fa-eye me-1"></i>
                    View Books
                  </button>
                  <button class="btn btn-sm btn-primary" @click="addBooksToList(booklist)">
                    <i class="fas fa-plus me-1"></i>
                    Add Books
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Booklist Modal -->
    <div class="modal fade" id="createBooklistModal" :class="{ show: showCreateModal }"
      :style="{ display: showCreateModal ? 'block' : 'none' }" tabindex="-1" aria-labelledby="createBooklistModalLabel"
      aria-hidden="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="createBooklistModalLabel">
              Create New Booklist
            </h5>
            <button type="button" class="btn-close" @click="closeCreateModal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="submitCreateBooklist">
              <div class="mb-3">
                <label for="newBooklistName" class="form-label">Name *</label>
                <input type="text" class="form-control" id="newBooklistName" v-model="newBooklistName" required
                  placeholder="Enter booklist name">
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeCreateModal">
              Cancel
            </button>
            <button type="button" class="btn btn-primary" @click="submitCreateBooklist"
              :disabled="!newBooklistName?.trim() || isCreating">
              <span v-if="isCreating" class="spinner-border spinner-border-sm me-2"></span>
              Create
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Rename Booklist Modal -->
    <div class="modal fade" id="renameBooklistModal" :class="{ show: showRenameModal }"
      :style="{ display: showRenameModal ? 'block' : 'none' }" tabindex="-1" aria-labelledby="renameBooklistModalLabel"
      aria-hidden="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="renameBooklistModalLabel">
              Rename Booklist
            </h5>
            <button type="button" class="btn-close" @click="closeRenameModal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="submitRenameBooklist">
              <div class="mb-3">
                <label for="renameBooklistName" class="form-label">New Name *</label>
                <input type="text" class="form-control" id="renameBooklistName" v-model="renameBooklistName" required
                  placeholder="Enter new booklist name">
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeRenameModal">
              Cancel
            </button>
            <button type="button" class="btn btn-primary" @click="submitRenameBooklist"
              :disabled="!renameBooklistName?.trim() || isRenaming">
              <span v-if="isRenaming" class="spinner-border spinner-border-sm me-2"></span>
              Rename
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- View Booklist Modal -->
    <div class="modal fade" id="viewBooklistModal" :class="{ show: showViewModal }"
      :style="{ display: showViewModal ? 'block' : 'none' }" tabindex="-1" aria-labelledby="viewBooklistModalLabel"
      aria-hidden="true">
      <div class="modal-dialog modal-xl">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="viewBooklistModalLabel">
              {{ selectedBooklist?.name }}
            </h5>
            <button type="button" class="btn-close" @click="showViewModal = false" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div v-if="viewingBooklistLoading" class="text-center py-4">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading books...</span>
              </div>
            </div>

            <div v-else-if="!selectedBooklistDetails?.booklist?.books?.length" class="text-center py-4">
              <i class="fas fa-book-open fa-2x text-muted mb-3"></i>
              <p class="text-muted">No books in this list yet</p>
              <button class="btn btn-primary" @click="addBooksToList(selectedBooklist)">
                <i class="fas fa-plus me-2"></i>
                Add Books
              </button>
            </div>

            <div v-else class="row">
              <div v-for="book in selectedBooklistDetails.booklist.books" :key="book.bid || book.id"
                class="col-lg-4 col-md-6 mb-3">
                <div class="card h-100 book-detail-card">
                  <div class="card-body d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                      <h6 class="card-title mb-0 flex-grow-1">{{ book.bname || book.title }}</h6>
                      <button class="btn btn-sm btn-outline-danger ms-2"
                        @click="removeBookFromList(selectedBooklist.id, book.bid || book.id)" title="Remove from list"
                        :disabled="removeBookLoading">
                        <i class="fas fa-times"></i>
                      </button>
                    </div>

                    <p class="card-text text-muted small mb-2">
                      <i class="fas fa-user me-1"></i>{{ book.bauthor || book.author }}
                    </p>

                    <p class="card-text small mb-3 flex-grow-1">
                      {{ truncateDescription(book.bdescription || book.description) }}
                    </p>

                    <div class="d-flex justify-content-between align-items-center mb-3">
                      <div class="text-warning small">
                        <span v-for="n in 5" :key="n">
                          <i :class="n <= Math.floor(book.brating || 0) ? 'fas fa-star' : 'far fa-star'"></i>
                        </span>
                        <span class="text-muted ms-1">{{ formatRating(book.brating) }}</span>
                      </div>
                      <div v-if="book.categories && book.categories.length > 0">
                        <span v-for="categoryId in book.categories.slice(0, 2)" :key="categoryId"
                          class="badge bg-light text-dark me-1 small">
                          {{ getCategoryName(categoryId) }}
                        </span>
                      </div>
                    </div>

                    <div class="mt-auto">
                      <router-link :to="{ name: 'book.detail', params: { id: book.bid || book.id } }"
                        class="btn btn-primary btn-sm w-100">
                        <i class="fas fa-eye me-1"></i>
                        View Details
                      </router-link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showViewModal = false">
              Close
            </button>
            <button type="button" class="btn btn-primary" @click="addBooksToList(selectedBooklist)">
              <i class="fas fa-plus me-2"></i>
              Add More Books
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Books Modal -->
    <div class="modal fade" id="addBooksModal" :class="{ show: showAddBooksModal }"
      :style="{ display: showAddBooksModal ? 'block' : 'none' }" tabindex="-1" aria-labelledby="addBooksModalLabel"
      aria-hidden="true">
      <div class="modal-dialog modal-xl">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="addBooksModalLabel">
              Add Books to "{{ selectedBooklist?.name }}"
            </h5>
            <button type="button" class="btn-close" @click="showAddBooksModal = false" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <input type="text" class="form-control" v-model="bookSearch"
                placeholder="Search books by title or author...">
            </div>

            <div v-if="booksLoading" class="text-center py-3">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
            </div>

            <div v-else-if="filteredBooks?.length" class="row">
              <div v-for="book in filteredBooks" :key="book.bid || book.id" class="col-lg-4 col-md-6 mb-3">
                <div class="card h-100 book-detail-card">
                  <div class="card-body d-flex flex-column">
                    <h6 class="card-title mb-2">{{ book.bname || book.title }}</h6>

                    <p class="card-text text-muted small mb-2">
                      <i class="fas fa-user me-1"></i>{{ book.bauthor || book.author }}
                    </p>

                    <p class="card-text small mb-3 flex-grow-1">
                      {{ truncateDescription(book.bdescription || book.description) }}
                    </p>

                    <div class="d-flex justify-content-between align-items-center mb-3">
                      <div class="text-warning small">
                        <span v-for="n in 5" :key="n">
                          <i :class="n <= Math.floor(book.brating || 0) ? 'fas fa-star' : 'far fa-star'"></i>
                        </span>
                        <span class="text-muted ms-1">{{ formatRating(book.brating) }}</span>
                      </div>
                      <div v-if="book.categories && book.categories.length > 0">
                        <span v-for="categoryId in book.categories.slice(0, 2)" :key="categoryId"
                          class="badge bg-light text-dark me-1 small">
                          {{ getCategoryName(categoryId) }}
                        </span>
                      </div>
                    </div>

                    <div class="d-flex gap-2 mt-auto">
                      <router-link :to="{ name: 'book.detail', params: { id: book.bid || book.id } }"
                        class="btn btn-outline-info btn-sm flex-grow-1">
                        <i class="fas fa-eye me-1"></i>
                        Details
                      </router-link>
                      <button class="btn btn-sm flex-grow-1"
                        :class="isBookInList(book.bid || book.id) ? 'btn-success' : 'btn-primary'"
                        @click="addBookToList(selectedBooklist.id, book.bid || book.id)"
                        :disabled="isBookInList(book.bid || book.id) || addBookLoading">
                        <span v-if="addBookLoading" class="spinner-border spinner-border-sm me-1"></span>
                        <i v-else-if="isBookInList(book.bid || book.id)" class="fas fa-check me-1"></i>
                        <i v-else class="fas fa-plus me-1"></i>
                        {{ isBookInList(book.bid || book.id) ? 'Added' : 'Add' }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="text-center py-3">
              <i class="fas fa-search fa-2x text-muted mb-3"></i>
              <p class="text-muted">{{ bookSearch ? 'No books found matching your search' : 'No books available' }}</p>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showAddBooksModal = false">
              Done
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Backdrop -->
    <div v-if="showCreateModal || showRenameModal || showViewModal || showAddBooksModal"
      class="modal-backdrop fade show" @click="closeAllModals"></div>
  </div>
</template>

<script>
import { ref, computed, watch } from 'vue';
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import apiService from '@/services/api.service';

export default {
  name: 'BooklistManager',
  setup() {
    const queryClient = useQueryClient();

    // Reactive state
    const showCreateModal = ref(false);
    const showRenameModal = ref(false);
    const showViewModal = ref(false);
    const showAddBooksModal = ref(false);
    const isCreating = ref(false);
    const isRenaming = ref(false);
    const selectedBooklist = ref(null);
    const renamingBooklist = ref(null);
    const bookSearch = ref('');
    const selectedBooklistId = ref(null);
    const newBooklistName = ref('');
    const renameBooklistName = ref('');

    // Custom notification helpers
    const showCustomConfirmDialog = (title, message, confirmText = 'Confirm', cancelText = 'Cancel') => {
      return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.style.cssText = `
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.5); display: flex; align-items: center;
          justify-content: center; z-index: 10000;
        `;

        const dialog = document.createElement('div');
        dialog.style.cssText = `
          background: white; padding: 20px; border-radius: 8px;
          max-width: 500px; margin: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        `;

        dialog.innerHTML = `
          <h5 style="margin-bottom: 16px;">${title}</h5>
          <div style="margin-bottom: 20px;">${message}</div>
          <div style="text-align: right;">
            <button id="cancelBtn" style="margin-right: 10px; padding: 8px 16px; border: 1px solid #ccc; background: white; border-radius: 4px; cursor: pointer;">${cancelText}</button>
            <button id="confirmBtn" style="padding: 8px 16px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">${confirmText}</button>
          </div>
        `;

        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        const cleanup = () => {
          if (document.body.contains(overlay)) {
            document.body.removeChild(overlay);
          }
        };

        dialog.querySelector('#cancelBtn').onclick = () => {
          cleanup();
          resolve(false);
        };

        dialog.querySelector('#confirmBtn').onclick = () => {
          cleanup();
          resolve(true);
        };

        overlay.onclick = (e) => {
          if (e.target === overlay) {
            cleanup();
            resolve(false);
          }
        };
      });
    };

    const showNotification = (message, type = 'info') => {
      const colors = {
        success: '#28a745',
        error: '#dc3545',
        warning: '#ffc107',
        info: '#17a2b8'
      };

      const toast = document.createElement('div');
      toast.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 10001;
        background: ${colors[type] || colors.info}; color: white;
        padding: 16px 20px; border-radius: 4px; max-width: 350px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1); font-size: 14px;
      `;
      toast.textContent = message;

      document.body.appendChild(toast);
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 5000);
    };

    // Queries
    const {
      data: booklists,
      isLoading,
      error,
      refetch
    } = useQuery({
      queryKey: ['booklists'],
      queryFn: () => apiService.fetchUserLists(1, 50),
      staleTime: 5 * 60 * 1000,
    });

    const {
      data: books,
      isLoading: booksLoading
    } = useQuery({
      queryKey: ['books'],
      queryFn: () => apiService.books.fetchBooks({ page: 1, limit: 50 }),
      staleTime: 5 * 60 * 1000,
    });

    // Categories query for category names
    const { data: categories } = useQuery({
      queryKey: ['categories'],
      queryFn: () => apiService.fetchCategories(),
      staleTime: 10 * 60 * 1000,
    });

    // Booklist detail query
    const {
      data: selectedBooklistDetails,
      isLoading: viewingBooklistLoading,
      refetch: refetchBooklistDetails
    } = useQuery({
      queryKey: computed(() => ['booklist-detail', selectedBooklistId.value]),
      queryFn: () => apiService.getBooklistById(selectedBooklistId.value),
      enabled: computed(() => !!selectedBooklistId.value),
      staleTime: 3 * 60 * 1000,
    });

    // Mutations
    const createMutation = useMutation({
      mutationFn: (listData) => apiService.createBooklist(listData),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['booklists'] });
      },
    });

    const renameMutation = useMutation({
      mutationFn: ({ id, name }) => apiService.renameBooklist(id, name),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['booklists'] });
      },
    });

    const deleteMutation = useMutation({
      mutationFn: (id) => apiService.deleteBooklist(id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['booklists'] });
      },
    });

    const addBookMutation = useMutation({
      mutationFn: ({ listId, bookId }) => apiService.addBookToList(listId, bookId),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['booklists'] });
        refetchBooklistDetails();
      },
    });

    const removeBookMutation = useMutation({
      mutationFn: ({ listId, bookId }) => apiService.removeBookFromList(listId, bookId),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['booklists'] });
        refetchBooklistDetails();
      },
    });

    // Loading states
    const addBookLoading = computed(() => addBookMutation.isLoading?.value || false);
    const removeBookLoading = computed(() => removeBookMutation.isLoading?.value || false);

    // Computed properties
    const filteredBooks = computed(() => {
      let allBooks = [];

      if (books.value?.books) {
        allBooks = books.value.books;
      } else if (Array.isArray(books.value)) {
        allBooks = books.value;
      }

      if (!bookSearch.value?.trim()) return allBooks;

      const searchTerm = bookSearch.value.toLowerCase();
      return allBooks.filter(book =>
        (book.bname || book.title)?.toLowerCase().includes(searchTerm) ||
        (book.bauthor || book.author)?.toLowerCase().includes(searchTerm)
      );
    });

    // Watch for selectedBooklist changes
    watch(selectedBooklist, (newBooklist) => {
      if (newBooklist?.id) {
        selectedBooklistId.value = newBooklist.id;
      }
    });

    // Utility Methods
    const formatDate = (dateString) => {
      if (!dateString) return '';
      return new Date(dateString).toLocaleDateString();
    };

    const formatRating = (rating) => {
      if (!rating || rating === 0) return 'N/A';
      return parseFloat(rating).toFixed(1);
    };

    const truncateDescription = (description) => {
      if (!description) return 'No description available';
      return description.length > 100 ? description.substring(0, 100) + '...' : description;
    };

    const getCategoryName = (categoryId) => {
      const category = categories.value?.find((cat) => cat.cid === categoryId);
      return category ? category.cname : 'Unknown';
    };

    // Modal Methods
    const closeCreateModal = () => {
      showCreateModal.value = false;
      newBooklistName.value = '';
    };

    const closeRenameModal = () => {
      showRenameModal.value = false;
      renameBooklistName.value = '';
      renamingBooklist.value = null;
    };

    const closeAllModals = () => {
      showCreateModal.value = false;
      showRenameModal.value = false;
      showViewModal.value = false;
      showAddBooksModal.value = false;
      selectedBooklist.value = null;
      selectedBooklistId.value = null;
      newBooklistName.value = '';
      renameBooklistName.value = '';
      renamingBooklist.value = null;
    };

    // Booklist CRUD Methods
    const submitCreateBooklist = async () => {
      if (!newBooklistName.value?.trim()) return;

      isCreating.value = true;

      try {
        await createMutation.mutateAsync({
          name: newBooklistName.value.trim()
        });
        showNotification(`Booklist "${newBooklistName.value.trim()}" created successfully!`, 'success');
        closeCreateModal();
      } catch (error) {
        console.error('Error creating booklist:', error);
        showNotification(`Failed to create booklist: ${error.message || 'Unknown error'}`, 'error');
      } finally {
        isCreating.value = false;
      }
    };

    const renameBooklist = (booklist) => {
      renamingBooklist.value = booklist;
      renameBooklistName.value = booklist.name;
      showRenameModal.value = true;
    };

    const submitRenameBooklist = async () => {
      if (!renameBooklistName.value?.trim() || !renamingBooklist.value) return;

      isRenaming.value = true;

      try {
        await renameMutation.mutateAsync({
          id: renamingBooklist.value.id,
          name: renameBooklistName.value.trim()
        });
        showNotification(`Booklist renamed to "${renameBooklistName.value.trim()}" successfully!`, 'success');
        closeRenameModal();
      } catch (error) {
        console.error('Error renaming booklist:', error);
        showNotification(`Failed to rename booklist: ${error.message || 'Unknown error'}`, 'error');
      } finally {
        isRenaming.value = false;
      }
    };

    const deleteBooklist = async (id) => {
      const booklistToDelete = booklists.value?.find(list => list.id === id);
      const booklistName = booklistToDelete?.name || 'this booklist';

      const confirmed = await showCustomConfirmDialog(
        'Confirm Delete',
        `Are you sure you want to delete "<strong>${booklistName}</strong>"?<br><br>
         <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 12px; border-radius: 4px; margin: 16px 0; color: #856404;">
           ⚠️ This action cannot be undone and will permanently remove the booklist.
         </div>`,
        'Delete Booklist',
        'Cancel'
      );

      if (!confirmed) return;

      try {
        await deleteMutation.mutateAsync(id);
        showNotification(`Booklist "${booklistName}" deleted successfully!`, 'success');
      } catch (error) {
        console.error('Error deleting booklist:', error);
        showNotification(`Failed to delete booklist: ${error.message || 'Unknown error'}`, 'error');
      }
    };

    const viewBooklist = (booklist) => {
      selectedBooklist.value = booklist;
      selectedBooklistId.value = booklist.id;
      showViewModal.value = true;
    };

    const addBooksToList = (booklist) => {
      selectedBooklist.value = booklist;
      showViewModal.value = false;
      showAddBooksModal.value = true;
      bookSearch.value = '';
    };

    // Book Management Methods
    const isBookInList = (bookId) => {
      if (!selectedBooklistDetails.value?.booklist?.books) return false;
      return selectedBooklistDetails.value.booklist.books.some(
        book => (book.bid || book.id) === bookId
      );
    };

    const addBookToList = async (listId, bookId) => {
      if (isBookInList(bookId)) return;

      const bookToAdd = filteredBooks.value?.find(book => (book.bid || book.id) === bookId);
      const bookTitle = bookToAdd?.bname || bookToAdd?.title || 'Book';

      try {
        await addBookMutation.mutateAsync({ listId, bookId });
        showNotification(`"${bookTitle}" added to booklist successfully!`, 'success');
      } catch (error) {
        console.error('Error adding book to list:', error);
        showNotification(`Failed to add "${bookTitle}" to booklist: ${error.message || 'Unknown error'}`, 'error');
      }
    };

    const removeBookFromList = async (listId, bookId) => {
      const bookToRemove = selectedBooklistDetails.value?.booklist?.books?.find(
        book => (book.bid || book.id) === bookId
      );
      const bookTitle = bookToRemove?.bname || bookToRemove?.title || 'this book';

      const confirmed = await showCustomConfirmDialog(
        'Remove Book',
        `Are you sure you want to remove "<strong>${bookTitle}</strong>" from this booklist?`,
        'Remove Book',
        'Cancel'
      );

      if (!confirmed) return;

      try {
        await removeBookMutation.mutateAsync({ listId, bookId });
        showNotification(`"${bookTitle}" removed from booklist successfully!`, 'success');
      } catch (error) {
        console.error('Error removing book from list:', error);
        showNotification(`Failed to remove "${bookTitle}" from booklist: ${error.message || 'Unknown error'}`, 'error');
      }
    };

    return {
      // State
      booklists,
      isLoading,
      error,
      showCreateModal,
      showRenameModal,
      showViewModal,
      showAddBooksModal,
      isCreating,
      isRenaming,
      selectedBooklist,
      selectedBooklistDetails,
      viewingBooklistLoading,
      bookSearch,
      booksLoading,
      filteredBooks,
      categories,
      newBooklistName,
      renameBooklistName,

      // Loading states
      addBookLoading,
      removeBookLoading,

      // Methods
      formatDate,
      formatRating,
      truncateDescription,
      getCategoryName,
      closeCreateModal,
      closeRenameModal,
      closeAllModals,
      submitCreateBooklist,
      renameBooklist,
      submitRenameBooklist,
      deleteBooklist,
      viewBooklist,
      addBooksToList,
      isBookInList,
      addBookToList,
      removeBookFromList,
      refetch
    };
  }
};
</script>

<style scoped>
.card {
  transition: transform 0.2s ease-in-out;
}

.card:hover {
  transform: translateY(-2px);
}

.book-detail-card {
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
  border: 1px solid #e9ecef;
}

.book-detail-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
}

.modal {
  background-color: rgba(0, 0, 0, 0.5);
}

.modal-xl .modal-dialog {
  max-width: 1140px;
}

.btn-sm {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.badge {
  font-size: 0.75rem;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

.dropdown-toggle::after {
  display: none;
}

.card-title {
  color: #495057;
  font-weight: 600;
  line-height: 1.3;
}

.text-muted {
  color: #6c757d !important;
}

.modal-backdrop {
  background-color: rgba(0, 0, 0, 0.5);
}

/* Star ratings */
.fa-star {
  font-size: 0.875rem;
}

.text-warning .fa-star {
  color: #ffc107 !important;
}

/* Category badges */
.badge.bg-light {
  color: #495057 !important;
  border: 1px solid #dee2e6;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .modal-xl .modal-dialog {
    max-width: 95%;
    margin: 1rem auto;
  }

  .card-body .d-flex.gap-2 {
    flex-direction: column;
    gap: 0.5rem !important;
  }

  .d-flex.gap-2 .btn {
    width: 100%;
  }
}
</style>
