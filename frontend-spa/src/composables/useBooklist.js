// src/composables/useBooklist.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { computed, ref } from 'vue';
import { useAuth } from '@/composables/useAuth';
import apiService from '@/services/api.service';

export function useBooklist() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  // Query keys for better cache management
  const queryKeys = {
    booklists: ['booklists'],
    userBooklists: (uid) => ['booklists', 'user', uid],
    booklistDetail: (blid) => ['booklists', 'detail', blid],
    booklistBooks: (blid) => ['booklists', blid, 'books'],
  };

  // Get all booklists for current user
  function useBooklistsQuery(page = 1, limit = 10) {
    return useQuery({
      queryKey: [...queryKeys.booklists, page, limit],
      queryFn: () => apiService.fetchUserLists(page, limit),
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (updated from deprecated cacheTime)
      enabled: computed(() => !!currentUser.value),
    });
  }

  // Get specific booklist by ID with its books
  function useBooklistDetailQuery(booklistId) {
    return useQuery({
      queryKey: computed(() => queryKeys.booklistDetail(booklistId.value)),
      queryFn: () => apiService.getBooklistById(booklistId.value),
      enabled: computed(() => !!booklistId.value),
      staleTime: 3 * 60 * 1000, // 3 minutes
      gcTime: 10 * 60 * 1000,
    });
  }

  // Create booklist mutation
  function useCreateBooklistMutation() {
    return useMutation({
      mutationFn: (booklistData) => {
        return apiService.createBooklist(booklistData);
      },
      onSuccess: () => {
        // Invalidate and refetch booklists
        queryClient.invalidateQueries({ queryKey: queryKeys.booklists });
        queryClient.invalidateQueries({
          queryKey: queryKeys.userBooklists(currentUser.value?.uid),
        });
      },
      onError: (error) => {
        console.error('Error creating booklist:', error);
      },
    });
  }

  // Rename booklist mutation
  function useRenameBooklistMutation() {
    return useMutation({
      mutationFn: ({ id, name }) => {
        return apiService.renameBooklist(id, name);
      },
      onSuccess: (data, variables) => {
        // Invalidate related queries
        queryClient.invalidateQueries({ queryKey: queryKeys.booklists });
        queryClient.invalidateQueries({
          queryKey: queryKeys.booklistDetail(variables.id),
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.userBooklists(currentUser.value?.uid),
        });
      },
      onError: (error) => {
        console.error('Error renaming booklist:', error);
      },
    });
  }

  // Delete booklist mutation
  function useDeleteBooklistMutation() {
    return useMutation({
      mutationFn: (booklistId) => {
        return apiService.deleteBooklist(booklistId);
      },
      onSuccess: (data, booklistId) => {
        // Remove from cache and invalidate queries
        queryClient.removeQueries({
          queryKey: queryKeys.booklistDetail(booklistId),
        });
        queryClient.invalidateQueries({ queryKey: queryKeys.booklists });
        queryClient.invalidateQueries({
          queryKey: queryKeys.userBooklists(currentUser.value?.uid),
        });
      },
      onError: (error) => {
        console.error('Error deleting booklist:', error);
      },
    });
  }

  // Add book to booklist mutation
  function useAddBookToListMutation() {
    return useMutation({
      mutationFn: ({ listId, bookId }) => {
        // Ensure proper type conversion
        const numericListId = parseInt(listId, 10);
        const numericBookId = parseInt(bookId, 10);

        if (isNaN(numericListId) || isNaN(numericBookId)) {
          throw new Error(`Invalid list ID (${listId}) or book ID (${bookId})`);
        }

        return apiService.addBookToList(numericListId, numericBookId);
      },
      onSuccess: (data, variables) => {
        // Invalidate booklist queries to reflect the change
        queryClient.invalidateQueries({ queryKey: queryKeys.booklists });
        queryClient.invalidateQueries({
          queryKey: queryKeys.booklistDetail(variables.listId),
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.booklistBooks(variables.listId),
        });
      },
      onError: (error) => {
        console.error('Error adding book to list:', error);
      },
    });
  }

  // Remove book from booklist mutation
  function useRemoveBookFromListMutation() {
    return useMutation({
      mutationFn: ({ listId, bookId }) => {
        // Ensure proper type conversion
        const numericListId = parseInt(listId, 10);
        const numericBookId = parseInt(bookId, 10);

        if (isNaN(numericListId) || isNaN(numericBookId)) {
          throw new Error(`Invalid list ID (${listId}) or book ID (${bookId})`);
        }

        return apiService.removeBookFromList(numericListId, numericBookId);
      },
      onSuccess: (data, variables) => {
        // Invalidate booklist queries to reflect the change
        queryClient.invalidateQueries({ queryKey: queryKeys.booklists });
        queryClient.invalidateQueries({
          queryKey: queryKeys.booklistDetail(variables.listId),
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.booklistBooks(variables.listId),
        });
      },
      onError: (error) => {
        console.error('Error removing book from list:', error);
      },
    });
  }

  // Utility functions for cache management
  function invalidateBooklistCache() {
    queryClient.invalidateQueries({ queryKey: queryKeys.booklists });
    if (currentUser.value?.uid) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.userBooklists(currentUser.value.uid),
      });
    }
  }

  function prefetchBooklistDetail(booklistId) {
    queryClient.prefetchQuery({
      queryKey: queryKeys.booklistDetail(booklistId),
      queryFn: () => apiService.getBooklistById(booklistId),
      staleTime: 3 * 60 * 1000,
    });
  }

  // Clear booklist cache (useful for logout)
  function clearBooklistCache() {
    queryClient.removeQueries({ queryKey: queryKeys.booklists });
    if (currentUser.value?.uid) {
      queryClient.removeQueries({
        queryKey: queryKeys.userBooklists(currentUser.value.uid),
      });
    }
  }

  return {
    // Query functions
    useBooklistsQuery,
    useBooklistDetailQuery,

    // Mutation functions
    useCreateBooklistMutation,
    useRenameBooklistMutation,
    useDeleteBooklistMutation,
    useAddBookToListMutation,
    useRemoveBookFromListMutation,

    // Utility functions
    invalidateBooklistCache,
    prefetchBooklistDetail,
    clearBooklistCache,

    // Query keys (for advanced usage)
    queryKeys,
  };
}

// Individual query hooks for convenience (similar to your existing pattern)
export function useBooklistsQuery(page = 1, limit = 10) {
  const { useBooklistsQuery: getBooklists } = useBooklist();
  return getBooklists(page, limit);
}

export function useBooklistDetailQuery(booklistId) {
  const { useBooklistDetailQuery: getBooklistDetail } = useBooklist();
  return getBooklistDetail(booklistId);
}

export function useCreateBooklistMutation() {
  const { useCreateBooklistMutation: createBooklist } = useBooklist();
  return createBooklist();
}

export function useRenameBooklistMutation() {
  const { useRenameBooklistMutation: renameBooklist } = useBooklist();
  return renameBooklist();
}

export function useDeleteBooklistMutation() {
  const { useDeleteBooklistMutation: deleteBooklist } = useBooklist();
  return deleteBooklist();
}

export function useAddBookToListMutation() {
  const { useAddBookToListMutation: addBookToList } = useBooklist();
  return addBookToList();
}

export function useRemoveBookFromListMutation() {
  const { useRemoveBookFromListMutation: removeBookFromList } = useBooklist();
  return removeBookFromList();
}
