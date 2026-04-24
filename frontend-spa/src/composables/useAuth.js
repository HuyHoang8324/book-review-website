// src/composables/useAuth.js
import { ref, computed } from 'vue';
import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { useRouter } from 'vue-router';

// Import your API service
import { authService } from '@/services/api.service.js';

/**
 * Decode a JWT payload (base64) into a JavaScript object.
 * Handles URL-safe base64.
 */
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// Shared reactive token state (persists across composable calls)
const token = ref(sessionStorage.getItem('token') || '');

/**
 * useAuth composable: manages authentication state and actions.
 */
export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Login mutation: calls backend /login using API service
  const login = useMutation({
    mutationFn: async ({ username, password }) => {
      try {
        // Use the API service instead of hardcoded fetch
        const result = await authService.login({ username, password });
        return result; // { token: '...' }
      } catch (error) {
        throw error;
      }
    },
    onSuccess: (data) => {
      token.value = data.token;
      sessionStorage.setItem('token', data.token);
      router.push('/profile');
    },
    onError: (error) => {
      console.error('Login error:', error);
    },
  });

  // Register mutation: calls backend /register using API service
  const register = useMutation({
    mutationFn: async (formData) => {
      try {
        // Use the API service instead of hardcoded fetch
        const result = await authService.register(formData);
        return result;
      } catch (error) {
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log('Registration successful:', data);
    },
    onError: (error) => {
      console.error('Registration error:', error);
    },
  });

  // Logout: clear token and cached queries, then navigate to login
  const logout = () => {
    token.value = '';
    sessionStorage.removeItem('token');
    queryClient.clear(); // clear Vue Query cache (protected data)
    router.push('/login');
  };

  // Computed state: whether user is authenticated
  const isAuthenticated = computed(() => {
    if (!token.value) return false;

    // Check if token is expired
    try {
      const payload = parseJwt(token.value);
      if (!payload) return false;

      const currentTime = Date.now() / 1000;
      if (payload.exp < currentTime) {
        // Token expired, auto logout
        logout();
        return false;
      }

      return true;
    } catch (error) {
      return false;
    }
  });

  // Computed user info (decoded JWT payload) and admin check
  const user = computed(() => {
    if (!token.value) return null;
    return parseJwt(token.value); // { uid, username, role, iat }
  });

  const isAdmin = computed(() => user.value?.role === 'admin');

  return {
    login, // useAuth().login.mutateAsync({ username, password })
    register, // useAuth().register.mutateAsync(formData)
    logout, // call to log out
    isAuthenticated, // boolean ref
    isAdmin, // boolean ref (true if user.role==='admin')
    user, // decoded JWT payload (or null)
    token, // reactive JWT token (string)
  };
}
