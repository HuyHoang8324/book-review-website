<template>
  <div class="container mt-5">
    <div class="row justify-content-center">
      <div class="col-md-6 col-lg-4">
        <div class="card shadow">
          <div class="card-body p-4">
            <div class="text-center mb-4">
              <i class="fas fa-book text-primary" style="font-size: 3rem;"></i>
              <h2 class="mt-3">Login</h2>
              <p class="text-muted">Log in to your account</p>
            </div>

            <form @submit.prevent="handleLogin">
              <div class="mb-3">
                <label for="username" class="form-label">Username</label>
                <input type="text" class="form-control" id="username" v-model="form.username"
                  :class="{ 'is-invalid': errors.username }" required>
                <div class="invalid-feedback">
                  {{ errors.username }}
                </div>
              </div>

              <div class="mb-3">
                <label for="password" class="form-label">Password</label>
                <input type="password" class="form-control" id="password" v-model="form.password"
                  :class="{ 'is-invalid': errors.password }" required>
                <div class="invalid-feedback">
                  {{ errors.password }}
                </div>
              </div>

              <div v-if="loginError" class="alert alert-danger" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i>
                {{ loginError }}
              </div>

              <button type="submit" class="btn btn-primary w-100" :disabled="isLoading">
                <span v-if="isLoading" class="spinner-border spinner-border-sm me-2" role="status"></span>
                <i v-else class="fas fa-sign-in-alt me-2"></i>
                {{ isLoading ? 'Signing in...' : 'Log In' }}
              </button>
            </form>

            <div class="text-center mt-3">
              <p class="text-muted">
                Don't have an account?
                <router-link to="/register" class="text-primary text-decoration-none">
                  Sign up here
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
import { ref, reactive } from 'vue';
import { useAuth } from '@/composables/useAuth';

export default {
  name: 'Login',
  setup() {
    const { login: loginMutation } = useAuth();

    const form = reactive({
      username: '',
      password: '',
    });

    const errors = reactive({});
    const isLoading = ref(false);
    const loginError = ref('');

    const validateForm = () => {
      Object.keys(errors).forEach(key => delete errors[key]);

      if (!form.username.trim()) {
        errors.username = 'Username is required';
      }

      if (!form.password.trim()) {
        errors.password = 'Password is required';
      }

      return Object.keys(errors).length === 0;
    };

    const handleLogin = async () => {
      if (!validateForm()) return;

      isLoading.value = true;
      loginError.value = '';

      try {
        await loginMutation.mutateAsync({
          username: form.username,
          password: form.password,
        });
      } catch (error) {
        console.error('Login failed:', error);
        loginError.value = error.message || 'Login failed. Please try again.';
      } finally {
        isLoading.value = false;
      }
    };

    return {
      form,
      errors,
      isLoading,
      loginError,
      handleLogin,
    };
  },
};
</script>

<style scoped>
.card {
  border: none;
  border-radius: 10px;
}

.form-control {
  border-radius: 8px;
  padding: 12px 16px;
}

.btn-primary {
  border-radius: 8px;
  padding: 12px;
  font-weight: 500;
}

.text-primary {
  color: #0d6efd !important;
}

.text-primary:hover {
  color: #0b5ed7 !important;
}
</style>
