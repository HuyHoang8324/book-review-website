import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { computed } from 'vue';
import { useAuth } from '@/composables/useAuth';
import apiService from '@/services/api.service';

/**
 * User management composable - handles user profiles, mutations, and cache management
 * Provides reactive queries and mutations for user-related operations
 */
export function useUser() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  /**
   * Centralized query key factory for consistent cache management
   * Used internally and exposed for advanced cache operations
   */
  const queryKeys = {
    profile: (uid) => ['user', 'profile', uid],
    booklists: (uid) => ['user', 'booklists', uid],
    ratings: (uid) => ['user', 'ratings', uid],
  };

  /**
   * Reactive query for fetching user profile data
   * @param {Ref<string>} uidRef - Reactive reference to user ID
   * @returns {UseQueryResult} Query object with data, loading, error states
   */
  function useUserProfile(uidRef) {
    return useQuery({
      queryKey: computed(() => queryKeys.profile(uidRef.value)),
      queryFn: () => apiService.user.getUserProfile(uidRef.value),
      enabled: computed(() => !!uidRef.value), // Only runs when UID exists
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    });
  }

  /**
   * Convenience wrapper for getting the current authenticated user's profile
   * Automatically uses the current user's UID from auth context
   */
  function useCurrentUserProfile() {
    const uid = computed(() => currentUser.value?.uid);
    return useUserProfile(uid);
  }

  /**
   * Mutation for updating user profile data
   * Automatically updates cache on success to avoid refetch
   * @returns {UseMutationResult} Mutation object with mutate, loading, error states
   */
  function useUpdateUserProfile() {
    return useMutation({
      mutationFn: ({ uid, profileData }) => apiService.user.updateUserProfile(uid, profileData),
      onSuccess: (data, variables) => {
        // Optimistically update cache with new data
        queryClient.setQueryData(queryKeys.profile(variables.uid), data.user);
        // Invalidate to ensure fresh data on next access
        queryClient.invalidateQueries({ queryKey: queryKeys.profile(variables.uid) });
      },
      onError: (error) => {
        console.error('Failed to update profile:', error);
      },
    });
  }

  /**
   * Mutation for changing user password
   * No cache updates needed since password isn't cached
   */
  function useChangePassword() {
    return useMutation({
      mutationFn: ({ uid, passwordData }) => apiService.user.changePassword(uid, passwordData),
      onSuccess: () => {
        console.log('Password changed successfully');
      },
      onError: (error) => {
        console.error('Failed to change password:', error);
      },
    });
  }

  /**
   * Mutation for deleting user avatar
   * Invalidates profile cache to reflect avatar removal
   */
  function useDeleteAvatar() {
    return useMutation({
      mutationFn: (uid) => apiService.user.deleteAvatar(uid),
      onSuccess: (data, uid) => {
        // Refresh profile data to show avatar removal
        queryClient.invalidateQueries({ queryKey: queryKeys.profile(uid) });
      },
      onError: (error) => {
        console.error('Failed to delete avatar:', error);
      },
    });
  }

  /**
   * Manually invalidate all cached data for a specific user
   * Useful for forced refresh or when external changes occur
   */
  function invalidateUserData(uid) {
    queryClient.invalidateQueries({ queryKey: ['user', uid] });
  }

  /**
   * Convenience function to invalidate current user's cached data
   * Commonly used during logout or when current user data changes externally
   */
  function invalidateCurrentUserData() {
    if (currentUser.value?.uid) {
      invalidateUserData(currentUser.value.uid);
    }
  }

  /**
   * Preload user profile data before it's needed
   * Useful for performance optimization in navigation or hover states
   */
  function prefetchUserProfile(uid) {
    queryClient.prefetchQuery({
      queryKey: queryKeys.profile(uid),
      queryFn: () => apiService.user.getUserProfile(uid),
      staleTime: 5 * 60 * 1000,
    });
  }

  /**
   * Preload user booklists with pagination support
   * Optimizes performance when navigating to user's booklist page
   */
  function prefetchUserBooklists(uid, page = 1, limit = 10) {
    queryClient.prefetchQuery({
      queryKey: [...queryKeys.booklists(uid), page, limit],
      queryFn: () => apiService.user.getUserBooklists(uid, page, limit),
      staleTime: 5 * 60 * 1000,
    });
  }

  return {
    // Reactive query hooks
    useUserProfile,
    useCurrentUserProfile,

    // Mutation hooks
    useUpdateUserProfile,
    useChangePassword,
    useDeleteAvatar,

    // Cache management utilities
    invalidateUserData,
    invalidateCurrentUserData,
    prefetchUserProfile,
    prefetchUserBooklists,

    // Query key factory (for advanced cache operations)
    queryKeys,
  };
}
