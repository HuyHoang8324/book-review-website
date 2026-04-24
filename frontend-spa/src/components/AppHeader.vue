<template>
  <nav class="navbar navbar-expand-lg navbar-dark bg-primary">
    <div class="container">
      <router-link class="navbar-brand" to="/">
        <i class="fas fa-book-open me-2"></i>
        BookReview
      </router-link>

      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav"
        aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
        <span class="navbar-toggler-icon"></span>
      </button>

      <div class="collapse navbar-collapse" id="navbarNav">
        <ul class="navbar-nav me-auto">
          <li class="nav-item" v-if="isAuthenticated">
            <router-link class="nav-link" to="/" exact-active-class="active">
              <i class="fas fa-home me-1"></i>
              Home
            </router-link>
          </li>
          <li class="nav-item" v-if="isAuthenticated">
            <router-link class="nav-link" to="/books" active-class="active">
              <i class="fas fa-book me-1"></i>
              Books
            </router-link>
          </li>
          <!-- main navigation -->
          <li class="nav-item" v-if="isAuthenticated">
            <router-link class="nav-link" to="/reports" active-class="active">
              <i class="fas fa-flag me-1"></i>
              Report
            </router-link>
          </li>
          <li class="nav-item" v-if="isAdmin">
            <router-link class="nav-link" to="/admin/users" active-class="active">
              <i class="fas fa-users me-1"></i>
              Users Manager
            </router-link>
          </li>
          <li class="nav-item" v-if="isAdmin">
            <router-link class="nav-link" to="/admin/books" active-class="active">
              <i class="fas fa-book-medical me-1"></i>
              Books Manager
            </router-link>
          </li>
          <li class="nav-item" v-if="isAdmin">
            <router-link class="nav-link" to="/admin/reports" active-class="active">
              <i class="fas fa-bullhorn me-1"></i>
              Reports Manager
            </router-link>
          </li>
        </ul>

        <ul class="navbar-nav">
          <!-- Show Login/Register when NOT authenticated -->
          <li class="nav-item" v-if="!isAuthenticated">
            <router-link class="nav-link" to="/login" active-class="active">
              <i class="fas fa-sign-in-alt me-1"></i>
              Login
            </router-link>
          </li>
          <li class="nav-item" v-if="!isAuthenticated">
            <router-link class="nav-link" to="/register" active-class="active">
              <i class="fas fa-user-plus me-1"></i>
              Register
            </router-link>
          </li>

          <!-- Show User dropdown when authenticated -->
          <li class="nav-item dropdown" v-if="isAuthenticated">
            <a class="nav-link dropdown-toggle" href="#" id="userDropdown" role="button" data-bs-toggle="dropdown"
              aria-expanded="false">
              <i class="fas fa-user me-1"></i>
              {{ user?.username || 'User' }}
            </a>
            <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="userDropdown">
              <li>
                <router-link class="dropdown-item" to="/profile" active-class="active">
                  <i class="fas fa-user me-2"></i>
                  My Profile
                </router-link>
              </li>
              <li>
                <hr class="dropdown-divider">
              </li>
              <li>
                <router-link class="dropdown-item" to="/booklists" active-class="active">
                  <i class="fas fa-list me-2"></i>
                  My Booklists
                  <span v-if="booklistCount > 0" class="badge bg-secondary ms-1">
                    {{ booklistCount }}
                  </span>
                </router-link>
              </li>
              <li>
                <hr class="dropdown-divider">
              </li>
              <li>
                <button class="dropdown-item" @click="handleLogout" :disabled="isLoggingOut">
                  <i class="fas fa-sign-out-alt me-2"></i>
                  <span v-if="isLoggingOut">Logging out...</span>
                  <span v-else>Log out</span>
                </button>
              </li>
            </ul>
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>

<script>
import { ref, computed } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useBooklistsQuery } from '@/composables/useBooklist';

export default {
  name: 'AppHeader',
  setup() {
    // Use the proper auth composable
    const { isAuthenticated, isAdmin, user, logout } = useAuth();

    // Use booklist query to get count
    const { data: booklists } = useBooklistsQuery();

    // Local state
    const isLoggingOut = ref(false);

    // Computed booklist count
    const booklistCount = computed(() => {
      if (!booklists.value) return 0;
      return Array.isArray(booklists.value) ? booklists.value.length : 0;
    });

    // Handle logout with loading state and error handling
    const handleLogout = async () => {
      if (isLoggingOut.value) return;

      try {
        isLoggingOut.value = true;
        await logout();
        // logout() from useAuth already handles navigation to /login
      } catch (error) {
        console.error('Logout failed:', error);
        // You might want to show a toast or alert here
        alert('Logout failed. Please try again.');
      } finally {
        isLoggingOut.value = false;
      }
    };

    return {
      // Auth state
      isAuthenticated,
      isAdmin,
      user,

      // Booklists
      booklistCount,

      // Actions
      handleLogout,
      isLoggingOut,
    };
  },
};
</script>

<style scoped>
.navbar-brand {
  font-weight: bold;
  font-size: 1.5rem;
}

.nav-link {
  transition: all 0.3s ease;
  position: relative;
}

.nav-link:hover {
  color: #fff !important;
  transform: translateY(-1px);
}

.nav-link.active {
  color: #fff !important;
  font-weight: 500;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 5px;
}

.badge {
  font-size: 0.75rem;
}

.dropdown-menu {
  border: none;
  box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15);
  border-radius: 10px;
  padding: 0.5rem 0;
}

.dropdown-item {
  transition: all 0.3s ease;
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  padding: 0.5rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dropdown-item:hover {
  background-color: rgba(115, 162, 233, 0.8);
  transform: translateX(5px);
  color: white;
}

.dropdown-item:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.dropdown-item:disabled:hover {
  background-color: transparent;
  transform: none;
}

/* Style router-link dropdown items */
.dropdown-item.router-link-active {
  background-color: rgba(115, 162, 233, 0.9);
  color: white;
  font-weight: 500;
}

.dropdown-item.router-link-active:hover {
  background-color: rgba(115, 162, 233, 1);
}

/* Badge styling in dropdown */
.dropdown-item .badge {
  margin-left: auto;
}

/* Responsive adjustments */
@media (max-width: 991.98px) {
  .navbar-nav .nav-link {
    padding: 0.5rem 0;
  }

  .dropdown-menu {
    border: 1px solid rgba(0, 0, 0, 0.125);
    box-shadow: none;
  }
}

/* Badge animation for booklist count */
.badge {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.1);
  }

  100% {
    transform: scale(1);
  }
}

/* Improve dropdown divider */
.dropdown-divider {
  margin: 0.25rem 0;
  opacity: 0.2;
}
</style>
