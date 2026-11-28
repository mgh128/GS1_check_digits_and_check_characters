<template>
  <details class="explain gs1-card" :open="open" @toggle="open = $event.target.open">
    <summary>{{ m.explainSummary }}</summary>
    <div v-if="open" class="explain-body">
      <p v-if="!result" class="hint">{{ m.explainEmpty }}</p>
      <template v-else>
        <component :is="explainer" :trace="traceData" :supplied="result.supplied" />
        <p v-if="result.supplied !== null" class="entered" :class="result.valid ? 'ok' : 'bad'">
          {{ result.valid ? m.enteredMatch(result.supplied) : m.enteredMismatch(result.supplied, result.check) }}
        </p>
      </template>
    </div>
  </details>
</template>

<script>
import { messages } from '../messages.js';
import { trace } from '../compute.js';
import ExplainStandard from './ExplainStandard.vue';
import ExplainPriceWeight from './ExplainPriceWeight.vue';
import ExplainCheckCharacters from './ExplainCheckCharacters.vue';

export default {
  name: 'ExplainAccordion',
  components: { ExplainStandard, ExplainPriceWeight, ExplainCheckCharacters },
  props: {
    /** Successful result from `evaluate`, or null. */
    result: { type: Object, default: null },
  },
  data() {
    return { m: messages, open: false };
  },
  computed: {
    explainer() {
      if (this.result.kind === 'digit') return 'ExplainStandard';
      if (this.result.kind === 'pair') return 'ExplainCheckCharacters';
      return 'ExplainPriceWeight';
    },
    traceData() {
      return trace(this.result.kind, this.result.data);
    },
  },
};
</script>
