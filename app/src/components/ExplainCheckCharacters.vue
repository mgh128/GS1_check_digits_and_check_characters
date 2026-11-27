<template>
  <div>
    <p class="ref"><a :href="m.specUrl">{{ m.sectionRef('7.9.5', m.pair.tables) }}</a></p>

    <h3>{{ m.steps(1, 3) }}</h3>
    <p>{{ m.pair.step123 }}</p>
    <div v-for="(chunk, index) in chunks" :key="index" class="table-scroll" tabindex="0" role="group" :aria-label="m.steps(1, 3)">
      <table class="grid">
        <tbody>
          <tr>
            <th scope="row">{{ m.position }}</th>
            <td v-for="s in chunk" :key="s.position" class="pos">P<sub>{{ s.position }}</sub></td>
          </tr>
          <tr>
            <th scope="row">{{ m.pair.character }}</th>
            <td v-for="s in chunk" :key="s.position" class="mono"><strong>{{ s.character }}</strong></td>
          </tr>
          <tr>
            <th scope="row">{{ m.pair.value }}</th>
            <td v-for="s in chunk" :key="s.position" class="mono">{{ s.value }}</td>
          </tr>
          <tr>
            <th scope="row">{{ m.pair.weight }}</th>
            <td v-for="s in chunk" :key="s.position" class="mono">×{{ s.weight }}</td>
          </tr>
          <tr>
            <th scope="row">{{ m.product }}</th>
            <td v-for="s in chunk" :key="s.position" class="mono">{{ s.product }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <figure class="charset">
      <figcaption>{{ m.pair.table718 }}</figcaption>
      <ul class="cells">
        <li v-for="(c, value) in aiCharacters" :key="value" :class="{ hit: usedValues.has(value) }">
          <span class="mono ch">{{ c }}</span><span class="val">{{ value }}</span>
        </li>
      </ul>
    </figure>

    <h3>{{ m.step(4) }}</h3>
    <p>{{ m.pair.step4(trace.sum) }}</p>

    <h3>{{ m.stepsAnd(5, 6) }}</h3>
    <p>{{ m.pair.step5(trace.sum, trace.checkValue) }}</p>

    <h3>{{ m.step(7) }}</h3>
    <p>{{ m.pair.step7(trace.checkValue, trace.c1, trace.c2) }}</p>
    <p>{{ m.pair.step7b(trace.c1, trace.checkCharacters[0], trace.c2, trace.checkCharacters[1]) }}</p>
    <figure class="charset">
      <figcaption>{{ m.pair.table719 }}</figcaption>
      <ul class="cells">
        <li v-for="(c, value) in checkCharacters" :key="value" :class="{ answer: value === trace.c1 || value === trace.c2 }">
          <span class="mono ch">{{ c }}</span><span class="val">{{ value }}</span>
        </li>
      </ul>
      <p class="hint">{{ m.pair.table719Note }}</p>
    </figure>

    <p class="conclusion">{{ m.pair.result(trace.checkCharacters) }}</p>
  </div>
</template>

<script>
import { messages } from '../messages.js';
import { AI_ENCODABLE_CHARACTERS, CHECK_CHARACTERS } from '../../../js/gs1-check.js';

/** Figure 7-15 breaks the grid after 14 positions; do the same. */
const CHUNK = 14;

export default {
  name: 'ExplainCheckCharacters',
  props: {
    /** Trace from `explainCheckCharacterPair`. */
    trace: { type: Object, required: true },
    supplied: { type: String, default: null },
  },
  data() {
    return { m: messages, aiCharacters: [...AI_ENCODABLE_CHARACTERS], checkCharacters: [...CHECK_CHARACTERS] };
  },
  computed: {
    chunks() {
      const out = [];
      for (let i = 0; i < this.trace.steps.length; i += CHUNK) out.push(this.trace.steps.slice(i, i + CHUNK));
      return out;
    },
    usedValues() {
      return new Set(this.trace.steps.map((s) => s.value));
    },
  },
};
</script>
