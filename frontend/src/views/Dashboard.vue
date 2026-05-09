<template>
  <div class="layout">
    <!-- ─── Sidebar ───────────────────────────────────────────── -->
    <aside class="sidebar" :class="{ 'sidebar--open': sidebarOpen }">
      <div class="sidebar__logo">
        <svg width="28" height="28" viewBox="0 0 40 40" fill="none">
          <rect width="40" height="40" rx="10" fill="white" fill-opacity="0.15"/>
          <path d="M10 20 L20 10 L30 20 L20 30 Z" fill="white"/>
        </svg>
        <span>ConfigPanel</span>
      </div>

      <nav class="sidebar__nav">
        <a class="sidebar__link sidebar__link--active" href="#">
          <span class="sidebar__icon">⚙️</span> Parameters
        </a>
      </nav>

      <div class="sidebar__footer">
        <div class="user-chip">
          <div class="user-chip__avatar">{{ userInitial }}</div>
          <div class="user-chip__info">
            <div class="user-chip__email">{{ authStore.user?.email }}</div>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" @click="handleLogout" title="Sign out">⎋</button>
      </div>
    </aside>

    <!-- ─── Main area ─────────────────────────────────────────── -->
    <div class="main">
      <!-- Top bar -->
      <header class="topbar">
        <button class="btn btn-icon btn-ghost sidebar-toggle" @click="sidebarOpen = !sidebarOpen">
          ☰
        </button>

        <!-- App ID selector -->
        <div class="appid-selector">
          <label class="form-label" style="margin-bottom:0;white-space:nowrap">App ID</label>
          <input
            v-model="appIdInput"
            type="text"
            class="form-input"
            style="width:200px"
            placeholder="e.g. codeway"
            @keyup.enter="loadConfig"
          />
          <button class="btn btn-primary btn-sm" @click="loadConfig" :disabled="loadingConfig">
            <span v-if="loadingConfig" class="spinner" style="width:13px;height:13px;border-width:2px"/>
            Load
          </button>
        </div>

        <div class="topbar__actions">
          <button
            class="btn btn-ghost"
            @click="openAiSuggest"
            :disabled="!config || loadingConfig"
            title="AI Suggestions"
          >
            ✨ AI Suggest
          </button>
        </div>
      </header>

      <!-- Content -->
      <main class="content">
        <!-- Loading skeleton -->
        <div v-if="loadingConfig" class="loading-state">
          <div class="spinner" style="width:36px;height:36px;border-width:3px"/>
          <p class="text-muted">Loading configuration…</p>
        </div>

        <!-- No config loaded yet -->
        <div v-else-if="!config" class="empty-config card">
          <div class="empty-config__icon">⚙️</div>
          <h2>No configuration loaded</h2>
          <p class="text-muted">Enter an App ID above and click Load to get started.</p>
        </div>

        <!-- Config table -->
        <template v-else>
          <!-- Meta info bar -->
          <div class="meta-bar card" style="margin-bottom:20px">
            <div class="meta-bar__item">
              <span class="text-muted text-sm">App ID</span>
              <strong class="font-mono">{{ currentAppId }}</strong>
            </div>
            <div class="meta-bar__item">
              <span class="text-muted text-sm">Version</span>
              <strong>{{ config.version ?? 1 }}</strong>
            </div>
            <div class="meta-bar__item">
              <span class="text-muted text-sm">Parameters</span>
              <strong>{{ paramRows.length }}</strong>
            </div>
            <div class="meta-bar__item" v-if="config.updatedAt">
              <span class="text-muted text-sm">Last Updated</span>
              <strong>{{ formatDate(config.updatedAt) }}</strong>
            </div>
            <div class="ml-auto">
              <button class="btn btn-ghost btn-sm" @click="loadConfig" :disabled="loadingConfig">
                🔄 Refresh
              </button>
            </div>
          </div>

          <!-- Parameters table -->
          <div class="card" style="padding:0;overflow:hidden">
            <div class="table-toolbar">
              <h3 style="margin:0">Parameters</h3>
              <div style="display:flex;gap:10px">
                <input
                  v-model="search"
                  type="text"
                  class="form-input"
                  style="width:220px"
                  placeholder="🔍 Search parameters…"
                />
              </div>
            </div>

            <div class="table-wrapper" style="border:none;border-radius:0">
              <table class="table">
                <thead>
                  <tr>
                    <th>Parameter Name</th>
                    <th>Default Value</th>
                    <th>Type</th>
                    <th style="text-align:right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in filteredRows" :key="row.key">
                    <!-- Key -->
                    <td>
                      <span class="font-mono param-key">{{ row.key }}</span>
                    </td>

                    <!-- Value preview -->
                    <td>
                      <span
                        class="font-mono value-preview"
                        :title="String(row.value)"
                      >{{ truncate(String(row.value), 55) }}</span>
                    </td>

                    <!-- Type badge -->
                    <td>
                      <span class="badge" :class="typeBadgeClass(row.type)">{{ row.type }}</span>
                    </td>

                    <!-- Actions -->
                    <td style="text-align:right">
                      <div class="row-actions">
                        <button
                          class="btn btn-sm btn-ghost"
                          @click="openEdit(row)"
                          title="Edit parameter"
                        >✏️ Edit</button>
                        <button
                          class="btn btn-sm btn-ghost"
                          @click="openCountry(row)"
                          title="Country audiences"
                        >🌍 Audiences</button>
                      </div>
                    </td>
                  </tr>

                  <tr v-if="filteredRows.length === 0">
                    <td colspan="4" style="text-align:center;padding:32px;color:var(--color-text-muted)">
                      No parameters match your search.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
      </main>
    </div>

    <!-- ─── Edit Parameter Modal ──────────────────────────────── -->
    <EditParameterModal
      v-if="editingParam"
      :param="editingParam"
      :saving="savingParam"
      @close="editingParam = null"
      @save="handleSaveParam"
    />

    <!-- ─── Country Audience Modal ────────────────────────────── -->
    <CountryAudienceModal
      v-if="countryParam"
      :param="countryParam"
      :initial-overrides="countryOverridesFor(countryParam.key)"
      :saving="savingOverride"
      @close="countryParam = null"
      @save-override="handleSaveOverride"
      @remove-override="handleRemoveOverride"
    />

    <!-- ─── AI Suggest Modal ──────────────────────────────────── -->
    <AISuggestModal
      v-if="showAiModal"
      :loading="loadingAi"
      :error="aiError"
      :suggestions="aiSuggestions"
      :parameters="config?.parameters || {}"
      @close="showAiModal = false"
      @retry="openAiSuggest"
      @apply-override="handleAiApplyOverride"
    />

    <!-- ─── Toast ─────────────────────────────────────────────── -->
    <transition name="fade">
      <div
        v-if="toast.visible"
        class="toast"
        :class="`toast-${toast.type}`"
      >{{ toast.message }}</div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';
