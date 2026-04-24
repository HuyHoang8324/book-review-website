<template>
  <div class="card mb-4">
    <div class="card-header">
      <h5 class="card-title mb-0">
        <i class="fas fa-search me-2"></i>
        Search Books
      </h5>
    </div>
    <div class="card-body">
      <form @submit.prevent="performSearch">
        <div class="row g-3">
          <div class="col-md-4">
            <label for="titleSearch" class="form-label">Title</label>
            <input id="titleSearch" v-model="searchForm.title" type="text" class="form-control"
              placeholder="Search by title..." />
          </div>
          <div class="col-md-4">
            <label for="authorSearch" class="form-label">Author</label>
            <input id="authorSearch" v-model="searchForm.author" type="text" class="form-control"
              placeholder="Search by author..." />
          </div>
          <div class="col-md-4">
            <label for="categorySearch" class="form-label">Category</label>
            <select id="categorySearch" v-model="searchForm.category" class="form-select">
              <option value="">All Categories</option>
              <option v-for="cat in categories" :key="cat.cid" :value="cat.cid">
                {{ cat.cname }}
              </option>
            </select>
          </div>
        </div>
        <div class="row mt-3">
          <div class="col-12">
            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-primary" :disabled="isSearchEmpty || isSearching">
                <i class="fas fa-search me-1"></i>
                {{ isSearching ? 'Searching...' : 'Search' }}
              </button>
              <button type="button" class="btn btn-outline-secondary" @click="clearSearch" :disabled="isSearchEmpty">
                <i class="fas fa-times me-1"></i> Clear
              </button>
            </div>
          </div>
        </div>
      </form>

      <div v-if="showingResults" class="mt-3">
        <h6 class="text-muted mb-2">Active Filters:</h6>
        <div class="d-flex flex-wrap gap-2">
          <span v-if="searchForm.title" class="badge bg-primary">
            Title: {{ searchForm.title }}
            <button type="button" class="btn-close btn-close-white ms-1" @click="clearFilter('title')"></button>
          </span>
          <span v-if="searchForm.author" class="badge bg-info">
            Author: {{ searchForm.author }}
            <button type="button" class="btn-close btn-close-white ms-1" @click="clearFilter('author')"></button>
          </span>
          <span v-if="searchForm.category" class="badge bg-success">
            Category: {{ getCategoryName(searchForm.category) }}
            <button type="button" class="btn-close btn-close-white ms-1" @click="clearFilter('category')"></button>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted } from 'vue';

export default {
  name: 'BookSearch',
  props: {
    categories: {
      type: Array,
      default: () => []
    },
    showingResults: {
      type: Boolean,
      default: false
    },
    searchResults: {
      type: Array,
      default: null
    },
    isSearching: {
      type: Boolean,
      default: false
    },
    initialCategory: {
      type: Number,
      default: null
    }
  },
  emits: ['search', 'clear'],
  setup(props, { emit }) {
    const searchForm = ref({ title: '', author: '', category: '' });

    const isSearchEmpty = computed(() =>
      !searchForm.value.title.trim() &&
      !searchForm.value.author.trim() &&
      !searchForm.value.category
    );

    const performSearch = () => {
      if (isSearchEmpty.value) return;

      const searchParams = {
        title: searchForm.value.title.trim(),
        author: searchForm.value.author.trim(),
        category: searchForm.value.category
      };

      // Remove empty values
      Object.keys(searchParams).forEach(key => {
        if (!searchParams[key]) {
          delete searchParams[key];
        }
      });

      emit('search', searchParams);
    };

    const clearSearch = () => {
      searchForm.value = { title: '', author: '', category: '' };
      emit('clear');
    };

    const clearFilter = (key) => {
      searchForm.value[key] = '';

      if (isSearchEmpty.value) {
        emit('clear');
      } else {
        const searchParams = {
          title: searchForm.value.title.trim(),
          author: searchForm.value.author.trim(),
          category: searchForm.value.category
        };

        // Remove empty values
        Object.keys(searchParams).forEach(key => {
          if (!searchParams[key]) {
            delete searchParams[key];
          }
        });

        emit('search', searchParams);
      }
    };

    const getCategoryName = (cid) => {
      const category = props.categories.find(cat => cat.cid == cid);
      return category ? category.cname : 'Unknown';
    };

    // Watch for initial category changes
    watch(() => props.initialCategory, (newCategoryId) => {
      if (newCategoryId) {
        searchForm.value.category = newCategoryId;
        // Automatically perform search if we have an initial category
        performSearch();
      }
    }, { immediate: true });

    // Watch for changes in showingResults to reset form when search is cleared externally
    watch(() => props.showingResults, (newVal) => {
      if (!newVal && !props.initialCategory) {
        searchForm.value = { title: '', author: '', category: '' };
      }
    });

    // Initialize form with initial category on mount
    onMounted(() => {
      if (props.initialCategory) {
        searchForm.value.category = props.initialCategory;
      }
    });

    return {
      searchForm,
      isSearchEmpty,
      performSearch,
      clearSearch,
      clearFilter,
      getCategoryName
    };
  }
};
</script>

<style scoped>
.card-header {
  background-color: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
}

.badge {
  font-size: 0.875rem;
  display: inline-flex;
  align-items: center;
}

.btn-close-white {
  --bs-btn-close-color: #fff;
  --bs-btn-close-hover-color: #fff;
  --bs-btn-close-focus-shadow: 0 0 0 0.25rem rgba(255, 255, 255, 0.25);
}

.btn-close {
  font-size: 0.75rem;
  padding: 0;
  width: 0.75rem;
  height: 0.75rem;
}

.alert-info {
  border-left: 4px solid #0dcaf0;
}

@media (max-width: 768px) {
  .d-flex.gap-2 {
    flex-direction: column;
  }

  .d-flex.flex-wrap.gap-2 {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
