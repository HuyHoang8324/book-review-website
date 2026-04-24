// src/composables/useBooks.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { booksService } from '@/services/api.service';
import apiService from '@/services/api.service';
import { ref, computed, unref } from 'vue';

// Individual book query hook - this is what BookInfo.vue should use
export function useBookQuery(bookId) {
  return useQuery({
    queryKey: ['book', bookId],
    queryFn: () => booksService.fetchBook(bookId),
    enabled: !!bookId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (updated from deprecated cacheTime)
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}

// Book ratings query hook - simplified approach
export function useBookRatingsQuery(bookId, page, limit = 10) {
  return useQuery({
    queryKey: ['book-ratings', bookId, page, limit],
    queryFn: async () => {
      const actualBookId = unref(bookId);
      const actualPage = unref(page);

      if (!actualBookId) {
        throw new Error('Book ID is required');
      }

      return booksService.fetchBookRatings(actualBookId, {
        page: actualPage,
        limit: unref(limit),
      });
    },
    enabled: computed(() => !!unref(bookId)),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
  });
}

// Rate book mutation hook
export function useRateBookMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, rating }) => {
      return booksService.rateBook(id, rating);
    },
    onSuccess: (data, variables) => {
      // Invalidate and refetch related queries
      queryClient.invalidateQueries({ queryKey: ['book', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['book-ratings', variables.id] });
    },
    onError: (error) => {
      console.error('Error rating book:', error);
    },
  });
}

export function useBooks() {
  const queryClient = useQueryClient();

  // Fetch all books with pagination (no search params here)
  const getBooks = (params = {}) => {
    const { page = 1, limit = 10 } = params;

    return useQuery({
      queryKey: ['books', 'all', page, limit],
      queryFn: () => booksService.fetchBooks({ page, limit }),
      keepPreviousData: true,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
    });
  };

  // Get a single book by ID
  const getBook = (bookId) => {
    return useBookQuery(bookId);
  };

  // Get book ratings
  const getBookRatings = (bookId, page = 1, limit = 10) => {
    return useBookRatingsQuery(bookId, page, limit);
  };

  // Search books (no pagination support from backend)
  const searchBooks = (searchParams) => {
    return useQuery({
      queryKey: ['books', 'search', searchParams],
      queryFn: () => booksService.searchBooks(searchParams),
      enabled: !!(searchParams.title || searchParams.author || searchParams.category),
      staleTime: 2 * 60 * 1000, // 2 minutes for search results
      gcTime: 5 * 60 * 1000, // 5 minutes
    });
  };

  // Get books by category
  const getBooksByCategory = (categoryId) => {
    return useQuery({
      queryKey: ['books', 'category', categoryId],
      queryFn: () => booksService.searchBooks({ category: categoryId }),
      enabled: !!categoryId,
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
    });
  };

  // Rate a book (mutation)
  const rateBook = () => {
    return useRateBookMutation();
  };

  return {
    getBooks,
    getBook,
    getBookRatings,
    searchBooks,
    getBooksByCategory,
    rateBook,
  };
}

// Named export for the query function that Home.vue expects
export function useBooksQuery() {
  return useQuery({
    queryKey: ['books', 'featured'],
    queryFn: () => booksService.fetchBooks({ page: 1, limit: 50 }), // Increased limit for better category distribution
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}

// New composable for category-based home page display
export function useCategorizedBooks() {
  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiService.fetchCategories(),
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
  });

  const booksQuery = useQuery({
    queryKey: ['books', 'categorized'],
    queryFn: () => booksService.fetchBooks({ page: 1, limit: 100 }), // Higher limit to ensure good distribution
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const categoriesWithBooks = computed(() => {
    if (!categoriesQuery.data?.value || !booksQuery.data?.value?.books) {
      return [];
    }

    const categories = categoriesQuery.data.value;
    const books = booksQuery.data.value.books;

    // Group books by categories and take 3 from each
    return categories
      .map((category) => {
        const categoryBooks = books
          .filter((book) => book.categories && book.categories.includes(category.cid))
          .slice(0, 3);

        return {
          ...category,
          books: categoryBooks,
        };
      })
      .filter((category) => category.books.length > 0);
  });

  const isLoading = computed(() => categoriesQuery.isLoading.value || booksQuery.isLoading.value);

  const isError = computed(() => categoriesQuery.isError.value || booksQuery.isError.value);

  const error = computed(() => categoriesQuery.error?.value || booksQuery.error?.value);

  const refetchAll = () => {
    categoriesQuery.refetch();
    booksQuery.refetch();
  };

  return {
    categoriesWithBooks,
    isLoading,
    isError,
    error,
    refetchAll,
    categories: categoriesQuery.data,
    books: booksQuery.data,
  };
}

// Additional utility composables for specific use cases
export function useFeaturedBooks() {
  return useQuery({
    queryKey: ['books', 'featured'],
    queryFn: () => booksService.fetchBooks({ page: 1, limit: 8 }), // Just 8 for featured
    staleTime: 10 * 60 * 1000, // 10 minutes for featured books
    gcTime: 15 * 60 * 1000, // 15 minutes
  });
}

export function useBookSearch() {
  const queryClient = useQueryClient();

  return {
    searchBooks: (searchParams) => {
      return useQuery({
        queryKey: ['books', 'search', searchParams],
        queryFn: () => booksService.searchBooks(searchParams),
        enabled: false, // Manual trigger
        staleTime: 2 * 60 * 1000,
        gcTime: 5 * 60 * 1000,
      });
    },

    // Clear search cache
    clearSearchCache: () => {
      queryClient.removeQueries({ queryKey: ['books', 'search'] });
    },
  };
}

// Utility composable for category management
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => apiService.fetchCategories(),
    staleTime: 10 * 60 * 1000, // Categories don't change often
    gcTime: 20 * 60 * 1000, // 20 minutes
  });
}
