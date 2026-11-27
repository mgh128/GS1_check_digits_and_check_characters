<template>
  <div>
    <p class="ref"><a :href="m.specUrl">{{ m.sectionRef(trace.section, isFive ? m.price.tables5 : m.price.tables4) }}</a></p>

    <h3>{{ m.step(1) }}</h3>
    <p>{{ m.price.step1 }}</p>
    <div class="table-scroll" tabindex="0" role="group" :aria-label="m.step(1)">
      <table class="grid">
        <tbody>
          <tr>
            <th scope="row">{{ m.position }}</th>
            <td v-for="s in trace.steps" :key="s.position">{{ s.position }}</td>
          </tr>
          <tr>
            <th scope="row">{{ m.price.factor }}</th>
            <td v-for="s in trace.steps" :key="s.position"><span class="chip" :class="chipClass(s.factor)">{{ s.factor }}</span></td>
          </tr>
          <tr>
            <th scope="row">{{ m.digit }}</th>
            <td v-for="s in trace.steps" :key="s.position" class="mono">{{ s.digit }}</td>
          </tr>
          <tr>
            <th scope="row">{{ m.price.weightedProduct }}</th>
            <td v-for="s in trace.steps" :key="s.position" class="mono"><strong>{{ s.weightedProduct }}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-for="f in usedFactors" :key="f.factor" class="factor">
      <h4><span class="chip" :class="chipClass(f.factor)">{{ f.factor }}</span> {{ m.price.factorTable(f.factor, f.table) }}</h4>
      <p class="hint">{{ m.price.rules[f.factor] }} {{ m.price.usedBy(f.positions) }}.</p>
      <div class="table-scroll" tabindex="0" role="group" :aria-label="m.price.factorTable(f.factor, f.table)">
        <table class="grid lookup">
          <tbody>
            <tr>
              <th scope="row">{{ m.digit }}</th>
              <td v-for="d in 10" :key="d" class="mono" :class="{ hit: f.digits.includes(d - 1) }">{{ d - 1 }}</td>
            </tr>
            <tr>
              <th scope="row">{{ m.price.weightedProduct }}</th>
              <td v-for="d in 10" :key="d" class="mono" :class="{ hit: f.digits.includes(d - 1) }">{{ f.products[d - 1] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <h3>{{ m.step(2) }}</h3>
    <p>{{ m.price.step2(products, trace.sum) }}</p>

    <template v-if="isFive">
      <h3>{{ m.step(3) }}</h3>
      <p>{{ m.price.step3of5(trace.nearestMultipleOfTen, trace.sum, trace.difference) }}</p>
      <h3>{{ m.step(4) }}</h3>
      <p>{{ m.price.step4of5(trace.difference, trace.checkDigit) }}</p>
      <div class="table-scroll" tabindex="0" role="group" :aria-label="m.price.factorTable('5-', '7-13')">
        <table class="grid lookup">
          <tbody>
            <tr>
              <th scope="row">{{ m.digit }}</th>
              <td v-for="d in 10" :key="d" class="mono" :class="{ answer: String(d - 1) === trace.checkDigit }">{{ d - 1 }}</td>
            </tr>
            <tr>
              <th scope="row">{{ m.price.weightedProduct }}</th>
              <td v-for="d in 10" :key="d" class="mono" :class="{ hit: reverse[d - 1] === trace.difference }">{{ reverse[d - 1] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
    <template v-else>
      <h3>{{ m.step(3) }}</h3>
      <p>{{ m.price.step3of4(trace.sum, trace.sumTimesThree) }}</p>
    </template>

    <p class="conclusion">{{ m.price.result(trace.checkDigit) }}</p>
  </div>
</template>

<script>
import { messages } from '../messages.js';
import { WEIGHTED_PRODUCTS } from '../../../js/gs1-check.js';

const TABLE_NUMBER = { '2-': '7-10', '3': '7-11', '5+': '7-12', '5-': '7-13' };
const CHIP = { '2-': 'f2', '3': 'f3', '5+': 'f5p', '5-': 'f5m' };

export default {
  name: 'ExplainPriceWeight',
  props: {
    /** Trace from `explainPriceWeightCheckDigit4` or `...5`. */
    trace: { type: Object, required: true },
    supplied: { type: String, default: null },
  },
  data() {
    return { m: messages, reverse: WEIGHTED_PRODUCTS['5-'] };
  },
  computed: {
    isFive() {
      return this.trace.section === '7.9.4';
    },
    products() {
      return this.trace.steps.map((s) => s.weightedProduct).join(' + ');
    },
    /** One entry per weighting factor in use, with the digits looked up in it. */
    usedFactors() {
      const order = ['2-', '3', '5+', '5-'];
      return order
        .map((factor) => {
          const steps = this.trace.steps.filter((s) => s.factor === factor);
          return {
            factor,
            table: TABLE_NUMBER[factor],
            products: WEIGHTED_PRODUCTS[factor],
            positions: steps.map((s) => s.position),
            digits: steps.map((s) => s.digit),
          };
        })
        .filter((f) => f.positions.length > 0);
    },
  },
  methods: {
    chipClass(factor) {
      return CHIP[factor];
    },
  },
};
</script>
