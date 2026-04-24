<template>
  <div class="container mt-5">
    <div class="row justify-content-center">
      <div class="col-md-8 col-lg-6">
        <div class="card shadow">
          <div class="card-body p-4">
            <div class="text-center mb-4">
              <i class="fas fa-user-plus text-primary" style="font-size: 3rem;"></i>
              <h2 class="mt-3">Register</h2>
              <p class="text-muted">Create your account</p>
            </div>

            <form @submit.prevent="handleRegister">
              <div class="row">
                <div class="mb-3">
                  <label for="username" class="form-label">Username *</label>
                  <input type="text" class="form-control" id="username" v-model="form.username"
                    :class="{ 'is-invalid': errors.username }" :disabled="registerMutation.isPending.value" required>
                  <div class="invalid-feedback">
                    {{ errors.username }}
                  </div>
                </div>
              </div>

              <div class="row">
                <div class="mb-3">
                  <label for="password" class="form-label">Password *</label>
                  <input type="password" class="form-control" id="password" v-model="form.password"
                    :class="{ 'is-invalid': errors.password }" :disabled="registerMutation.isPending.value" required>
                  <div class="invalid-feedback">
                    {{ errors.password }}
                  </div>
                </div>
              </div>

              <div class="row">
                <div class="mb-3">
                  <label for="confirmPassword" class="form-label">Confirm Password *</label>
                  <input type="password" class="form-control" id="confirmPassword" v-model="form.confirmPassword"
                    :class="{ 'is-invalid': errors.confirmPassword }" :disabled="registerMutation.isPending.value"
                    required>
                  <div class="invalid-feedback">
                    {{ errors.confirmPassword }}
                  </div>
                </div>
              </div>

              <div class="row">
                <div class="mb-3">
                  <label for="phone" class="form-label">Phone</label>
                  <input type="tel" class="form-control" id="phone" v-model="form.phone"
                    :class="{ 'is-invalid': errors.phone }" :disabled="registerMutation.isPending.value"
                    placeholder="Enter your phone number">
                  <div class="invalid-feedback">
                    {{ errors.phone }}
                  </div>
                </div>
              </div>

              <div class="mb-3">
                <label for="address" class="form-label">Address</label>
                <input type="text" class="form-control" id="address" v-model="form.address"
                  :class="{ 'is-invalid': errors.address }" :disabled="registerMutation.isPending.value"
                  placeholder="Enter your address">
                <div class="invalid-feedback">
                  {{ errors.address }}
                </div>
              </div>

              <div class="mb-3">
                <label for="bio" class="form-label">Bio</label>
                <textarea class="form-control" id="bio" v-model="form.bio" :class="{ 'is-invalid': errors.bio }"
                  :disabled="registerMutation.isPending.value" rows="3"
                  placeholder="Tell us about yourself..."></textarea>
                <div class="invalid-feedback">
                  {{ errors.bio }}
                </div>
              </div>

              <div class="mb-3">
                <label for="avatar" class="form-label">Avatar</label>
                <input type="file" class="form-control" id="avatar" @change="handleAvatarUpload"
                  :disabled="registerMutation.isPending.value"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp">
                <small class="text-muted">Max 5MB. Supported: JPEG, PNG, GIF, WebP</small>
              </div>

              <div v-if="avatarPreview" class="mb-3">
                <img :src="avatarPreview" alt="Avatar preview"
                  style="max-width: 200px; max-height: 200px; border-radius: 8px;">
                <br><br>
                <button type="button" class="btn btn-sm btn-danger" @click="removeAvatar"
                  :disabled="registerMutation.isPending.value">
                  <i class="fas fa-trash me-1"></i>Remove
                </button>
                <br>
              </div>

              <!-- Alert for registration errors -->
              <div v-if="registerMutation.error?.value" class="alert alert-danger" role="alert">
                <i class="fas fa-exclamation-circle me-2"></i>
                {{ registerMutation.error.value.message }}
              </div>

              <!-- Success message -->
              <div v-if="registerMutation.isSuccess.value" class="alert alert-success" role="alert">
                <i class="fas fa-check-circle me-2"></i>
                Registration successful! Redirecting to login...
              </div>

              <div class="d-grid gap-2">
                <button type="submit" class="btn btn-primary btn-lg" :disabled="registerMutation.isPending.value">
                  <span v-if="registerMutation.isPending.value" class="spinner-border spinner-border-sm me-2"></span>
                  <i v-else class="fas fa-user-plus me-2"></i>
                  {{ registerMutation.isPending.value ? 'Creating Account...' : 'Create Account' }}
                </button>
              </div>
            </form>

            <div class="text-center mt-4">
              <p class="text-muted">
                Already have an account?
                <router-link to="/login" class="text-decoration-none">
                  Sign in here
                </router-link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { reactive, ref, onUnmounted, watch } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useRouter } from 'vue-router';

