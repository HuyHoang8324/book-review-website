<template>
  <div class="container-fluid py-4">
    <div class="row">
      <div class="col-12">
        <div class="d-flex justify-content-between align-items-center mb-4">
          <h2 class="h3 mb-0">
            <i class="fas fa-book me-2 text-primary"></i>
            Book Management
          </h2>
          <div class="d-flex gap-2">
            <button class="btn btn-success" @click="showAddModal = true" :disabled="isLoading">
              <i class="fas fa-plus me-2"></i>
              Add Book
            </button>
            <button class="btn btn-primary" @click="showCategoryModal = true" :disabled="isLoading">
              <i class="fas fa-tags me-2"></i>
              Manage Categories
            </button>
          </div>
        </div>

        <div v-if="isLoading && !books.length" class="text-center py-4">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
          <p class="mt-2">Loading books...</p>
        </div>

        <div v-if="error" class="alert alert-danger" role="alert">
          <i class="fas fa-exclamation-triangle me-2"></i>
          {{ error }}
          <button class="btn btn-outline-danger btn-sm ms-2" @click="refetchBooksAction">
            Try Again
          </button>
        </div>

        <BookSearch :categories="categories" :showing-results="showingResults" :search-results="books"
          :is-searching="isLoading" @search="handleSearch" @clear="clearSearch" />

        <div v-if="!showingResults && !isLoading && !error" class="mt-3 mb-3">
          <span class="text-muted">
            <i class="fas fa-info-circle me-1"></i>
            Browse all books for management
          </span>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="d-flex justify-content-between align-items-center">
              <span>Books ({{ booksData?.totalItems || 0 }} total)</span>
              <button class="btn btn-sm btn-outline-danger" @click="bulkDelete"
                :disabled="selectedBooks.length === 0 || isDeletingBook">
                <i class="fas fa-trash me-1"></i>
                <span v-if="isDeletingBook">Deleting...</span>
                <span v-else>Delete Selected ({{ selectedBooks.length }})</span>
              </button>
            </div>
          </div>
          <div class="card-body p-0">
            <div class="table-responsive">
              <table class="table table-hover mb-0">
                <thead class="table-light">
                  <tr>
                    <th width="40">
                      <input type="checkbox" class="form-check-input" @change="selectAllBooks"
                        :checked="selectedBooks.length === books.length && books.length > 0">
                    </th>
                    <th width="80">Cover</th>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Categories</th>
                    <th>Rating</th>
                    <th width="120">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!books.length && !isLoading">
                    <td colspan="7" class="text-center py-4 text-muted">
                      No books found
                    </td>
                  </tr>
                  <tr v-for="book in books" :key="book.bid">
                    <td>
                      <input type="checkbox" class="form-check-input" :value="book.bid" v-model="selectedBooks">
                    </td>
                    <td>
                      <img :src="book.coverUrl || '/uploads/covers/default-book.png'" :alt="book.bname"
                        class="img-thumbnail" style="width: 40px; height: 56px; object-fit: cover;"
                        @error="$event.target.src = '/uploads/covers/default-book.png'">
                    </td>
                    <td>
                      <div class="fw-medium">{{ book.bname }}</div>
                      <small class="text-muted">ID: {{ book.bid }}</small>
                    </td>
                    <td>{{ book.bauthor }}</td>
                    <td>
                      <span v-for="categoryId in book.categories" :key="categoryId"
                        class="badge bg-light text-dark me-1">
                        {{ getCategoryName(categoryId) }}
                      </span>
                    </td>
                    <td>
                      <div class="d-flex align-items-center">
                        <i class="fas fa-star text-warning me-1"></i>
                        {{ book.brating ? Number(book.brating).toFixed(1) : 'N/A' }}
                      </div>
                    </td>
                    <td>
                      <div class="btn-group" role="group">
                        <button class="btn btn-sm btn-outline-primary" @click="editBook(book)" title="Edit">
                          <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" @click="deleteBookAction(book)" title="Delete"
                          :disabled="isDeletingBook">
                          <i class="fas fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="mt-4">
          <Pagination :totalPages="booksData.totalPages" :currentPage="booksData.currentPage"
            :totalItems="booksData.totalItems" :itemsPerPage="itemsPerPage" @update:currentPage="handlePageChange" />
        </div>
      </div>
    </div>

    <!-- Add/Edit Book Modal -->
    <div class="modal" :class="{ show: showAddModal }" :style="{ display: showAddModal ? 'block' : 'none' }">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{ editingBook ? 'Edit Book' : 'Add New Book' }}
            </h5>
            <button type="button" class="btn-close" @click="closeAddModal"></button>
          </div>
          <div class="modal-body">
            <div v-if="validationErrors.length > 0" class="alert alert-danger" role="alert">
              <i class="fas fa-exclamation-triangle me-2"></i>
              <strong>Please fix the following errors:</strong>
              <ul class="mb-0 mt-2">
                <li v-for="error in validationErrors" :key="error">{{ error }}</li>
              </ul>
            </div>

            <form @submit.prevent="saveBook" enctype="multipart/form-data">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">Title *</label>
                  <input type="text" class="form-control" :class="{ 'is-invalid': fieldErrors.bname }"
                    v-model="bookForm.bname" maxlength="255" @input="clearFieldError('bname')"
                    @blur="validateField('bname')">
                  <div v-if="fieldErrors.bname" class="invalid-feedback">
                    {{ fieldErrors.bname }}
                  </div>
                </div>
                <div class="col-md-6">
                  <label class="form-label">Author *</label>
                  <input type="text" class="form-control" :class="{ 'is-invalid': fieldErrors.bauthor }"
                    v-model="bookForm.bauthor" maxlength="255" @input="clearFieldError('bauthor')"
                    @blur="validateField('bauthor')">
                  <div v-if="fieldErrors.bauthor" class="invalid-feedback">
                    {{ fieldErrors.bauthor }}
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label">Categories *</label>
                  <div class="row" :class="{ 'border border-danger rounded p-2': fieldErrors.categories }">
                    <div v-for="category in categories" :key="category.cid" class="col-md-4 mb-2">
                      <div class="form-check">
                        <input class="form-check-input" type="checkbox" :value="category.cid"
                          v-model="bookForm.categories" :id="`category-${category.cid}`"
                          @change="clearFieldError('categories')">
                        <label class="form-check-label" :for="`category-${category.cid}`">
                          {{ category.cname }}
                        </label>
                      </div>
                    </div>
                  </div>
                  <div v-if="fieldErrors.categories" class="text-danger mt-1">
                    <small>{{ fieldErrors.categories }}</small>
                  </div>
                  <small class="form-text text-muted">Select at least one category</small>
                </div>
                <div class="col-12">
                  <label class="form-label">Cover Image</label>
                  <input type="file" class="form-control" ref="coverFileInput" @change="handleFileChange"
                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp">
                  <small class="form-text text-muted">
                    Allowed formats: JPEG, JPG, PNG, GIF, WEBP. Max size: 10MB
                  </small>
                  <div v-if="selectedFile" class="mt-2">
                    <span class="badge bg-info">Selected: {{ selectedFile.name }}</span>
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label">Description *</label>
                  <textarea class="form-control" :class="{ 'is-invalid': fieldErrors.bdescription }" rows="4"
                    v-model="bookForm.bdescription" maxlength="5000" @input="clearFieldError('bdescription')"
                    @blur="validateField('bdescription')"></textarea>
                  <div v-if="fieldErrors.bdescription" class="invalid-feedback">
                    {{ fieldErrors.bdescription }}
                  </div>
                  <small class="form-text text-muted">
                    {{ bookForm.bdescription?.length || 0 }}/5000 characters
                  </small>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeAddModal">Cancel</button>
            <button type="button" class="btn btn-primary" @click="saveBook" :disabled="isAddingBook || isUpdatingBook">
              <span v-if="isAddingBook || isUpdatingBook" class="spinner-border spinner-border-sm me-2"></span>
              {{ editingBook ? 'Update' : 'Create' }} Book
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Category Management Modal -->
    <div class="modal" :class="{ show: showCategoryModal }" :style="{ display: showCategoryModal ? 'block' : 'none' }">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Manage Categories</h5>
            <button type="button" class="btn-close" @click="showCategoryModal = false"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <div class="input-group">
                <input type="text" class="form-control" v-model="newCategoryName" placeholder="New category name"
                  maxlength="100" @keyup.enter="addCategory">
                <button class="btn btn-primary" @click="addCategory"
                  :disabled="!newCategoryName.trim() || isAddingCategory">
                  <span v-if="isAddingCategory" class="spinner-border spinner-border-sm me-2"></span>
                  Add
                </button>
              </div>
            </div>

            <div v-if="isLoadingCategories" class="text-center py-3">
              <div class="spinner-border spinner-border-sm text-primary" role="status">
                <span class="visually-hidden">Loading categories...</span>
              </div>
            </div>

            <div v-else class="list-group">
              <div v-for="category in categories" :key="category.cid"
                class="list-group-item d-flex justify-content-between align-items-center">
                <span>{{ category.cname }}</span>
                <div>
                  <button class="btn btn-sm btn-outline-danger" @click="deleteCategory(category)"
                    :disabled="isDeletingCategory" title="Delete Category">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </div>
              <div v-if="!categories.length" class="list-group-item text-center text-muted">
                No categories found
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showAddModal || showCategoryModal" class="modal-backdrop fade show"
      @click="closeAddModal(); showCategoryModal = false"></div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { useAdminBooks, useAdminCategories } from '@/composables/useAdmin.js';
