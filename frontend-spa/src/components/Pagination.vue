<template>
  <nav aria-label="Page navigation" class="mt-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div class="text-muted">
        Showing {{ startItem }} to {{ endItem }} of {{ totalItems }} results
      </div>
      <div class="text-muted">
        Page {{ currentPage }} of {{ totalPages }}
      </div>
    </div>

    <ul class="pagination justify-content-center">
      <li class="page-item" :class="{ disabled: currentPage === 1 }">
        <button class="page-link" @click="goToPage(1)" :disabled="currentPage === 1" aria-label="First page">
          <i class="fas fa-angle-double-left"></i>
        </button>
      </li>

      <li class="page-item" :class="{ disabled: currentPage === 1 }">
        <button class="page-link" @click="goToPage(currentPage - 1)" :disabled="currentPage === 1"
          aria-label="Previous page">
          <i class="fas fa-angle-left"></i>
        </button>
      </li>

      <li v-for="page in visiblePages" :key="page" class="page-item" :class="{ active: page === currentPage }">
        <button v-if="page !== '...'" class="page-link" @click="goToPage(page)" :aria-label="`Go to page ${page}`">
          {{ page }}
        </button>
        <span v-else class="page-link">...</span>
      </li>

      <li class="page-item" :class="{ disabled: currentPage === totalPages }">
        <button class="page-link" @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages"
          aria-label="Next page">
          <i class="fas fa-angle-right"></i>
        </button>
      </li>

      <li class="page-item" :class="{ disabled: currentPage === totalPages }">
        <button class="page-link" @click="goToPage(totalPages)" :disabled="currentPage === totalPages"
          aria-label="Last page">
          <i class="fas fa-angle-double-right"></i>
        </button>
      </li>
    </ul>

    <div class="d-flex justify-content-center mt-3">
      <div class="input-group" style="max-width: 200px;">
        <span class="input-group-text">Go to page:</span>
        <input type="number" class="form-control" v-model.number="jumpToPage" :min="1" :max="totalPages"
          @keyup.enter="goToJumpPage" />
        <button class="btn btn-outline-secondary" @click="goToJumpPage" :disabled="!isValidJumpPage">
          Go
        </button>
      </div>
    </div>
  </nav>
</template>

<script>
import { ref, computed, watch } from 'vue';

export default {
  name: 'Pagination',
  props: {
    currentPage: {
      type: Number,
      required: true
    },
    totalPages: {
      type: Number,
      required: true
    },
    totalItems: {
      type: Number,
      required: true
    }
  },
  emits: ['update:currentPage'],
  setup(props, { emit }) {
    const jumpToPage = ref(props.currentPage);

    const goToPage = (page) => {
      if (page >= 1 && page <= props.totalPages && page !== props.currentPage) {
        emit('update:currentPage', page);
      }
    };

    const goToJumpPage = () => {
      goToPage(jumpToPage.value);
    };

    const itemsPerPage = 12; // Default, could be passed as prop if dynamic

    const startItem = computed(() => {
      return (props.currentPage - 1) * itemsPerPage + 1;
    });

    const endItem = computed(() => {
      return Math.min(props.currentPage * itemsPerPage, props.totalItems);
    });

    const isValidJumpPage = computed(() => {
      return jumpToPage.value >= 1 && jumpToPage.value <= props.totalPages;
    });

    const visiblePages = computed(() => {
      const pages = [];
      const maxVisible = 5;
      let start = Math.max(1, props.currentPage - 2);
      let end = Math.min(props.totalPages, start + maxVisible - 1);

      if (end - start < maxVisible - 1) {
        start = Math.max(1, end - maxVisible + 1);
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (start > 1) {
        pages.unshift('...');
        pages.unshift(1);
      }

      if (end < props.totalPages) {
        pages.push('...');
        pages.push(props.totalPages);
      }

      return pages;
    });

    watch(() => props.currentPage, (newPage) => {
      jumpToPage.value = newPage;
    });

    return {
      jumpToPage,
      goToPage,
      goToJumpPage,
      startItem,
      endItem,
      visiblePages,
      isValidJumpPage
    };
  }
};
</script>

<style scoped>
.page-item.disabled .page-link {
  pointer-events: none;
  opacity: 0.5;
}
</style>
