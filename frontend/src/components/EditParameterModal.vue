<template>
  <div class="modal-overlay" @mousedown.self="$emit('close')">
    <div class="modal" role="dialog" aria-modal="true" :aria-label="`Edit ${param?.key}`">
      <div class="modal-header">
        <h2>Edit Parameter</h2>
        <button class="btn btn-icon btn-ghost" @click="$emit('close')" aria-label="Close">✕</button>
      </div>

      <div class="modal-body">
        <!-- Key (read-only) -->
        <div class="form-group" style="margin-bottom:16px">
          <label class="form-label">Parameter Key</label>
          <div class="param-key-display">{{ param.key }}</div>
        </div>

        <!-- Type selector -->
        <div class="form-group" style="margin-bottom:16px">
          <label class="form-label">Type</label>
          <select v-model="inferredType" class="form-select" @change="onTypeChange">
            <option value="string">String</option>
            <option value="number">Number</option>
            <option value="boolean">Boolean</option>
            <option value="json">JSON</option>
          </select>
        </div>

        <!-- Value input — changes based on type -->
        <div class="form-group">
          <label class="form-label">Value</label>

          <!-- Boolean toggle -->
          <div v-if="inferredType === 'boolean'" class="bool-toggle">
            <button
              class="btn"
              :class="boolValue ? 'btn-success' : 'btn-secondary'"
              @click="boolValue = true"
            >✓ true</button>
            <button
              class="btn"
              :class="!boolValue ? 'btn-danger' : 'btn-secondary'"
              @click="boolValue = false"
            >✕ false</button>
          </div>

          <!-- Number input -->
          <input
            v-else-if="inferredType === 'number'"
            v-model.number="numValue"
            type="number"
            step="any"
            class="form-input"
          />

          <!-- JSON textarea with validation -->
          <div v-else-if="inferredType === 'json'">
            <textarea
              v-model="jsonStr"
              class="form-textarea"
              :class="{ 'input-error': jsonError }"
              rows="5"
              spellcheck="false"
              @input="validateJson"
              placeholder='{"key": "value"}'
            />
            <p v-if="jsonError" class="field-error">{{ jsonError }}</p>
          </div>

          <!-- String input -->
          <input
            v-else
            v-model="strValue"
            type="text"
            class="form-input"
          />
        </div>

        <!-- Preview -->
        <div class="value-preview" v-if="previewValue !== null">
          <span class="text-muted text-sm">Preview: </span>
          <code class="font-mono">{{ previewValue }}</code>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" @click="$emit('close')">Cancel</button>
        <button
          class="btn btn-primary"
          :disabled="!!jsonError || saving"
          @click="handleSave"
        >
          <span v-if="saving" class="spinner" style="width:14px;height:14px;border-width:2px"/>
          Save
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

const props = defineProps({
  param: { type: Object, required: true },
  saving: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'save']);

// ── local state ──────────────────────────────────────────────────
const inferredType = ref('string');
const strValue  = ref('');
const numValue  = ref(0);
const boolValue = ref(false);
const jsonStr   = ref('');
const jsonError = ref('');

/** Detect the type of a JavaScript value */
const detectType = (val) => {
  if (typeof val === 'boolean') return 'boolean';
  if (typeof val === 'number') return 'number';
  if (typeof val === 'object' && val !== null) return 'json';
  // String that looks like JSON
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if ((trimmed.startsWith('{') || trimmed.startsWith('[')) ) return 'json';
  }
  return 'string';
};

onMounted(() => {
  const v = props.param.value;
  inferredType.value = detectType(v);

  if (inferredType.value === 'boolean') {
    boolValue.value = Boolean(v);
  } else if (inferredType.value === 'number') {
    numValue.value = Number(v);
  } else if (inferredType.value === 'json') {
    jsonStr.value = typeof v === 'string' ? v : JSON.stringify(v, null, 2);
  } else {
    strValue.value = String(v ?? '');
  }
});

const onTypeChange = () => {
  jsonError.value = '';
};

const validateJson = () => {
  try {
    JSON.parse(jsonStr.value);
    jsonError.value = '';
  } catch (e) {
    jsonError.value = 'Invalid JSON: ' + e.message;
  }
};

const previewValue = computed(() => {
  if (inferredType.value === 'boolean') return String(boolValue.value);
  if (inferredType.value === 'number') return String(numValue.value);
  if (inferredType.value === 'json') return jsonError.value ? null : jsonStr.value.slice(0, 80);
  return strValue.value.slice(0, 80);
});

const handleSave = () => {
  let finalValue;

  if (inferredType.value === 'boolean') {
    finalValue = boolValue.value;
  } else if (inferredType.value === 'number') {
    finalValue = numValue.value;
  } else if (inferredType.value === 'json') {
    if (jsonError.value) return;
    // Keep as string (like the original config) or parse — keep as string per spec
    finalValue = jsonStr.value;
  } else {
    finalValue = strValue.value;
  }

  emit('save', { key: props.param.key, value: finalValue });
};
</script>

<style scoped>
.param-key-display {
  font-family: 'Fira Mono', monospace;
  font-size: 13px;
  background: #f8fafc;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: 9px 12px;
  color: var(--color-text-muted);
}

.bool-toggle { display: flex; gap: 10px; }
.bool-toggle .btn { flex: 1; justify-content: center; }

.input-error { border-color: var(--color-danger) !important; }
.field-error { color: var(--color-danger); font-size: 12px; margin-top: 4px; }

.value-preview {
  margin-top: 14px;
  padding: 10px 12px;
  background: #f8fafc;
  border-radius: var(--radius-sm);
  border: 1px dashed var(--color-border);
}
</style>
