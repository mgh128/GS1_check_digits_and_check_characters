<template>
  <div>
    <p class="ref"><a :href="m.specUrl">{{ m.sectionRef('7.9.1', m.standard.tables) }}</a></p>

    <h3>{{ m.step(1) }}</h3>
    <p>{{ m.standard.step1 }}</p>
    <div class="table-scroll" tabindex="0" role="group" :aria-label="m.step(1)">
      <table class="grid">
        <tbody>
          <tr>
            <th scope="row">{{ m.position }}</th>
            <td v-for="s in trace.steps" :key="s.position" class="pos">N<sub>{{ s.position }}</sub></td>
            <td class="pos check">N<sub>{{ trace.steps.length + 1 }}</sub></td>
          </tr>
          <tr>
            <th scope="row">{{ m.digit }}</th>
            <td v-for="s in trace.steps" :key="s.position" class="mono">{{ s.digit }}</td>
            <td class="mono check" :title="m.standard.check"><strong>{{ trace.checkDigit }}</strong></td>
          </tr>
          <tr>
            <th scope="row">{{ m.multiplier }}</th>
            <td v-for="s in trace.steps" :key="s.position" :class="s.multiplier === 3 ? 'w3' : 'w1'">×{{ s.multiplier }}</td>
            <td class="check"></td>
          </tr>
          <tr>
            <th scope="row">{{ m.product }}</th>
            <td v-for="s in trace.steps" :key="s.position" class="mono">{{ s.product }}</td>
            <td class="check"></td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3>{{ m.step(2) }}</h3>
    <p>{{ m.standard.step2(products, trace.sum) }}</p>

    <h3>{{ m.step(3) }}</h3>
    <p>{{ m.standard.step3(trace.nearestMultipleOfTen, trace.sum, trace.checkDigit) }}</p>

    <p class="conclusion">{{ m.standard.result(trace.checkDigit) }}</p>
  </div>
</template>

<script>
import { messages } from '../messages.js';

export default {
  name: 'ExplainStandard',
  props: {
    /** Trace from `explainCheckDigit`. */
    trace: { type: Object, required: true },
    supplied: { type: String, default: null },
  },
  data() {
    return { m: messages };
  },
  computed: {
    products() {
      return this.trace.steps.map((s) => s.product).join(' + ');
    },
  },
};
</script>
