<template>
  <div class="signin-page">
    <!-- Left decorative panel -->
    <div class="signin-left" aria-hidden="true">
      <div class="signin-left__inner">
        <div class="signin-logo">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="10" fill="white" fill-opacity="0.15"/>
            <path d="M10 20 L20 10 L30 20 L20 30 Z" fill="white"/>
          </svg>
          <span>ConfigPanel</span>
        </div>
        <h1 class="signin-left__title">Manage your app configs<br/>with confidence.</h1>
        <p class="signin-left__sub">
          Real-time configuration management for your mobile apps.<br/>
          Country-specific overrides. AI-powered suggestions.
        </p>
        <div class="signin-left__features">
          <div v-for="f in features" :key="f" class="feature-chip">
            <span class="feature-chip__dot" />{{ f }}
          </div>
        </div>
      </div>
    </div>

    <!-- Right sign-in form -->
    <div class="signin-right">
      <div class="signin-card">
        <div class="signin-card__header">
          <h2>Welcome back</h2>
          <p class="text-muted">Sign in to your admin account</p>
        </div>

        <form class="signin-form" @submit.prevent="handleSignIn" novalidate>
          <!-- Email -->
          <div class="form-group">
            <label class="form-label" for="email">Email address</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              class="form-input"
              placeholder="you@company.com"
              autocomplete="email"
              required
            />
          </div>

          <!-- Password -->
          <div class="form-group">
            <label class="form-label" for="password">Password</label>
            <div class="password-wrapper">
              <input
                id="password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                class="form-input"
                placeholder="••••••••"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                class="password-toggle"
                @click="showPassword = !showPassword"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
              >
                {{ showPassword ? '🙈' : '👁️' }}
              </button>
            </div>
          </div>

          <!-- Error message -->
          <transition name="fade">
            <div v-if="errorMsg" class="signin-error">
              {{ errorMsg }}
            </div>
          </transition>

          <!-- Submit -->
          <button
            type="submit"
            class="btn btn-primary signin-submit"
            :disabled="loading || !form.email || !form.password"
          >
            <span v-if="loading" class="spinner" style="width:16px;height:16px;border-width:2px" />
            <span>{{ loading ? 'Signing in…' : 'Sign in' }}</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';

const router = useRouter();
const authStore = useAuthStore();

const form = reactive({ email: '', password: '' });
const loading = ref(false);
const errorMsg = ref('');
const showPassword = ref(false);

const features = [
  'Optimistic concurrency locking',
  'Country-specific overrides',
  'AI parameter suggestions',
  'Firebase-secured access',
];

const handleSignIn = async () => {
  errorMsg.value = '';
  loading.value = true;

  try {
    await authStore.signIn(form.email, form.password);
    router.push('/');
  } catch (err) {
    // Map Firebase error codes to friendly messages
    const code = err.code || '';
    if (code.includes('user-not-found') || code.includes('wrong-password') || code.includes('invalid-credential')) {
      errorMsg.value = 'Invalid email or password. Please try again.';
    } else if (code.includes('too-many-requests')) {
      errorMsg.value = 'Too many failed attempts. Please wait a moment and try again.';
    } else if (code.includes('network-request-failed')) {
      errorMsg.value = 'Network error. Check your internet connection.';
    } else {
      errorMsg.value = err.message || 'Sign-in failed. Please try again.';
    }
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
/* ── Page layout ─────────────────────────────────────────────── */
.signin-page {
  min-height: 100vh;
  display: flex;
}

/* ── Left panel ──────────────────────────────────────────────── */
.signin-left {
  flex: 1;
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #4338ca 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px;
}
.signin-left__inner { max-width: 420px; }

.signin-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #fff;
  font-size: 1.2rem;
  font-weight: 700;
  margin-bottom: 48px;
}

.signin-left__title {
  font-size: 2rem;
  font-weight: 800;
  color: #fff;
  line-height: 1.25;
  margin-bottom: 16px;
}
.signin-left__sub {
  color: rgba(255,255,255,0.7);
  font-size: 0.95rem;
  line-height: 1.6;
  margin-bottom: 36px;
}

.signin-left__features { display: flex; flex-direction: column; gap: 10px; }
.feature-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgba(255,255,255,0.85);
  font-size: 0.9rem;
}
.feature-chip__dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: #a5b4fc;
  flex-shrink: 0;
}

/* ── Right form panel ────────────────────────────────────────── */
.signin-right {
  width: 480px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 32px;
  background: var(--color-bg);
}

.signin-card {
  width: 100%;
  max-width: 380px;
}
.signin-card__header {
  margin-bottom: 32px;
}
.signin-card__header h2 { margin-bottom: 4px; }

.signin-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.password-wrapper { position: relative; }
.password-toggle {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  opacity: 0.7;
  padding: 2px;
}
.password-toggle:hover { opacity: 1; }

.signin-error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: var(--radius-sm);
  color: var(--color-danger);
  padding: 10px 14px;
  font-size: 13px;
}

.signin-submit {
  width: 100%;
  justify-content: center;
  padding: 12px;
  font-size: 15px;
}

/* ── Fade transition ─────────────────────────────────────────── */
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* ── Responsive ──────────────────────────────────────────────── */
@media (max-width: 768px) {
  .signin-left { display: none; }
  .signin-right { width: 100%; }
}
</style>
