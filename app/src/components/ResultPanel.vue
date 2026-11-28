<template>
  <section class="panel result gs1-card" aria-labelledby="result-heading">
    <h2 id="result-heading">{{ m.resultHeading }}</h2>
    <div aria-live="polite">
      <p v-if="!result" class="hint">{{ m.resultEmpty }}</p>
      <template v-else>
        <p v-if="result.valid !== null" class="verdict" :class="result.valid ? 'ok' : 'bad'">
          <span class="badge" aria-hidden="true">{{ result.valid ? '✓' : '✗' }}</span>
          <strong>{{ result.valid ? m.valid : m.invalid }}.</strong>
          {{ verdictDetail }}
        </p>
        <dl class="summary">
          <dt>{{ isPair ? m.checkPair : m.checkDigit }}</dt>
          <dd class="mono big">{{ result.check }}</dd>
          <dt>{{ result.valid === false ? m.correctedValue : m.completeValue }}</dt>
          <dd>
            <span class="mono big complete">{{ result.data }}<mark>{{ result.check }}</mark>{{ result.serial }}</span>
            <button type="button" class="secondary small" @click="copy">{{ copied ? m.copied : m.copy }}</button>
          </dd>
        </dl>
        <p v-if="isPrice" class="hint">{{ m.verifierNote }}</p>
        <p class="hint">{{ m.calculatedWith(backendName) }}</p>
        <p v-if="comparison" class="notice" :class="comparison.match ? 'ok' : 'bad'" :role="comparison.match ? null : 'alert'">
          {{ comparison.match ? m.compareMatch : m.compareMismatch(comparison.js, comparison.wasm) }}
        </p>
      </template>
    </div>
  </section>
</template>

<script>
import { messages } from '../messages.js';

export default {
  name: 'ResultPanel',
  props: {
    /** Successful result from `evaluate`, or null. */
    result: { type: Object, default: null },
    backendName: { type: String, required: true },
    /** `{match, js, wasm}` when both backends were run, else null. */
    comparison: { type: Object, default: null },
  },
  data() {
    return { m: messages, copied: false };
  },
  computed: {
    isPair() {
      return this.result.kind === 'pair';
    },
    isPrice() {
      return this.result.kind === 'price4' || this.result.kind === 'price5';
    },
    verdictDetail() {
      const which = this.isPair ? 'pair' : 'digit';
      return this.result.valid
        ? this.m.validDetail[which](this.result.check)
        : this.m.invalidDetail[which](this.result.supplied, this.result.check);
    },
  },
  watch: {
    result() {
      this.copied = false;
    },
  },
  methods: {
    async copy() {
      try {
        await navigator.clipboard.writeText(this.result.complete);
        this.copied = true;
      } catch {
        this.copied = false;
      }
    },
  },
};
</script>