import { configApi } from '../services/api.service.js';
import EditParameterModal from '../components/EditParameterModal.vue';
import CountryAudienceModal from '../components/CountryAudienceModal.vue';
import AISuggestModal from '../components/AISuggestModal.vue';

const router = useRouter();
const authStore = useAuthStore();

// ── Sidebar ──────────────────────────────────────────────────────
const sidebarOpen = ref(false);

// ── App ID ───────────────────────────────────────────────────────
const appIdInput = ref(import.meta.env.VITE_DEFAULT_APP_ID || 'codeway');
const currentAppId = ref('');

// ── Config state ─────────────────────────────────────────────────
const config = ref(null);        // raw Firestore document
const loadingConfig = ref(false);

// Country overrides cache: { [appId]: { [country]: { [key]: value } } }
const countryOverridesCache = ref({});

// ── Search ───────────────────────────────────────────────────────
const search = ref('');

// ── Parameter rows ───────────────────────────────────────────────
const paramRows = computed(() => {
  if (!config.value?.parameters) return [];
  return Object.entries(config.value.parameters).map(([key, value]) => ({
    key,
    value,
    type: detectType(value),
  }));
});

const filteredRows = computed(() => {
  if (!search.value) return paramRows.value;
  const q = search.value.toLowerCase();
  return paramRows.value.filter(
    r => r.key.toLowerCase().includes(q) || String(r.value).toLowerCase().includes(q)
  );
});

// ── User info ────────────────────────────────────────────────────
const userInitial = computed(() => {
  const email = authStore.user?.email || '';
  return email.charAt(0).toUpperCase() || '?';
});

