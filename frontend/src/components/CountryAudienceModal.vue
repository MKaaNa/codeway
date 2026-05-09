<template>
  <div class="modal-overlay" @mousedown.self="$emit('close')">
    <div class="modal modal-lg" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <h2>Country Audiences</h2>
          <p class="text-muted text-sm" style="margin-top:4px">
            Override <code class="font-mono">{{ param.key }}</code> for specific countries
          </p>
        </div>
        <button class="btn btn-icon btn-ghost" @click="$emit('close')" aria-label="Close">✕</button>
      </div>

      <div class="modal-body">
        <!-- Existing overrides list -->
        <div v-if="overrides.length > 0" style="margin-bottom:24px">
          <h3 style="margin-bottom:12px">Active Overrides</h3>
          <div class="override-list">
            <div
              v-for="ov in overrides"
              :key="ov.country"
              class="override-row"
            >
              <div class="override-row__flag">
                {{ countryFlag(ov.country) }}
              </div>
              <div class="override-row__code">{{ ov.country }}</div>
              <div class="override-row__value font-mono truncate">{{ ov.value }}</div>
              <button class="btn btn-sm btn-ghost" @click="editOverride(ov)">Edit</button>
              <button class="btn btn-sm btn-danger" @click="removeOverride(ov.country)">Remove</button>
            </div>
          </div>
        </div>

        <div v-else class="empty-state" style="margin-bottom:24px">
          <p class="text-muted">No country overrides yet for this parameter.</p>
        </div>

        <!-- Add / edit form -->
        <div class="add-override-section">
          <h3 style="margin-bottom:16px">{{ editingCountry ? `Edit: ${editingCountry}` : 'Add Override' }}</h3>
          <div class="add-override-form">
            <!-- Country selector -->
            <div class="form-group">
              <label class="form-label">Country</label>
              <select v-model="newCountry" class="form-select" :disabled="!!editingCountry">
                <option value="">— Select country —</option>
                <option v-for="c in COUNTRIES" :key="c.code" :value="c.code">
                  {{ countryFlag(c.code) }} {{ c.name }} ({{ c.code }})
                </option>
              </select>
            </div>

            <!-- Value input -->
            <div class="form-group">
              <label class="form-label">Value for {{ newCountry || '...' }}</label>
              <input
                v-model="newValue"
                type="text"
                class="form-input"
                :placeholder="`Default: ${String(param.value)}`"
              />
            </div>

            <div style="display:flex;gap:10px">
              <button
                class="btn btn-primary"
                :disabled="!newCountry || newValue === '' || saving"
                @click="addOverride"
              >
                <span v-if="saving" class="spinner" style="width:14px;height:14px;border-width:2px"/>
                {{ editingCountry ? 'Update' : 'Add' }} Override
              </button>
              <button v-if="editingCountry" class="btn btn-secondary" @click="cancelEdit">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" @click="$emit('close')">Done</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';

const props = defineProps({
  param: { type: Object, required: true },
  // Initial overrides: [{ country: 'TR', value: '...' }, ...]
  initialOverrides: { type: Array, default: () => [] },
  saving: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'save-override', 'remove-override']);

// ── A curated list of common countries ──────────────────────────
const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'JP', name: 'Japan' },
  { code: 'CN', name: 'China' },
  { code: 'KR', name: 'South Korea' },
  { code: 'TR', name: 'Turkey' },
  { code: 'BR', name: 'Brazil' },
  { code: 'IN', name: 'India' },
  { code: 'AU', name: 'Australia' },
  { code: 'CA', name: 'Canada' },
  { code: 'MX', name: 'Mexico' },
  { code: 'RU', name: 'Russia' },
  { code: 'IT', name: 'Italy' },
  { code: 'ES', name: 'Spain' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'PL', name: 'Poland' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'AE', name: 'UAE' },
];

const countryFlag = (code) => {
  if (!code || code.length !== 2) return '🌐';
  const offset = 127397;
  return String.fromCodePoint(...[...code.toUpperCase()].map(c => c.charCodeAt(0) + offset));
};

// ── Local state ──────────────────────────────────────────────────
const overrides = reactive([...props.initialOverrides]);
const newCountry = ref('');
const newValue = ref('');
const editingCountry = ref(null);

const editOverride = (ov) => {
  editingCountry.value = ov.country;
  newCountry.value = ov.country;
  newValue.value = String(ov.value);
};

const cancelEdit = () => {
  editingCountry.value = null;
  newCountry.value = '';
  newValue.value = '';
};

const addOverride = () => {
  const country = newCountry.value;
  const value = newValue.value;

  // Optimistically update local list
  const idx = overrides.findIndex(o => o.country === country);
  if (idx >= 0) {
    overrides[idx].value = value;
  } else {
    overrides.push({ country, value });
  }

  emit('save-override', { country, value, key: props.param.key });
  cancelEdit();
};

const removeOverride = (country) => {
  const idx = overrides.findIndex(o => o.country === country);
  if (idx >= 0) overrides.splice(idx, 1);
  emit('remove-override', { country, key: props.param.key });
};
</script>

<style scoped>
.override-list { display: flex; flex-direction: column; gap: 8px; }

.override-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: #f8fafc;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
}
.override-row__flag { font-size: 20px; flex-shrink: 0; }
.override-row__code { font-weight: 700; font-size: 13px; width: 36px; flex-shrink: 0; }
.override-row__value { flex: 1; }

.add-override-section {
  padding-top: 20px;
  border-top: 1px solid var(--color-border);
}
.add-override-form { display: flex; flex-direction: column; gap: 14px; }

.empty-state {
  text-align: center;
  padding: 16px;
  background: #f8fafc;
  border-radius: var(--radius-sm);
  border: 1px dashed var(--color-border);
}
</style>
