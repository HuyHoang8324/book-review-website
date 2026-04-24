<template>
  <div class="container my-5">
    <div class="row justify-content-center">
      <div class="col-md-8">
        <div class="card shadow">
          <div class="card-header bg-primary text-white">
            <h4 class="mb-0">
              <i class="fas fa-user me-2"></i>
              User Profile
            </h4>
          </div>
          <div class="card-body">
            <!-- Loading State -->
            <div v-if="profileQuery.isLoading.value" class="text-center py-4">
              <div class="spinner-border" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
            </div>

            <!-- Error State -->
            <div v-else-if="profileQuery.isError.value" class="alert alert-danger" role="alert">
              <i class="fas fa-exclamation-triangle me-2"></i>
              {{ profileQuery.error.value?.message || 'Failed to load profile information' }}
            </div>

            <!-- Profile Form -->
            <form v-else-if="profileQuery.data.value" @submit.prevent="handleSubmit">
              <!-- Avatar Section -->
              <div class="mb-4 text-center">
                <div class="avatar-container mb-3">
                  <!-- Show preview if available, otherwise show current avatar -->
                  <img :key="avatarKey" :src="avatarPreview || avatarUrl" :alt="profile.username + ' avatar'"
                    class="avatar-image" @error="handleAvatarError" />
                  <div v-if="isEditing" class="avatar-overlay">
                    <label for="avatar-upload" class="avatar-upload-btn">
                      <i class="fas fa-camera"></i>
                    </label>
                    <input id="avatar-upload" type="file" accept="image/*" @change="handleAvatarUpload"
                      class="d-none" />
                  </div>
                </div>
                <div v-if="isEditing" class="avatar-controls">
                  <small class="text-muted">Click the camera icon to change your avatar (max 10MB)</small>

                  <!-- Show preview info when new file selected -->
                  <div v-if="avatarFile" class="mt-2">
                    <small class="text-success d-block">
                      <i class="fas fa-check me-1"></i>
                      New avatar selected: {{ avatarFile.name }}
                    </small>
                    <button type="button" class="btn btn-sm btn-danger mt-1" @click="clearAvatarPreview">
                      <i class="fas fa-times me-1"></i>Cancel New Avatar
                    </button>
                  </div>

                  <!-- Remove existing avatar button -->
                  <div v-if="profile.avatar && !avatarFile" class="mt-2">
                    <button type="button" class="btn btn-sm btn-outline-danger" @click="removeAvatar"
                      :disabled="deleteAvatarMutation.isPending.value">
                      <span v-if="deleteAvatarMutation.isPending.value"
                        class="spinner-border spinner-border-sm me-1"></span>
                      <i v-else class="fas fa-trash me-1"></i>
                      Remove Avatar
                    </button>
                  </div>
                </div>
              </div>

              <!-- Username (Read-only) -->
              <div class="mb-3">
                <label for="username" class="form-label">Username</label>
                <input id="username" v-model="profile.username" type="text" class="form-control" readonly disabled />
                <div class="form-text">Username cannot be changed</div>
              </div>

              <!-- Address -->
              <div class="mb-3">
                <label for="address" class="form-label">Address</label>
                <textarea id="address" v-model="profile.address" class="form-control" rows="3"
                  :class="{ 'is-invalid': errors.address }" placeholder="Enter your address" :disabled="!isEditing" />
                <div v-if="errors.address" class="invalid-feedback">
                  {{ errors.address }}
                </div>
              </div>

              <!-- Phone -->
              <div class="mb-3">
                <label for="phone" class="form-label">Phone *</label>
                <input id="phone" v-model="profile.phone" type="tel" class="form-control"
                  :class="{ 'is-invalid': errors.phone }" placeholder="Enter your phone number" :disabled="!isEditing"
                  required />
                <div v-if="errors.phone" class="invalid-feedback">
                  {{ errors.phone }}
                </div>
              </div>

              <!-- Bio -->
              <div class="mb-3">
                <label for="bio" class="form-label">Bio</label>
                <textarea id="bio" v-model="profile.bio" class="form-control" rows="4"
                  :class="{ 'is-invalid': errors.bio }" placeholder="Tell us about yourself" :disabled="!isEditing" />
                <div v-if="errors.bio" class="invalid-feedback">
                  {{ errors.bio }}
                </div>
                <div v-if="isEditing" class="form-text">
                  {{ (profile.bio || '').length }}/500 characters
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="d-flex justify-content-between">
                <div>
                  <button v-if="!isEditing" type="button" class="btn btn-outline-primary" @click="startEditing">
                    <i class="fas fa-edit me-2"></i>
                    Edit Profile
                  </button>
                  <div v-else class="btn-group">
                    <button type="submit" class="btn btn-success" :disabled="updateProfileMutation.isPending.value">
                      <span v-if="updateProfileMutation.isPending.value"
                        class="spinner-border spinner-border-sm me-2"></span>
                      <i v-else class="fas fa-save me-2"></i>
                      Save Changes
                    </button>
                    <button type="button" class="btn btn-secondary" @click="cancelEditing"
                      :disabled="updateProfileMutation.isPending.value">
                      <i class="fas fa-times me-2"></i>
                      Cancel
                    </button>
                  </div>
                </div>
                <button type="button" class="btn btn-outline-danger" @click="showChangePasswordModal = true">
                  <i class="fas fa-key me-2"></i>
                  Change Password
                </button>
              </div>

              <!-- Success Message -->
              <div v-if="successMessage" class="alert alert-success mt-3" role="alert">
                <i class="fas fa-check-circle me-2"></i>
                {{ successMessage }}
              </div>

              <!-- Update Error Message -->
              <div v-if="updateProfileMutation.isError.value" class="alert alert-danger mt-3" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i>
                {{ updateProfileMutation.error.value?.message || 'Failed to update profile' }}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Change Password Modal -->
    <div v-if="showChangePasswordModal" class="modal fade show"
      style="display: block; background-color: rgba(0,0,0,0.5);" @click.self="showChangePasswordModal = false">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Change Password</h5>
            <button type="button" class="btn-close" @click="showChangePasswordModal = false"></button>
          </div>
          <form @submit.prevent="changePassword">
            <div class="modal-body">
              <div class="mb-3">
                <label for="currentPassword" class="form-label">Current Password</label>
                <input id="currentPassword" v-model="passwordForm.currentPassword" type="password" class="form-control"
                  :class="{ 'is-invalid': passwordErrors.currentPassword }" required />
                <div v-if="passwordErrors.currentPassword" class="invalid-feedback">
                  {{ passwordErrors.currentPassword }}
                </div>
              </div>
              <div class="mb-3">
                <label for="newPassword" class="form-label">New Password</label>
                <input id="newPassword" v-model="passwordForm.newPassword" type="password" class="form-control"
                  :class="{ 'is-invalid': passwordErrors.newPassword }" required />
                <div v-if="passwordErrors.newPassword" class="invalid-feedback">
                  {{ passwordErrors.newPassword }}
                </div>
                <div class="form-text">Password must be at least 6 characters long</div>
              </div>
              <div class="mb-3">
                <label for="confirmPassword" class="form-label">Confirm New Password</label>
                <input id="confirmPassword" v-model="passwordForm.confirmPassword" type="password" class="form-control"
                  :class="{ 'is-invalid': passwordErrors.confirmPassword }" required />
                <div v-if="passwordErrors.confirmPassword" class="invalid-feedback">
                  {{ passwordErrors.confirmPassword }}
                </div>
              </div>

              <!-- Password Change Error -->
              <div v-if="changePasswordMutation.isError.value" class="alert alert-danger" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i>
                {{ changePasswordMutation.error.value?.message || 'Failed to change password' }}
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="showChangePasswordModal = false"
                :disabled="changePasswordMutation.isPending.value">
                Cancel
              </button>
              <button type="submit" class="btn btn-danger" :disabled="changePasswordMutation.isPending.value">
                <span v-if="changePasswordMutation.isPending.value"
                  class="spinner-border spinner-border-sm me-2"></span>
                <i v-else class="fas fa-key me-2"></i>
                Change Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, onUnmounted, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useUser } from '@/composables/useUser';
