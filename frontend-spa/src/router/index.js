import { createWebHistory, createRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/Home.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/Login.vue'),
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/Register.vue'),
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('@/views/UserProfile.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/books',
    name: 'books',
    component: () => import('@/views/BookList.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/books/:id',
    name: 'book.detail',
    component: () => import('@/views/BookInfo.vue'),
    props: (route) => ({ bookId: route.params.id }),
    meta: { requiresAuth: true },
  },
  {
    path: '/booklists',
    name: 'booklists',
    component: () => import('@/views/BooklistManager.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/reports',
    name: 'reports',
    component: () => import('@/views/Reports.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/books',
    name: 'admin.books',
    component: () => import('@/views/BookManager.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/admin/reports',
    name: 'admin.reports',
    component: () => import('@/views/ReportManager.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/admin/users',
    name: 'admin.users',
    component: () => import('@/views/UserManager.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'notfound',
    component: () => import('@/views/NotFound.vue'),
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach((to, from, next) => {
  const { isAuthenticated, user } = useAuth();
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
  const requiresAdmin = to.matched.some((record) => record.meta.requiresAdmin);

  if (requiresAuth && !isAuthenticated.value) {
    next('/login');
  } else if (requiresAdmin && (!user.value || user.value.role !== 'admin')) {
    // User is not admin, redirect to home or show access denied
    next('/');
  } else {
    next();
  }
});

export default router;
