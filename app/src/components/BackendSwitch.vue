<template>
  <fieldset class="choice">
    <legend>{{ m.backendLegend }}</legend>
    <label v-for="option in options" :key="option.value" class="radio">
      <input
        type="radio"
        name="backend"
        :value="option.value"
        :checked="modelValue === option.value"
        @change="$emit('update:modelValue', option.value)"
      >
      {{ option.label }}
    </label>
    <p v-if="wasmState === 'loading'" class="hint" role="status">{{ m.wasmLoading }}</p>
    <p v-if="wasmState === 'failed'" class="notice bad" role="alert">{{ m.wasmFailed(wasmError) }}</p>
  </fieldset>
</template>

<script>
import { messages } from '../messages.js';

export default {
  name: 'BackendSwitch',
  props: {
    modelValue: { type: String, required: true },
    wasmState: { type: String, default: 'idle' },
    wasmError: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  data() {
    return { m: messages };
  },
  computed: {
    options() {
      return [
        { value: 'js', label: this.m.backendJs },
        { value: 'wasm', label: this.m.backendWasm },
        { value: 'both', label: this.m.backendBoth },
      ];
    },
  },
};
</script>
