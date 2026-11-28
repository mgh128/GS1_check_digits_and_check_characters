<template>
  <form class="panel gs1-card" novalidate @submit.prevent>
    <div class="field">
      <label for="preset">{{ m.presetLabel }}</label>
      <select id="preset" :value="preset" @change="$emit('update:preset', $event.target.value)">
        <optgroup :label="m.groupCalculations">
          <option v-for="p in calculationPresets" :key="p.id" :value="p.id">{{ m.presets[p.id] }}</option>
        </optgroup>
        <optgroup :label="m.groupKeys">
          <option v-for="p in keyPresets" :key="p.id" :value="p.id">{{ p.id }}: {{ p.definition.title }}</option>
        </optgroup>
      </select>
      <p v-if="keyHint" id="preset-hint" class="hint">{{ keyHint }}</p>
    </div>

    <fieldset class="choice">
      <legend>{{ m.modeLegend }}</legend>
      <label class="radio">
        <input type="radio" name="mode" value="calculate" :checked="mode === 'calculate'" @change="$emit('update:mode', 'calculate')">
        {{ m.modeCalculate }}
      </label>
      <label class="radio">
        <input type="radio" name="mode" value="verify" :checked="mode === 'verify'" @change="$emit('update:mode', 'verify')">
        {{ m.modeVerify }}
      </label>
    </fieldset>

    <div class="field">
      <label for="value">{{ inputLabel }}</label>
      <input
        id="value"
        type="text"
        class="mono"
        :class="{ invalid: !!errorText }"
        :value="input"
        :inputmode="currentPreset.kind === 'pair' ? 'text' : 'numeric'"
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
        :aria-invalid="errorText ? 'true' : 'false'"
        :aria-describedby="errorText ? 'value-error' : null"
        @input="$emit('update:input', $event.target.value)"
      >
      <p v-if="errorText" id="value-error" class="error" role="alert">{{ errorText }}</p>
      <div class="actions">
        <button v-if="canTidy" type="button" class="secondary" @click="$emit('tidy')">{{ m.removeSpaces }}</button>
        <button v-if="currentPreset.example" type="button" class="secondary" @click="$emit('example')">{{ m.loadExample }}</button>
      </div>
    </div>

    <div v-if="showSerial" class="field">
      <label for="serial">{{ m.serialLabel }}</label>
      <input
        id="serial"
        type="text"
        class="mono"
        :value="serial"
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
        aria-describedby="serial-hint"
        @input="$emit('update:serial', $event.target.value)"
      >
      <p id="serial-hint" class="hint">{{ m.serialHint }}</p>
    </div>

    <slot />
  </form>
</template>

<script>
import { messages } from '../messages.js';
import { CALCULATION_PRESETS, KEY_PRESETS, presetById, tidy } from '../compute.js';

export default {
  name: 'CalculatorForm',
  props: {
    preset: { type: String, required: true },
    mode: { type: String, required: true },
    input: { type: String, required: true },
    serial: { type: String, required: true },
    errorText: { type: String, default: '' },
  },
  emits: ['update:preset', 'update:mode', 'update:input', 'update:serial', 'tidy', 'example'],
  data() {
    return { m: messages, calculationPresets: CALCULATION_PRESETS, keyPresets: KEY_PRESETS };
  },
  computed: {
    currentPreset() {
      return presetById(this.preset);
    },
    inputLabel() {
      const labels = this.mode === 'verify' ? this.m.inputVerify : this.m.inputCalculate;
      return labels[this.currentPreset.kind];
    },
    showSerial() {
      return this.mode === 'calculate' && !!this.currentPreset.definition?.serial;
    },
    canTidy() {
      return this.input !== '' && tidy(this.input, this.currentPreset.kind) !== this.input;
    },
    keyHint() {
      const d = this.currentPreset.definition;
      if (!d) return '';
      const h = this.m.keyHint;
      let text;
      if (d.check === 'pair') text = h.pair(d.title, d.maxLength, d.section);
      else if (d.serial) text = h.serial(d.title, d.dataLength + 1, d.serial.maxLength, d.serial.characters === 'numeric' ? h.numeric : h.alphanumeric, d.section);
      else text = h.digit(d.title, d.dataLength + 1, d.section);
      return this.currentPreset.id === 'GRAI' ? `${text} ${h.grai}` : text;
    },
  },
};
</script>
