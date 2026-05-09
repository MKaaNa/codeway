import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth } from '../firebase.js';

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null);
  const loading = ref(true); // true until the first auth state event fires

  const isAuthenticated = computed(() => !!user.value);

  /**
   * Subscribe to Firebase auth state changes.
   * Returns a Promise that resolves once the initial state is known.
   * Safe to call multiple times — only the first call registers the listener.
   */
  let _initialized = false;
  const initAuth = () => {
    if (_initialized) return Promise.resolve(user.value);
    _initialized = true;

    return new Promise((resolve) => {
      onAuthStateChanged(auth, (firebaseUser) => {
        user.value = firebaseUser;
        loading.value = false;
        resolve(firebaseUser);
      });
    });
  };

  /** Sign in with email + password. */
  const signIn = async (email, password) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    user.value = credential.user;
    return credential.user;
  };

  /** Sign the current user out. */
  const logout = async () => {
    await signOut(auth);
    user.value = null;
  };

  /**
   * Returns the current user's Firebase ID token (refreshes automatically
   * if it's close to expiry). Returns null if not authenticated.
   */
  const getIdToken = async () => {
    if (!user.value) return null;
    return await user.value.getIdToken();
  };

  return {
    user,
    loading,
    isAuthenticated,
    initAuth,
    signIn,
    logout,
    getIdToken,
  };
});
