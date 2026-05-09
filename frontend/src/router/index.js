import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';

const routes = [
  {
    path: '/signin',
    name: 'SignIn',
    component: () => import('../views/SignIn.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue'),
    meta: { requiresAuth: true },
  },
  // Catch-all – redirect to dashboard
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Navigation guard ──────────────────────────────────────────────────────────
router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  // Wait for Firebase to emit the first auth state event
  await authStore.initAuth();

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: 'SignIn' };
  }

  if (to.meta.requiresGuest && authStore.isAuthenticated) {
    return { name: 'Dashboard' };
  }
});

export default router;