// ── Load config ──────────────────────────────────────────────────
const loadConfig = async () => {
  const appId = appIdInput.value.trim();
  if (!appId) return;

  loadingConfig.value = true;
  try {
    const { data } = await configApi.getConfig(appId);
    config.value = data;
    currentAppId.value = appId;
  } catch (err) {
    if (err.response?.status === 404) {
      showToast('No config found for this App ID. You can create one by saving.', 'warning');
      // Bootstrap an empty config so users can start adding params
      config.value = { parameters: {}, version: 0 };
      currentAppId.value = appId;
    } else {
      showToast('Failed to load config: ' + (err.response?.data?.error || err.message), 'error');
    }
  } finally {
    loadingConfig.value = false;
  }
};

onMounted(() => {
  if (appIdInput.value) loadConfig();
});

// ── Edit param modal ─────────────────────────────────────────────
const editingParam = ref(null);
const savingParam = ref(false);

const openEdit = (row) => {
  editingParam.value = { ...row };
};

const handleSaveParam = async ({ key, value }) => {
  savingParam.value = true;
  try {
    const updatedParams = {
      ...config.value.parameters,
      [key]: value,
    };

    const { data } = await configApi.updateConfig(
      currentAppId.value,
      updatedParams,
      config.value.version
    );

    // Update local state
    config.value.parameters = updatedParams;
    config.value.version = data.version;
    editingParam.value = null;
    showToast(`"${key}" updated successfully`, 'success');
  } catch (err) {
    if (err.response?.status === 409) {
      showToast(
        `Version conflict! Config was modified by another user (server version: ${err.response.data.serverVersion}). Refreshing…`,
        'error'
      );
      await loadConfig();
    } else {
      showToast('Save failed: ' + (err.response?.data?.error || err.message), 'error');
    }
  } finally {
    savingParam.value = false;
  }
};

// ── Country audience modal ────────────────────────────────────────
const countryParam = ref(null);
const savingOverride = ref(false);

const openCountry = (row) => {
  countryParam.value = { ...row };
};

const countryOverridesFor = (key) => {
  const cache = countryOverridesCache.value[currentAppId.value] || {};
  // Build list: [{ country, value }]
  return Object.entries(cache)
    .map(([country, params]) => params[key] !== undefined ? { country, value: params[key] } : null)
    .filter(Boolean);
};

const handleSaveOverride = async ({ country, key, value }) => {
  savingOverride.value = true;
  try {
    await configApi.updateCountryOverride(currentAppId.value, country, { [key]: value });

    // Update local cache
    if (!countryOverridesCache.value[currentAppId.value]) {
      countryOverridesCache.value[currentAppId.value] = {};
    }
    if (!countryOverridesCache.value[currentAppId.value][country]) {
      countryOverridesCache.value[currentAppId.value][country] = {};
    }
    countryOverridesCache.value[currentAppId.value][country][key] = value;

    showToast(`Override saved for ${country}`, 'success');
  } catch (err) {
    showToast('Failed to save override: ' + (err.response?.data?.error || err.message), 'error');
  } finally {
    savingOverride.value = false;
  }
};

const handleRemoveOverride = async ({ country, key }) => {
  try {
    // Remove the key from cache
    const cache = countryOverridesCache.value[currentAppId.value];
    if (cache?.[country]) {
      delete cache[country][key];
    }
    // Save with empty value to signal deletion (backend can handle)
    await configApi.updateCountryOverride(currentAppId.value, country, { [key]: null });
    showToast(`Override for ${country} removed`, 'success');
  } catch (err) {
    showToast('Failed to remove override', 'error');
  }
};

// ── AI Suggest modal ─────────────────────────────────────────────
const showAiModal = ref(false);
const loadingAi = ref(false);
const aiError = ref('');
const aiSuggestions = ref(null);

const openAiSuggest = async () => {
  showAiModal.value = true;
  loadingAi.value = true;
  aiError.value = '';
  aiSuggestions.value = null;

  try {
    const { data } = await configApi.getSuggestions(currentAppId.value);
    aiSuggestions.value = data;
  } catch (err) {
    aiError.value = err.response?.data?.error || err.message || 'Failed to load suggestions';
  } finally {
    loadingAi.value = false;
  }
};