export default {
  name: 'Register',
  setup() {
    const { register: registerMutation } = useAuth();
    const router = useRouter();

    const form = reactive({
      username: '',
      password: '',
      confirmPassword: '',
      phone: '',
      address: '',
      bio: ''
    });

    const errors = ref({});
    const avatarFile = ref(null);
    const avatarPreview = ref('');

    const validateForm = () => {
      errors.value = {};
      let isValid = true;

      // Username validation
      if (!form.username || form.username.trim().length < 3) {
        errors.value.username = 'Username must be at least 3 characters long';
        isValid = false;
      }

      // Password validation
      if (!form.password || form.password.length < 6) {
        errors.value.password = 'Password must be at least 6 characters long';
        isValid = false;
      }

      // Confirm password validation
      if (form.password !== form.confirmPassword) {
        errors.value.confirmPassword = 'Passwords do not match';
        isValid = false;
      }

      // Phone validation
      if (form.phone && !/^\+?[\d\s\-()]+$/.test(form.phone)) {
        errors.value.phone = 'Please enter a valid phone number';
        isValid = false;
      }

      // Bio length validation
      if (form.bio && form.bio.length > 500) {
        errors.value.bio = 'Bio cannot exceed 500 characters';
        isValid = false;
      }

      return isValid;
    };

    const handleAvatarUpload = (event) => {
      const file = event.target.files[0];
      if (file) {
        // Validate file size (5MB limit)
        if (file.size > 5 * 1024 * 1024) {
          errors.value.avatar = 'File size must be less than 5MB';
          return;
        }

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
          errors.value.avatar = 'Please select a valid image file (JPEG, PNG, GIF, WebP)';
          return;
        }

        // Clean up previous preview
        if (avatarPreview.value) {
          URL.revokeObjectURL(avatarPreview.value);
        }

        avatarFile.value = file;
        avatarPreview.value = URL.createObjectURL(file);

        // Clear any previous avatar errors
        if (errors.value.avatar) {
          delete errors.value.avatar;
        }
      } else {
        avatarFile.value = null;
        avatarPreview.value = '';
      }
    };

    const removeAvatar = () => {
      if (avatarPreview.value) {
        URL.revokeObjectURL(avatarPreview.value);
      }
      avatarFile.value = null;
      avatarPreview.value = '';
      const fileInput = document.getElementById('avatar');
      if (fileInput) {
        fileInput.value = '';
      }
      if (errors.value.avatar) {
        delete errors.value.avatar;
      }
    };

    const handleRegister = async () => {
      if (!validateForm()) {
        return;
      }

      try {
        // Create FormData for avatar upload support
        const formData = new FormData();

        // Add text fields
        formData.append('username', form.username.trim());
        formData.append('password', form.password);

        // Add optional fields only if they have values
        if (form.phone && form.phone.trim()) {
          formData.append('phone', form.phone.trim());
        }
        if (form.address && form.address.trim()) {
          formData.append('address', form.address.trim());
        }
        if (form.bio && form.bio.trim()) {
          formData.append('bio', form.bio.trim());
        }

        // Add avatar file if selected
        if (avatarFile.value) {
          formData.append('avatar', avatarFile.value);
        }

        console.log('Submitting registration data...'); // Debug log

        // Use mutateAsync for better error handling
        await registerMutation.mutateAsync(formData);

        console.log('Registration successful!'); // Debug log

        // Show success message briefly then redirect
        setTimeout(() => {
          router.push('/login');
        }, 2000);

      } catch (error) {
        console.error('Registration failed:', error);
        // Error is handled by the mutation's error state
      }
    };

    // Watch for successful registration to auto-redirect
    watch(() => registerMutation.isSuccess.value, (isSuccess) => {
      if (isSuccess) {
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    });

    onUnmounted(() => {
      if (avatarPreview.value) {
        URL.revokeObjectURL(avatarPreview.value);
      }
    });

    return {
      form,
      errors,
      registerMutation,
      avatarPreview,
      handleRegister,
      handleAvatarUpload,
      removeAvatar
    };
  }
};
</script>

<style scoped>
.card {
  border: none;
  border-radius: 15px;
}

.card-body {
  padding: 2rem;
}

.form-control {
  border-radius: 8px;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  transition: all 0.3s ease;
}

.form-control:focus {
  border-color: #007bff;
  box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
}

.form-control:disabled {
  background-color: #f8f9fa;
  opacity: 0.6;
}

.btn-primary {
  background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
  border: none;
  border-radius: 8px;
  padding: 12px 24px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #0056b3 0%, #004085 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 123, 255, 0.3);
}

.btn-primary:disabled {
  background: #6c757d;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.btn-danger {
  border-radius: 6px;
}

.text-primary {
  color: #007bff !important;
}

.alert {
  border-radius: 8px;
  border: none;
}

.alert-danger {
  background-color: #f8d7da;
  color: #721c24;
}

.alert-success {
  background-color: #d4edda;
  color: #155724;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

.shadow {
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1) !important;
}

.text-muted {
  font-size: 0.875rem;
}

@media (max-width: 768px) {
  .card-body {
    padding: 1.5rem;
  }

  .col-md-6 {
    margin-bottom: 1rem;
  }
}
</style>