import { useAuth } from '@/composables/useAuth';

export default {
  name: 'UserProfile',
  setup() {
    const router = useRouter();
    const { user: currentUser } = useAuth();
    const {
      useCurrentUserProfile,
      useUpdateUserProfile,
      useChangePassword,
      useDeleteAvatar
    } = useUser();

    // Get current user profile using Vue Query
    const profileQuery = useCurrentUserProfile();

    // Mutations
    const updateProfileMutation = useUpdateUserProfile();
    const changePasswordMutation = useChangePassword();
    const deleteAvatarMutation = useDeleteAvatar();

    // Profile data (reactive copy for editing)
    const profile = reactive({
      uid: null,
      username: '',
      address: '',
      phone: '',
      bio: '',
      avatar: null,
      avatarUrl: null,
      role: '',
    });

    const originalProfile = ref({});
    const isEditing = ref(false);
    const successMessage = ref('');
    const errors = reactive({});
    const avatarError = ref(false);
    const avatarFile = ref(null);
    const avatarPreview = ref('');
    const avatarKey = ref(0);

    // Password change modal
    const showChangePasswordModal = ref(false);
    const passwordForm = reactive({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    const passwordErrors = reactive({});

    // Watch for profile data changes and update local state
    watch(() => profileQuery.data.value, (newData) => {
      if (newData) {
        Object.assign(profile, {
          uid: newData.uid,
          username: newData.username,
          address: newData.address || '',
          phone: newData.phone || '',
          bio: newData.bio || '',
          avatar: newData.avatar,
          avatarUrl: newData.avatarUrl,
          role: newData.role,
        });
        originalProfile.value = { ...profile };
        avatarError.value = false;
        avatarKey.value += 1;
      }
    }, { immediate: true });

    // Default avatar URL with cache busting
    const getDefaultAvatarUrl = () => {
      return `${window.location.origin}/uploads/avatars/default-avatar.png?v=${Date.now()}`;
    };

    // Computed avatar URL with proper fallback
    const avatarUrl = computed(() => {
      if (avatarError.value || !profile.avatarUrl) {
        return getDefaultAvatarUrl();
      }
      return profile.avatarUrl;
    });

    // Handle avatar loading error - fallback to default
    const handleAvatarError = () => {
      console.log('Avatar failed to load, using default');
      if (!avatarError.value) {
        avatarError.value = true;
        const defaultUrl = getDefaultAvatarUrl();
        if (profile.avatarUrl !== defaultUrl) {
          profile.avatarUrl = null;
          avatarKey.value += 1;
        }
      }
    };

    // Clean up preview URL
    const cleanupPreview = () => {
      if (avatarPreview.value) {
        URL.revokeObjectURL(avatarPreview.value);
        avatarPreview.value = '';
      }
    };

    // Handle avatar upload
    const handleAvatarUpload = (event) => {
      const file = event.target.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file');
        event.target.value = '';
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        alert('Image file size must be less than 10MB');
        event.target.value = '';
        return;
      }

      cleanupPreview();
      avatarFile.value = file;
      avatarPreview.value = URL.createObjectURL(file);
      avatarError.value = false;
    };

    // Clear avatar preview
    const clearAvatarPreview = () => {
      cleanupPreview();
      avatarFile.value = null;
      const fileInput = document.getElementById('avatar-upload');
      if (fileInput) fileInput.value = '';
    };

    // Remove avatar
    const removeAvatar = async () => {
      if (!profile.uid) return;

      try {
        await deleteAvatarMutation.mutateAsync(profile.uid);

        // Clear local avatar data
        profile.avatar = null;
        profile.avatarUrl = null;
        avatarFile.value = null;
        avatarError.value = false;
        cleanupPreview();

        const fileInput = document.getElementById('avatar-upload');
        if (fileInput) fileInput.value = '';

        avatarKey.value += 1;
        successMessage.value = 'Avatar removed successfully!';
        setTimeout(() => successMessage.value = '', 3000);
      } catch (error) {
        console.error('Error removing avatar:', error);
      }
    };

    // Start editing
    const startEditing = () => {
      isEditing.value = true;
      originalProfile.value = { ...profile };
      avatarFile.value = null;
      cleanupPreview();
      successMessage.value = '';
    };

    // Cancel editing
    const cancelEditing = () => {
      isEditing.value = false;
      Object.assign(profile, originalProfile.value);
      Object.keys(errors).forEach(key => delete errors[key]);
      avatarError.value = false;
      avatarFile.value = null;
      cleanupPreview();
      const fileInput = document.getElementById('avatar-upload');
      if (fileInput) fileInput.value = '';
      successMessage.value = '';
    };

    // Validate form
    const validateForm = () => {
      Object.keys(errors).forEach(key => delete errors[key]);
      let isValid = true;

      if (!profile.phone || profile.phone.trim() === '') {
        errors.phone = 'Phone number is required';
        isValid = false;
      } else if (!/^\+?[\d\s\-()]+$/.test(profile.phone)) {
        errors.phone = 'Please enter a valid phone number';
        isValid = false;
      }

      if (profile.bio && profile.bio.length > 500) {
        errors.bio = 'Bio cannot exceed 500 characters';
        isValid = false;
      }

      return isValid;
    };

    // Handle form submission
    const handleSubmit = async () => {
      if (!validateForm()) return;

      try {
        let profileData;

        if (avatarFile.value) {
          // Use FormData for avatar upload
          const formData = new FormData();
          formData.append('address', profile.address || '');
          formData.append('phone', profile.phone || '');
          formData.append('bio', profile.bio || '');
          formData.append('avatar', avatarFile.value);
          profileData = formData;
        } else {
          // Use JSON for text-only updates
          profileData = {
            address: profile.address || '',
            phone: profile.phone || '',
            bio: profile.bio || '',
          };
        }

        const response = await updateProfileMutation.mutateAsync({
          uid: profile.uid,
          profileData
        });

        // Update local state with response
        if (response.user) {
          Object.assign(profile, {
            address: response.user.address || '',
            phone: response.user.phone || '',
            bio: response.user.bio || '',
            avatar: response.user.avatar,
            avatarUrl: response.user.avatarUrl,
          });
        }

        isEditing.value = false;
        originalProfile.value = { ...profile };
        avatarFile.value = null;
        cleanupPreview();
        const fileInput = document.getElementById('avatar-upload');
        if (fileInput) fileInput.value = '';

        avatarKey.value += 1;
        successMessage.value = response.message || 'Profile updated successfully!';
        setTimeout(() => successMessage.value = '', 5000);

      } catch (error) {
        console.error('Error updating profile:', error);
      }
    };

    // Validate password form
    const validatePasswordForm = () => {
      Object.keys(passwordErrors).forEach(key => delete passwordErrors[key]);
      let isValid = true;

      if (!passwordForm.currentPassword) {
        passwordErrors.currentPassword = 'Current password is required';
        isValid = false;
      }

      if (!passwordForm.newPassword) {
        passwordErrors.newPassword = 'New password is required';
        isValid = false;
      } else if (passwordForm.newPassword.length < 6) {
        passwordErrors.newPassword = 'New password must be at least 6 characters';
        isValid = false;
      }

      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        passwordErrors.confirmPassword = 'Passwords do not match';
        isValid = false;
      }

      if (passwordForm.currentPassword === passwordForm.newPassword) {
        passwordErrors.newPassword = 'New password must be different from current password';
        isValid = false;
      }

      return isValid;
    };

    // Change password
    const changePassword = async () => {
      if (!validatePasswordForm()) return;

      try {
        const passwordData = {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        };

        const response = await changePasswordMutation.mutateAsync({
          uid: profile.uid,
          passwordData
        });

        // Reset form and close modal
        passwordForm.currentPassword = '';
        passwordForm.newPassword = '';
        passwordForm.confirmPassword = '';
        showChangePasswordModal.value = false;
        Object.keys(passwordErrors).forEach(key => delete passwordErrors[key]);

        successMessage.value = response.message || 'Password changed successfully!';
        setTimeout(() => successMessage.value = '', 5000);

      } catch (error) {
        console.error('Error changing password:', error);
      }
    };

    // Redirect if not authenticated
    watch(() => currentUser.value, (user) => {
      if (!user) {
        router.push('/login');
      }
    }, { immediate: true });

    // Cleanup on unmount
    onUnmounted(() => {
      cleanupPreview();
    });

    return {
      // Vue Query
      profileQuery,
      updateProfileMutation,
      changePasswordMutation,
      deleteAvatarMutation,

      // Local state
      profile,
      isEditing,
      errors,
      successMessage,
      showChangePasswordModal,
      passwordForm,
      passwordErrors,
      avatarUrl,
      avatarFile,
      avatarPreview,
      avatarKey,

      // Methods
      handleAvatarError,
      handleAvatarUpload,
      clearAvatarPreview,
      removeAvatar,
      startEditing,
      cancelEditing,
      handleSubmit,
      changePassword,
    };
  },
};
</script>