const handleAiApplyOverride = async ({ country, key, value }) => {
  await handleSaveOverride({ country, key, value });
};

// ── Logout ────────────────────────────────────────────────────────
const handleLogout = async () => {
  await authStore.logout();
  router.push('/signin');
};

// ── Helpers ───────────────────────────────────────────────────────
const detectType = (val) => {
  if (typeof val === 'boolean') return 'boolean';
  if (typeof val === 'number') return 'number';
  if (typeof val === 'string') {
    const t = val.trim();
    if (t.startsWith('{') || t.startsWith('[')) return 'json';
  }
  return 'string';
};

const typeBadgeClass = (type) => ({
  string: 'badge-string',
  number: 'badge-number',
  boolean: 'badge-boolean',
  json: 'badge-json',
}[type] || 'badge-string');

const truncate = (str, len) =>
  str.length > len ? str.slice(0, len) + '…' : str;

const formatDate = (iso) => {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
};

// ── Toast ─────────────────────────────────────────────────────────
const toast = ref({ visible: false, message: '', type: 'success' });
let toastTimer = null;

const showToast = (message, type = 'success') => {
  if (toastTimer) clearTimeout(toastTimer);
  toast.value = { visible: true, message, type };
  toastTimer = setTimeout(() => (toast.value.visible = false), 4000);
};
</script>

<style scoped>
/* ── Layout ──────────────────────────────────────────────────── */
.layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

/* ── Sidebar ─────────────────────────────────────────────────── */
.sidebar {
  width: 230px;
  flex-shrink: 0;
  background: var(--color-sidebar);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar__logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px 20px;
  color: #fff;
  font-size: 1.1rem;
  font-weight: 700;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}

.sidebar__nav {
  flex: 1;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar__link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  color: rgba(255,255,255,0.7);
  font-size: 13.5px;
  text-decoration: none;
  transition: background var(--transition), color var(--transition);
}
.sidebar__link:hover,
.sidebar__link--active {
  background: rgba(255,255,255,0.1);
  color: #fff;
  text-decoration: none;
}
.sidebar__icon { font-size: 15px; }

.sidebar__footer {
  padding: 16px;
  border-top: 1px solid rgba(255,255,255,0.08);
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-chip { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
.user-chip__avatar {
  width: 30px; height: 30px;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.user-chip__email {
  font-size: 11px;
  color: rgba(255,255,255,0.6);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── Main ────────────────────────────────────────────────────── */
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

/* ── Topbar ──────────────────────────────────────────────────── */
.topbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 24px;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.sidebar-toggle { display: none; }

.appid-selector {
  display: flex;
  align-items: center;
  gap: 8px;
}

.topbar__actions { margin-left: auto; display: flex; gap: 10px; }

/* ── Content ─────────────────────────────────────────────────── */
.content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

/* ── Meta bar ────────────────────────────────────────────────── */
.meta-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  align-items: center;
  padding: 14px 20px;
}
.meta-bar__item { display: flex; flex-direction: column; gap: 2px; }

/* ── Table toolbar ───────────────────────────────────────────── */
.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

/* ── Table cells ─────────────────────────────────────────────── */
.param-key { color: var(--color-primary); }
.value-preview { color: var(--color-text-muted); }
.row-actions { display: flex; gap: 6px; justify-content: flex-end; }

/* ── Loading / empty ─────────────────────────────────────────── */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 80px 0;
}
.empty-config {
  text-align: center;
  padding: 60px 40px;
}
.empty-config__icon { font-size: 48px; margin-bottom: 16px; }

/* ── Fade transition ─────────────────────────────────────────── */
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* ── Responsive ──────────────────────────────────────────────── */
@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    left: -230px;
    top: 0; bottom: 0;
    z-index: 200;
    transition: left 0.25s ease;
  }
  .sidebar--open { left: 0; box-shadow: 4px 0 20px rgba(0,0,0,0.3); }
  .sidebar-toggle { display: flex; }
  .content { padding: 16px; }
  .topbar { padding: 10px 16px; gap: 10px; }
  .appid-selector .form-input { width: 140px; }
  .meta-bar { gap: 14px; }
}
</style>
