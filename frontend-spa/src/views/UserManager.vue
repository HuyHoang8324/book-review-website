<template>
  <div class="container-fluid py-4">
    <!-- Header -->
    <div class="row mb-4">
      <div class="col-12">
        <div class="d-flex justify-content-between align-items-center">
          <div>
            <h1 class="h3 mb-0 text-gray-800">User Management</h1>
            <p class="text-muted">Manage system users and view account details</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="row mb-4">
      <div class="col-md-3 col-sm-6 mb-3">
        <div class="card border-0 shadow-sm">
          <div class="card-body text-center">
            <div class="text-primary mb-2">
              <i class="fas fa-users fa-2x"></i>
            </div>
            <h3 class="h4 mb-0">{{ usersData?.totalRecords || 0 }}</h3>
            <p class="text-muted mb-0">{{ searchQuery ? 'Users Found' : 'Total Users' }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Filters and Search -->
    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body">
        <div class="row g-3">
          <div class="col-md-8">
            <label class="form-label">Search Users</label>
            <div class="input-group">
              <span class="input-group-text">
                <i class="fas fa-search"></i>
              </span>
              <input type="text" class="form-control" placeholder="Search by username..." v-model="searchQuery"
                @input="handleSearch" />
              <button v-if="searchQuery" class="btn btn-outline-secondary" type="button" @click="clearSearch">
                <i class="fas fa-times"></i>
              </button>
            </div>
          </div>
          <div class="col-md-4">
            <label class="form-label">&nbsp;</label>
            <div class="d-flex gap-2">
              <button class="btn btn-outline-primary flex-fill" @click="refreshUsers" :disabled="isLoadingUsers">
                <i class="fas fa-sync-alt" :class="{ 'fa-spin': isLoadingUsers }"></i>
                Refresh
              </button>
            </div>
          </div>
        </div>
        <div v-if="searchQuery" class="mt-3">
          <small class="text-muted">
            <i class="fas fa-filter me-1"></i>
            Searching for: "<strong>{{ searchQuery }}</strong>"
            <button class="btn btn-link btn-sm p-0 ms-2" @click="clearSearch">
              Clear search
            </button>
          </small>
        </div>
      </div>
    </div>

    <div class="row">
      <!-- Users List -->
      <div class="col-lg-8 mb-4">
        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white border-bottom">
            <div class="d-flex justify-content-between align-items-center">
              <h5 class="mb-0">Users List</h5>
              <small class="text-muted">Click on a user to view details</small>
            </div>
          </div>
          <div class="card-body p-0">
            <div v-if="isLoadingUsers" class="text-center py-4">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
            </div>
            <div v-else-if="usersError" class="alert alert-danger m-3">
              <i class="fas fa-exclamation-triangle me-2"></i>
              Error loading users: {{ usersError?.message || 'Unknown error' }}
            </div>
            <div v-else class="table-responsive">
              <table class="table table-hover mb-0">
                <thead class="table-light">
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th width="120">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="user in usersData?.users || []" :key="user.uid" @click="selectUser(user)" class="user-row"
                    :class="{ 'selected-user': selectedUser?.uid === user.uid }">
                    <td>
                      <div class="d-flex align-items-center">
                        <div class="avatar-sm me-3">
                          <img :src="user.avatarUrl || 'https://via.placeholder.com/40'" class="rounded-circle"
                            width="40" height="40" :alt="user.username" />
                        </div>
                        <div>
                          <div class="fw-medium">{{ user.username }}</div>
                          <small class="text-muted">UID: {{ user.uid }}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span class="badge" :class="getRoleBadgeClass(user.role)">
                        {{ user.role }}
                      </span>
                    </td>
                    <td @click.stop>
                      <button class="btn btn-sm btn-outline-danger" @click="confirmDeleteUser(user)"
                        :disabled="isDeletingUser">
                        <i class="fas fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div class="mt-4" v-if="usersData && usersData.totalRecords > 0">
          <Pagination :total-pages="usersData?.lastPage || 1" :current-page="currentPage"
            :total-items="usersData?.totalRecords || 0" @update:current-page="handlePageChange" />
        </div>
      </div>

      <!-- Selected User Details Panel -->
      <div class="col-lg-4">
        <div class="card border-0 shadow-sm sticky-top" style="top: 20px;">
          <div class="card-header bg-white border-bottom">
            <h5 class="mb-0">
              <i class="fas fa-user me-2"></i>User Details
            </h5>
          </div>
          <div class="card-body">
            <div v-if="!selectedUser" class="text-center text-muted py-4">
              <i class="fas fa-user-circle fa-3x mb-3 text-muted"></i>
              <p class="mb-0">Select a user to view details</p>
            </div>
            <div v-else-if="isLoadingUserProfile" class="text-center py-4">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading user details...</span>
              </div>
            </div>
            <div v-else-if="userProfileError" class="alert alert-danger">
              <i class="fas fa-exclamation-triangle me-2"></i>
              Error loading user details: {{ userProfileError?.message || 'Unknown error' }}
            </div>
            <div v-else-if="userProfile">
              <!-- User Avatar -->
              <div class="text-center mb-4">
                <img :src="userProfile.avatarUrl || 'https://via.placeholder.com/100'" class="rounded-circle border"
                  width="100" height="100" :alt="userProfile.username" />
              </div>

              <!-- User Info -->
              <div class="mb-3">
                <h5 class="mb-1">{{ userProfile.username }}</h5>
                <span class="badge" :class="getRoleBadgeClass(userProfile.role)">
                  {{ userProfile.role }}
                </span>
              </div>

              <!-- Contact Info -->
              <div class="mb-3">
                <h6 class="text-muted mb-2">Contact Information</h6>
                <div v-if="userProfile.phone" class="mb-2">
                  <small class="text-muted">Phone:</small><br>
                  <span>{{ userProfile.phone }}</span>
                </div>
                <div v-else class="mb-2">
                  <small class="text-muted">Phone:</small><br>
                  <span class="text-muted">Not provided</span>
                </div>
                <div v-if="userProfile.address" class="mb-2">
                  <small class="text-muted">Address:</small><br>
                  <span>{{ userProfile.address }}</span>
                </div>
                <div v-else class="mb-2">
                  <small class="text-muted">Address:</small><br>
                  <span class="text-muted">Not provided</span>
                </div>
              </div>

              <!-- Bio -->
              <div class="mb-3">
                <h6 class="text-muted mb-2">Bio</h6>
                <div v-if="userProfile.bio" class="bio-content">
                  <p class="text-break mb-0">{{ userProfile.bio }}</p>
                </div>
                <div v-else>
                  <span class="text-muted">No bio provided</span>
                </div>
              </div>

              <!-- User ID -->
              <div class="mb-3">
                <h6 class="text-muted mb-2">User ID</h6>
                <code class="user-id">{{ userProfile.uid }}</code>
              </div>

              <!-- Actions -->
              <div class="d-grid gap-2">
                <button class="btn btn-outline-danger" @click="confirmDeleteUser(selectedUser)"
                  :disabled="isDeletingUser">
                  <i class="fas fa-trash me-2"></i>
                  {{ isDeletingUser ? 'Deleting...' : 'Delete User' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div class="modal fade" id="deleteConfirmModal" tabindex="-1" ref="deleteModal">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Confirm Delete</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div v-if="userToDelete">
              <p>Are you sure you want to delete the user <strong>{{ userToDelete.username }}</strong>?</p>
              <div class="alert alert-warning">
                <i class="fas fa-exclamation-triangle me-2"></i>
                This action cannot be undone and will permanently remove all user data.
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-danger" @click="deleteUser" :disabled="isDeletingUser">
              {{ isDeletingUser ? 'Deleting...' : 'Delete User' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { useAdminUsers } from '@/composables/useAdmin';
import { useUser } from '@/composables/useUser';
import { adminUsersService } from '@/services/api.service';
import Pagination from '@/components/Pagination.vue';

export default {
  name: 'UserManager',
  components: {
    Pagination,
  },
  setup() {
    // Reactive data
    const currentPage = ref(1);
    const itemsPerPage = 12;
    const searchQuery = ref('');
    const selectedUser = ref(null);
    const userToDelete = ref(null);

    // REMOVE: deleteModal ref (no longer needed)
    // const deleteModal = ref(null);

    // Debounced search
    const debouncedSearchQuery = ref('');
    let searchTimeout = null;

    // Admin users composable
    const { deleteUser: deleteUserMutation, isDeletingUser } = useAdminUsers();
    // REMOVE: deleteUserError if not used

    // Users query
    const usersQuery = useQuery({
      queryKey: computed(() => ['admin', 'users', currentPage.value, itemsPerPage, debouncedSearchQuery.value]),
      queryFn: () => adminUsersService.fetchUsers(currentPage.value, itemsPerPage, debouncedSearchQuery.value),
      staleTime: 5 * 60 * 1000,
      keepPreviousData: true,
    });

    const usersData = computed(() => usersQuery.data?.value || null);
    const isLoadingUsers = computed(() => usersQuery.isLoading?.value || false);
    const usersError = computed(() => usersQuery.error?.value || null);

    // Search methods (keep as is - these are fine)
    const handleSearch = () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
      searchTimeout = setTimeout(() => {
        debouncedSearchQuery.value = searchQuery.value;
        currentPage.value = 1;
      }, 500);
    };

    const clearSearch = () => {
      searchQuery.value = '';
      debouncedSearchQuery.value = '';
      currentPage.value = 1;
      selectedUser.value = null;
    };

    const refreshUsers = () => {
      usersQuery.refetch();
      selectedUser.value = null;
    };

    // Watch for changes
    watch([currentPage, debouncedSearchQuery], () => {
      selectedUser.value = null;
    });

    // User profile
    const { useUserProfile } = useUser();
    const selectedUserId = computed(() => selectedUser.value?.uid || null);
    const userProfileQuery = useUserProfile(selectedUserId);

    const userProfile = computed(() => userProfileQuery?.data?.value || null);
    const isLoadingUserProfile = computed(() => userProfileQuery?.isLoading?.value || false);
    const userProfileError = computed(() => userProfileQuery?.error?.value || null);

    // Utility methods
    const getRoleBadgeClass = (role) => {
      return role === 'admin' ? 'bg-primary' : 'bg-secondary';
    };

    const selectUser = (user) => {
      selectedUser.value = user;
    };

    const handlePageChange = (page) => {
      currentPage.value = page;
    };

    const confirmDeleteUser = (user) => {
      userToDelete.value = user;
      showCustomConfirmDialog(user);
    };

    // the custom dialog (
    const showCustomConfirmDialog = (user) => {
      const overlay = document.createElement('div');
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
      `;

      const dialog = document.createElement('div');
      dialog.style.cssText = `
        background: white;
        padding: 20px;
        border-radius: 8px;
        max-width: 400px;
        margin: 20px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      `;

      dialog.innerHTML = `
        <h5 style="margin-bottom: 16px;">Confirm Delete</h5>
        <p>Are you sure you want to delete the user <strong>${user.username}</strong>?</p>
        <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 12px; border-radius: 4px; margin: 16px 0; color: #856404;">
          ⚠️ This action cannot be undone and will permanently remove all user data.
        </div>
        <div style="text-align: right; margin-top: 20px;">
          <button id="cancelBtn" style="margin-right: 10px; padding: 8px 16px; border: 1px solid #ccc; background: white; border-radius: 4px; cursor: pointer;">Cancel</button>
          <button id="confirmBtn" style="padding: 8px 16px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">Delete User</button>
        </div>
      `;

      overlay.appendChild(dialog);
      document.body.appendChild(overlay);

      dialog.querySelector('#cancelBtn').onclick = () => {
        document.body.removeChild(overlay);
        userToDelete.value = null;
      };

      dialog.querySelector('#confirmBtn').onclick = () => {
        document.body.removeChild(overlay);
        deleteUser();
      };

      overlay.onclick = (e) => {
        if (e.target === overlay) {
          document.body.removeChild(overlay);
          userToDelete.value = null;
        }
      };
    };

    const deleteUser = async () => {
      if (!userToDelete.value) return;

      try {
        await deleteUserMutation(userToDelete.value.uid);

        // Clear selected user if it was the deleted one
        if (selectedUser.value?.uid === userToDelete.value.uid) {
          selectedUser.value = null;
        }

        userToDelete.value = null;
        usersQuery.refetch();

      } catch (error) {
        console.error('Failed to delete user:', error);

        showErrorNotification(`Failed to delete user: ${error.message || 'Unknown error occurred'}`);
      }
    };

    const showErrorNotification = (message) => {
      // toast-like notification
      const toast = document.createElement('div');
      toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #dc3545;
        color: white;
        padding: 16px 20px;
        border-radius: 4px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 10001;
        max-width: 350px;
      `;
      toast.textContent = message;

      document.body.appendChild(toast);

      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 5000);
    };

    return {
      currentPage,
      searchQuery,
      selectedUser,
      userToDelete,
      usersData,
      isLoadingUsers,
      usersError,
      userProfile,
      isLoadingUserProfile,
      userProfileError,
      isDeletingUser,
      getRoleBadgeClass,
      selectUser,
      handlePageChange,
      handleSearch,
      clearSearch,
      refreshUsers,
      confirmDeleteUser,
      deleteUser,
    };
  },
};
</script>

<style scoped>
.avatar-sm {
  width: 40px;
  height: 40px;
}

.card {
  border-radius: 0.5rem;
}

.table th {
  font-weight: 600;
  color: #495057;
  border-bottom: 2px solid #dee2e6;
}

.badge {
  font-size: 0.75rem;
  padding: 0.375rem 0.75rem;
}

.btn-sm {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.text-gray-800 {
  color: #5a5c69 !important;
}

.shadow-sm {
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075) !important;
}

.text-break {
  word-break: break-word;
}

.bio-content {
  max-height: 120px;
  overflow-y: auto;
  padding: 0.5rem;
  background-color: #f8f9fa;
  border-radius: 0.25rem;
  border: 1px solid #dee2e6;
}

.user-id {
  background-color: #f8f9fa;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
}

.sticky-top {
  position: sticky;
}

/* User row styling */
.user-row {
  cursor: pointer;
  transition: all 0.2s ease;
}

.user-row:hover {
  background-color: #f8f9fa;
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.selected-user {
  background-color: #e3f2fd !important;
  border-left: 4px solid #2196f3;
}

.selected-user:hover {
  background-color: #e3f2fd !important;
}

/* Responsive adjustments */
@media (max-width: 991.98px) {
  .sticky-top {
    position: relative;
    top: auto !important;
  }
}
</style>
