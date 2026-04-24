// useAdmin
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import {
  adminCategoriesService,
  adminBooksService,
  adminReportsService,
  adminUsersService,
} from '@/services/api.service';

// Categories Management - MODIFIED to support cascade deletion
export function useAdminCategories() {
  const queryClient = useQueryClient();

  // Fetch categories
  const {
    data: categories,
    isLoading: isLoadingCategories,
    error: categoriesError,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminCategoriesService.fetchCategories(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Add category
  const addCategoryMutation = useMutation({
    mutationFn: (categoryData) => adminCategoriesService.addCategory(categoryData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  // Delete category - MODIFIED to support cascade parameter
  const deleteCategoryMutation = useMutation({
    mutationFn: ({ cid, cascade = false }) => adminCategoriesService.deleteCategory(cid, cascade),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      // Also invalidate books cache since books may have been affected
      queryClient.invalidateQueries({ queryKey: ['admin', 'books'] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
    },
  });

  return {
    // Data
    categories,
    isLoadingCategories,
    categoriesError,

    // Methods
    refetchCategories,
    addCategory: addCategoryMutation.mutate,
    deleteCategory: deleteCategoryMutation.mutateAsync, // Changed to mutateAsync for better error handling

    // Mutation states
    isAddingCategory: addCategoryMutation.isPending,
    isDeletingCategory: deleteCategoryMutation.isPending,

    // Errors
    addCategoryError: addCategoryMutation.error,
    deleteCategoryError: deleteCategoryMutation.error,
  };
}

// Books Management
export function useAdminBooks() {
  const queryClient = useQueryClient();

  // Fetch books with pagination
  const fetchBooks = (page = 1, limit = 10) => {
    return useQuery({
      queryKey: ['admin', 'books', page, limit],
      queryFn: () => adminBooksService.fetchBooks(page, limit),
      staleTime: 5 * 60 * 1000,
      keepPreviousData: true,
    });
  };

  // Fetch single book
  const fetchBook = (bid) => {
    return useQuery({
      queryKey: ['admin', 'book', bid],
      queryFn: () => adminBooksService.fetchBook(bid),
      enabled: !!bid,
      staleTime: 5 * 60 * 1000,
    });
  };

  // Add book
  const addBookMutation = useMutation({
    mutationFn: (bookData) => adminBooksService.addBook(bookData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'books'] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
    },
  });

  // Update book
  const updateBookMutation = useMutation({
    mutationFn: ({ bid, bookData }) => adminBooksService.updateBook(bid, bookData),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'books'] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'book', variables.bid] });
    },
  });

  // Delete book
  const deleteBookMutation = useMutation({
    mutationFn: (bid) => adminBooksService.deleteBook(bid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'books'] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
    },
  });

  return {
    // Query functions
    fetchBooks,
    fetchBook,

    // Mutations
    addBook: addBookMutation.mutateAsync,
    updateBook: updateBookMutation.mutateAsync,
    deleteBook: deleteBookMutation.mutateAsync,

    // Mutation states
    isAddingBook: addBookMutation.isPending,
    isUpdatingBook: updateBookMutation.isPending,
    isDeletingBook: deleteBookMutation.isPending,

    // Errors
    addBookError: addBookMutation.error,
    updateBookError: updateBookMutation.error,
    deleteBookError: deleteBookMutation.error,
  };
}

// Reports Management
export function useAdminReports() {
  const queryClient = useQueryClient();

  // Fetch reports with pagination and filtering
  const fetchReports = (page = 1, limit = 10, rtype = null) => {
    return useQuery({
      queryKey: ['admin', 'reports', page, limit, rtype],
      queryFn: () => adminReportsService.fetchReports(page, limit, rtype),
      staleTime: 2 * 60 * 1000,
      keepPreviousData: true,
    });
  };

  // Fetch single report
  const fetchReport = (rid) => {
    return useQuery({
      queryKey: ['admin', 'report', rid],
      queryFn: () => adminReportsService.fetchReport(rid),
      enabled: !!rid,
      staleTime: 2 * 60 * 1000,
    });
  };

  // Delete report
  const deleteReportMutation = useMutation({
    mutationFn: (rid) => adminReportsService.deleteReport(rid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
    },
  });

  return {
    // Query functions
    fetchReports,
    fetchReport,

    // Mutations
    deleteReport: deleteReportMutation.mutate,

    // Mutation states
    isDeletingReport: deleteReportMutation.isPending,

    // Errors
    deleteReportError: deleteReportMutation.error,
  };
}

// Users Management
export function useAdminUsers() {
  const queryClient = useQueryClient();

  // Delete user
  const deleteUserMutation = useMutation({
    mutationFn: (uid) => adminUsersService.deleteUser(uid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });

  return {
    // Mutations
    deleteUser: deleteUserMutation.mutate,

    // Mutation states
    isDeletingUser: deleteUserMutation.isPending,

    // Errors
    deleteUserError: deleteUserMutation.error,
  };
}

// Composite hook for all admin operations
export function useAdmin() {
  const categories = useAdminCategories();
  const books = useAdminBooks();
  const reports = useAdminReports();
  const users = useAdminUsers();

  return {
    categories,
    books,
    reports,
    users,
  };
}

// Individual exports for specific use cases
export default {
  useAdminCategories,
  useAdminBooks,
  useAdminReports,
  useAdminUsers,
  useAdmin,
};