import { adminBooksService } from '@/services/api.service';
import BookSearch from '@/components/BookSearch.vue';
import Pagination from '@/components/Pagination.vue';
import apiService from '@/services/api.service';

export default {
  name: 'BookManager',
  components: {
    BookSearch,
    Pagination
  },
  setup() {
    const {
      addBook,
      updateBook,
      deleteBook,
      isAddingBook,
      isUpdatingBook,
      isDeletingBook
    } = useAdminBooks();

    const {
      categories,
      isLoadingCategories,
      refetchCategories,
      addCategory: addCategoryMutation,
      deleteCategory: deleteCategoryMutation,
      isAddingCategory,
      isDeletingCategory
    } = useAdminCategories();

    const searchQuery = ref(null);
    const showingResults = ref(false);
    const currentPage = ref(1);
    const itemsPerPage = ref(12);
    const selectedBooks = ref([]);
    const showAddModal = ref(false);
    const showCategoryModal = ref(false);
    const editingBook = ref(null);
    const newCategoryName = ref('');
    const selectedFile = ref(null);
    const coverFileInput = ref(null);

    const validationErrors = ref([]);
    const fieldErrors = ref({
      bname: null,
      bauthor: null,
      categories: null,
      bdescription: null
    });

    const bookForm = ref({
      bname: '',
      bauthor: '',
      bdescription: '',
      categories: []
    });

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

    const {
      data: booksQueryData,
      isLoading: isLoadingBooks,
      error: booksQueryError,
      refetch: refetchBooks
    } = useQuery({
      queryKey: ['admin', 'books', currentPage, itemsPerPage],
      queryFn: () => adminBooksService.fetchBooks(currentPage.value, itemsPerPage.value),
      enabled: computed(() => !showingResults.value),
      staleTime: 5 * 60 * 1000,
      keepPreviousData: true,
    });

    const {
      data: searchData,
      isLoading: searchLoading,
      error: searchError,
    } = useQuery({
      queryKey: ['admin', 'books', 'search', searchQuery, currentPage, itemsPerPage],
      queryFn: () => {
        if (!searchQuery.value) return Promise.resolve({
          books: [], totalRecords: 0, lastPage: 1, page: 1, limit: itemsPerPage.value
        });
        return apiService.books.searchBooks({
          ...searchQuery.value,
          page: currentPage.value,
          limit: itemsPerPage.value,
        });
      },
      enabled: computed(() => showingResults.value && !!searchQuery.value),
      staleTime: 2 * 60 * 1000,
      keepPreviousData: true,
    });

    const books = computed(() => {
      return showingResults.value ? (searchData.value?.books || []) : (booksQueryData.value?.books || []);
    });

    const booksData = computed(() => {
      const data = showingResults.value ? searchData.value : booksQueryData.value;
      if (!data) {
        return { currentPage: 1, totalPages: 1, totalItems: 0 };
      }
      return {
        currentPage: data.page || currentPage.value,
        totalPages: data.lastPage || 1,
        totalItems: data.totalRecords || 0
      };
    });

    const isLoading = computed(() => {
      return showingResults.value ? searchLoading.value : isLoadingBooks.value;
    });

    const error = computed(() => {
      const queryError = showingResults.value ? searchError.value : booksQueryError.value;
      return queryError?.message || null;
    });

    const validateField = (fieldName) => {
      const validations = {
        bname: () => !bookForm.value.bname?.trim() ? 'Title is required' : null,
        bauthor: () => !bookForm.value.bauthor?.trim() ? 'Author is required' : null,
        categories: () => !bookForm.value.categories?.length ? 'Please select at least one category' : null,
        bdescription: () => !bookForm.value.bdescription?.trim() ? 'Description is required' : null
      };
      fieldErrors.value[fieldName] = validations[fieldName]?.() || null;
    };

    const clearFieldError = (fieldName) => {
      fieldErrors.value[fieldName] = null;
      const errorMessages = {
        bname: 'Title is required',
        bauthor: 'Author is required',
        categories: 'Please select at least one category',
        bdescription: 'Description is required'
      };
      const errorMessage = errorMessages[fieldName];
      if (errorMessage) {
        const index = validationErrors.value.indexOf(errorMessage);
        if (index > -1) {
          validationErrors.value.splice(index, 1);
        }
      }
    };

    const validateForm = () => {
      validationErrors.value = [];
      Object.keys(fieldErrors.value).forEach(field => {
        validateField(field);
        if (fieldErrors.value[field]) {
          validationErrors.value.push(fieldErrors.value[field]);
        }
      });
      return validationErrors.value.length === 0;
    };

    const handleSearch = (searchParams) => {
      currentPage.value = 1;
      searchQuery.value = searchParams;
      showingResults.value = true;
    };

    const clearSearch = () => {
      currentPage.value = 1;
      searchQuery.value = null;
      showingResults.value = false;
    };

    const refetchBooksAction = async () => {
      currentPage.value = 1;
      if (showingResults.value) {
        searchQuery.value = { ...searchQuery.value };
      } else {
        await refetchBooks();
      }
    };

    const handlePageChange = (page) => {
      currentPage.value = page;
    };

    const selectAllBooks = (event) => {
      selectedBooks.value = event.target.checked ? books.value.map(book => book.bid) : [];
    };

    const editBook = (book) => {
      editingBook.value = book;
      bookForm.value = {
        bname: book.bname,
        bauthor: book.bauthor,
        bdescription: book.bdescription,
        categories: book.categories || []
      };
      selectedFile.value = null;
      validationErrors.value = [];
      Object.keys(fieldErrors.value).forEach(key => {
        fieldErrors.value[key] = null;
      });
      showAddModal.value = true;
    };

    const deleteBookAction = async (book) => {
      const confirmed = await showCustomConfirmDialog(
        'Confirm Delete',
        `Are you sure you want to delete "<strong>${book.bname}</strong>"?<br><br>
         <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 12px; border-radius: 4px; margin: 16px 0; color: #856404;">
           ⚠️ This action cannot be undone and will permanently remove the book.
         </div>`,
        'Delete Book',
        'Cancel'
      );

      if (confirmed) {
        try {
          await deleteBook(book.bid);
          await refetchBooks();
          selectedBooks.value = selectedBooks.value.filter(id => id !== book.bid);
          showNotification(`"${book.bname}" has been deleted successfully.`, 'success');
        } catch (err) {
          showNotification(`Failed to delete "${book.bname}": ${err.message || 'Unknown error'}`, 'error');
        }
      }
    };

    const bulkDelete = async () => {
      if (selectedBooks.value.length === 0) return;

      const confirmed = await showCustomConfirmDialog(
        'Confirm Bulk Delete',
        `Are you sure you want to delete <strong>${selectedBooks.value.length} selected book${selectedBooks.value.length === 1 ? '' : 's'}</strong>?<br><br>
         <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 12px; border-radius: 4px; margin: 16px 0; color: #856404;">
           ⚠️ This action cannot be undone and will permanently remove all selected books.
         </div>`,
        'Delete Books',
        'Cancel'
      );

      if (confirmed) {
        try {
          const deletePromises = selectedBooks.value.map(bookId => deleteBook(bookId));
          await Promise.all(deletePromises);

          const deletedCount = selectedBooks.value.length;
          selectedBooks.value = [];
          await refetchBooks();
          showNotification(`${deletedCount} book${deletedCount === 1 ? '' : 's'} deleted successfully.`, 'success');
        } catch (err) {
          showNotification(`Failed to delete books: ${err.message || 'Unknown error'}`, 'error');
        }
      }
    };

    const handleFileChange = (event) => {
      const file = event.target.files[0];
      if (file) {
        if (file.size > 10 * 1024 * 1024) {
          showNotification('File size must be less than 10MB', 'warning');
          coverFileInput.value.value = '';
          return;
        }
        selectedFile.value = file;
      } else {
        selectedFile.value = null;
      }
    };

    const saveBook = async () => {
      if (!validateForm()) return;

      try {
        const formData = new FormData();
        formData.append('bname', bookForm.value.bname.trim());
        formData.append('bauthor', bookForm.value.bauthor.trim());
        formData.append('bdescription', bookForm.value.bdescription.trim());

        if (bookForm.value.categories.length > 0) {
          formData.append('categories', bookForm.value.categories.join(','));
        }

        if (selectedFile.value) {
          formData.append('bcover', selectedFile.value);
        }

        if (editingBook.value) {
          await updateBook({ bid: editingBook.value.bid, bookData: formData });
          showNotification(`"${bookForm.value.bname}" updated successfully.`, 'success');
        } else {
          await addBook(formData);
          showNotification(`"${bookForm.value.bname}" added successfully.`, 'success');
        }

        await refetchBooks();
        closeAddModal();
      } catch (err) {
        showNotification(`Failed to save book: ${err.message || 'Unknown error'}`, 'error');
      }
    };

    const closeAddModal = () => {
      showAddModal.value = false;
      editingBook.value = null;
      selectedFile.value = null;
      if (coverFileInput.value) {
        coverFileInput.value.value = '';
      }
      bookForm.value = { bname: '', bauthor: '', bdescription: '', categories: [] };
      validationErrors.value = [];
      Object.keys(fieldErrors.value).forEach(key => {
        fieldErrors.value[key] = null;
      });
    };

    const addCategory = async () => {
      if (!newCategoryName.value.trim()) return;

      try {
        const categoryName = newCategoryName.value.trim();
        await addCategoryMutation({ cname: categoryName });
        newCategoryName.value = '';
        await refetchCategories();
        showNotification(`Category "${categoryName}" added successfully.`, 'success');
      } catch (err) {
        showNotification(`Failed to add category: ${err.message || 'Unknown error'}`, 'error');
      }
    };

    const deleteCategory = async (category) => {
      const confirmed = await showCustomConfirmDialog(
        'Confirm Delete Category',
        `Are you sure you want to delete the category "<strong>${category.cname}</strong>"?`,
        'Delete Category',
        'Cancel'
      );

      if (confirmed) {
        try {
          await deleteCategoryMutation({ cid: category.cid, cascade: false });
          showNotification(`Category "${category.cname}" deleted successfully.`, 'success');
        } catch (err) {
          const errorMessage = err.message || 'Failed to delete category';

          if (errorMessage.includes('Cannot delete category with') && errorMessage.includes('associated books')) {
            const bookCountMatch = errorMessage.match(/(\d+) associated books/);
            const bookCount = bookCountMatch ? bookCountMatch[1] : 'some';

            const cascadeConfirm = await showCustomConfirmDialog(
              'Category In Use',
              `"<strong>${category.cname}</strong>" is assigned to <strong>${bookCount} book${bookCount === '1' ? '' : 's'}</strong>.<br><br>
           <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 12px; border-radius: 4px; margin: 16px 0; color: #856404;">
             <strong>Choose an option:</strong><br>
             • <strong>Remove & Delete:</strong> Remove "${category.cname}" from all books and delete the category<br>
             • <strong>Cancel:</strong> Keep the category and books unchanged<br><br>
             <em>Note: This will not delete the books, only remove this category from them.</em>
           </div>`,
              'Remove & Delete',
              'Cancel'
            );

            if (cascadeConfirm) {
              try {
                const result = await deleteCategoryMutation({ cid: category.cid, cascade: true });
                showNotification(
                  result.message || `Category "${category.cname}" deleted successfully and removed from ${bookCount} book${bookCount === '1' ? '' : 's'}.`,
                  'success'
                );
              } catch (cascadeErr) {
                showNotification(`Failed to delete category: ${cascadeErr.message || 'Unknown error'}`, 'error');
              }
            }
          } else {
            showNotification(`Error: ${errorMessage}`, 'error');
          }
        }
      }
    };

    const getCategoryName = (categoryId) => {
      const category = categories.value?.find(cat => cat.cid === categoryId);
      return category ? category.cname : null;
    };

    onMounted(async () => {
      await refetchCategories();
    });

    return {
      books,
      booksData,
      categories,
      isLoading,
      isLoadingCategories,
      error,
      currentPage,
      itemsPerPage,
      selectedBooks,
      showAddModal,
      showCategoryModal,
      editingBook,
      bookForm,
      newCategoryName,
      selectedFile,
      coverFileInput,
      showingResults,
      validationErrors,
      fieldErrors,
      isAddingBook,
      isUpdatingBook,
      isDeletingBook,
      isAddingCategory,
      isDeletingCategory,
      handleSearch,
      clearSearch,
      refetchBooks: refetchBooksAction,
      handlePageChange,
      selectAllBooks,
      editBook,
      deleteBookAction,
      bulkDelete,
      handleFileChange,
      saveBook,
      closeAddModal,
      addCategory,
      deleteCategory,
      getCategoryName,
      validateField,
      clearFieldError,
      validateForm
    };
  }
};
</script>

<style scoped>
.modal {
  background-color: rgba(0, 0, 0, 0.5);
}

.table th {
  border-top: none;
  font-weight: 600;
  color: #495057;
}

.btn-group .btn {
  border-radius: 4px;
  margin-right: 2px;
}

.btn-group .btn:last-child {
  margin-right: 0;
}

.img-thumbnail {
  border-radius: 4px;
}

.card {
  border: none;
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
}

.card-header {
  background-color: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
}

.form-label {
  font-weight: 500;
  color: #495057;
}

.list-group-item {
  border: 1px solid #dee2e6;
}

.badge {
  font-size: 0.75em;
}

.form-check {
  margin-bottom: 0.25rem;
}

.spinner-border-sm {
  width: 0.875rem;
  height: 0.875rem;
}

.is-invalid {
  border-color: #dc3545;
}

.invalid-feedback {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  font-size: 0.875em;
  color: #dc3545;
}

.border-danger {
  border-color: #dc3545 !important;
}

.text-danger {
  color: #dc3545 !important;
}
</style>
