<template>
  <div class="modal-overlay" @mousedown.self="$emit('close')">
    <div class="modal modal-lg" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <h2>✨ AI Suggestions</h2>
          <p class="text-muted text-sm" style="margin-top:4px">
            Country-specific parameter recommendations for the top 5 GDP countries
          </p>
        </div>
        <button class="btn btn-icon btn-ghost" @click="$emit('close')" aria-label="Close">✕</button>
      </div>

      <div class="modal-body">
        <!-- Loading state -->
        <div v-if="loading" class="ai-loading">
          <div class="spinner" style="width:32px;height:32px;border-width:3px" />
          <p>Generating suggestions with AI…</p>
          <p class="text-muted text-sm">This may take a few seconds</p>
        </div>

        <!-- Error state -->
        <div v-else-if="error" class="ai-error">
          <p>⚠️ {{ error }}</p>
          <button class="btn btn-primary" style="margin-top:12px" @click="$emit('retry')">
            Retry
          </button>
        </div>

        <!-- Results -->
        <template v-else-if="suggestions">
          <!-- Country tabs -->
          <div class="country-tabs">
            <button
              v-for="country in countries"
              :key="country"
              class="country-tab"
              :class="{ active: activeCountry === country }"
              @click="activeCountry = country"
            >
              {{ countryFlag(country) }} {{ country }}
            </button>
          </div>

          <!-- Active country panel -->
          <div v-if="activeCountrySuggestions" class="suggestion-panel">
            <!-- Reasoning -->
            <div class="reasoning-box" v-if="suggestions.reasoning?.[activeCountry]">
              <strong>💡 AI Reasoning:</strong>
              {{ suggestions.reasoning[activeCountry] }}
            </div>

            <!-- Parameters table -->
            <div class="table-wrapper" style="margin-top:16px">
              <table class="table">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Current Default</th>
                    <th>Suggested Value</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(suggestedVal, key) in activeCountrySuggestions"
                    :key="key"
                    :class="{ 'row-approved': approved[activeCountry]?.[key] }"
                  >
                    <td class="font-mono">{{ key }}</td>
                    <td class="text-muted font-mono truncate">{{ getDefaultValue(key) }}</td>
                    <td class="font-mono suggested-val truncate">{{ suggestedVal }}</td>
                    <td>
                      <button
                        v-if="!approved[activeCountry]?.[key]"
                        class="btn btn-sm btn-success"
                        :disabled="applyingKey === `${activeCountry}:${key}`"
                        @click="applyOne(activeCountry, key, suggestedVal)"
                      >
                        <span
                          v-if="applyingKey === `${activeCountry}:${key}`"
                          class="spinner"
                          style="width:12px;height:12px;border-width:2px"
                        />
                        Apply
                      </button>
                      <span v-else class="approved-badge">✓ Applied</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Bulk apply -->
            <div style="margin-top:14px;display:flex;justify-content:flex-end">
              <button
                class="btn btn-primary"
                :disabled="bulkApplying || allApproved"
                @click="applyAll(activeCountry)"
              >
                <span v-if="bulkApplying" class="spinner" style="width:14px;height:14px;border-width:2px"/>
                {{ allApproved ? '✓ All Applied' : 'Apply All for ' + activeCountry }}
              </button>
            </div>
          </div>

          <div v-else class="empty-state" style="margin-top:16px">
            No suggestions for {{ activeCountry }}.
          </div>
        </template>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" @click="$emit('close')">Close</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';

const props = defineProps({
  loading:     { type: Boolean, default: false },
  error:       { type: String,  default: '' },
  suggestions: { type: Object,  default: null },  // { suggestions: {US:{...},...}, reasoning:{...} }
  parameters:  { type: Object,  default: () => ({}) }, // current defaults
});

const emit = defineEmits(['close', 'retry', 'apply-override']);

const countryFlag = (code) => {
  if (!code || code.length !== 2) return '🌐';
  const offset = 127397;
  return String.fromCodePoint(...[...code.toUpperCase()].map(c => c.charCodeAt(0) + offset));
};

const countries = computed(() =>
  props.suggestions ? Object.keys(props.suggestions.suggestions || {}) : []
);

const activeCountry = ref('US');

// Auto-select first available country when suggestions load
watch(() => props.suggestions, (v) => {
  if (v) {
    const keys = Object.keys(v.suggestions || {});
    if (keys.length) activeCountry.value = keys[0];
  }
});

const activeCountrySuggestions = computed(() =>
  props.suggestions?.suggestions?.[activeCountry.value] || null
);

const getDefaultValue = (key) => {
  const v = props.parameters[key];
  if (v === undefined) return '(new)';
  return String(v).slice(0, 60);
};

// Track applied suggestions: { US: { key: true }, ... }
const approved = ref({});
const applyingKey = ref('');
const bulkApplying = ref(false);

const allApproved = computed(() => {
  const sug = activeCountrySuggestions.value;
  if (!sug) return true;
  return Object.keys(sug).every(k => approved.value[activeCountry.value]?.[k]);
});

const applyOne = async (country, key, value) => {
  applyingKey.value = `${country}:${key}`;
  try {
    await emit('apply-override', { country, key, value });
    if (!approved.value[country]) approved.value[country] = {};
    approved.value[country][key] = true;
  } finally {
    applyingKey.value = '';
  }
};

const applyAll = async (country) => {
  const sug = props.suggestions?.suggestions?.[country];
  if (!sug) return;

  bulkApplying.value = true;
  try {
    for (const [key, value] of Object.entries(sug)) {
      if (!approved.value[country]?.[key]) {
        await emit('apply-override', { country, key, value });
        if (!approved.value[country]) approved.value[country] = {};
        approved.value[country][key] = true;
      }
    }
  } finally {
    bulkApplying.value = false;
  }
};
</script>

<style scoped>
.ai-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 0;
}

.ai-error {
  text-align: center;
  padding: 32px;
  color: var(--color-danger);
}

.country-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.country-tab {
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--color-border);
  background: var(--color-surface);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all var(--transition);
  display: flex;
  align-items: center;
  gap: 6px;
}
.country-tab.active {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}
.country-tab:hover:not(.active) {
  background: var(--color-primary-light);
  border-color: var(--color-primary);
}

.reasoning-box {
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: var(--radius-sm);
  padding: 12px 16px;
  font-size: 13px;
  color: #0c4a6e;
  line-height: 1.5;
}

.suggested-val { color: var(--color-primary); }

.row-approved td { background: #f0fdf4 !important; }

.approved-badge {
  color: var(--color-success);
  font-size: 12px;
  font-weight: 600;
}

.empty-state {
  text-align: center;
  padding: 24px;
  color: var(--color-text-muted);
  background: #f8fafc;
  border-radius: var(--radius-sm);
}
</style>