<style scoped>
.modal.show {
  background-color: rgba(0, 0, 0, 0.5);
}

.card {
  border: none;
  border-radius: 10px;
}

.card-header {
  border-radius: 10px 10px 0 0;
}

.form-control:disabled {
  background-color: #f8f9fa;
  opacity: 0.6;
}

.btn-group .btn {
  border-radius: 0;
}

.btn-group .btn:first-child {
  border-radius: 0.375rem 0 0 0.375rem;
}

.btn-group .btn:last-child {
  border-radius: 0 0.375rem 0.375rem 0;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

/* Avatar Styles */
.avatar-container {
  position: relative;
  display: inline-block;
}

.avatar-image {
  width: 150px;
  height: 150px;
  object-fit: cover;
  border: 4px solid #e9ecef;
  border-radius: 50%;
  transition: all 0.3s ease;
  background-color: #f8f9fa;
}

.avatar-image:hover {
  border-color: #0d6efd;
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
  cursor: pointer;
}

.avatar-container:hover .avatar-overlay {
  opacity: 1;
}

.avatar-upload-btn {
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  margin: 0;
}

.avatar-upload-btn:hover {
  color: #0d6efd;
}

.avatar-controls {
  max-width: 300px;
  margin: 0 auto;
}

.text-success {
  color: #198754 !important;
}

/* Responsive adjustments */
@media (max-width: 576px) {
  .avatar-image {
    width: 120px;
    height: 120px;
  }

  .avatar-upload-btn {
    font-size: 1.2rem;
  }
}
</style>
