import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';

import App from '../src/App.vue';
import ExplainStandard from '../src/components/ExplainStandard.vue';
import ExplainPriceWeight from '../src/components/ExplainPriceWeight.vue';
import ExplainCheckCharacters from '../src/components/ExplainCheckCharacters.vue';
import { trace } from '../src/compute.js';

const cells = (wrapper, rowIndex) => wrapper.findAll('table.grid')[0].findAll('tr')[rowIndex].findAll('td').map((c) => c.text());

describe('explainers reproduce the figures in section 7.9', () => {
  it('ExplainStandard matches Table 7-9', () => {
    const w = mount(ExplainStandard, { props: { trace: trace('digit', '37610425002123456') } });
    expect(cells(w, 2).slice(0, 4)).toEqual(['×3', '×1', '×3', '×1']);
    expect(cells(w, 3).slice(0, 17)).toEqual(['9', '7', '18', '1', '0', '4', '6', '5', '0', '0', '6', '1', '6', '3', '12', '5', '18']);
    expect(w.text()).toContain('= 101');
    expect(w.text()).toContain('110 − 101 = 9');
  });

  it('ExplainPriceWeight matches Table 7-15 for four digits', () => {
    const w = mount(ExplainPriceWeight, { props: { trace: trace('price4', '2875') } });
    expect(cells(w, 1)).toEqual(['2-', '2-', '3', '5-']);
    expect(cells(w, 3)).toEqual(['4', '5', '1', '3']);
    expect(w.text()).toContain('13 × 3 = 39');
    expect(w.text()).toContain('The check digit is 9.');
  });

  it('ExplainPriceWeight matches Table 7-17 for five digits, with the reverse lookup', () => {
    const w = mount(ExplainPriceWeight, { props: { trace: trace('price5', '14685') } });
    expect(cells(w, 1)).toEqual(['5+', '2-', '5-', '5+', '2-']);
    expect(cells(w, 3)).toEqual(['5', '8', '7', '4', '9']);
    expect(w.text()).toContain('40 − 33 = 7');
    expect(w.find('td.answer').text()).toBe('6');
  });

  it('ExplainCheckCharacters matches Figure 7-15', () => {
    const w = mount(ExplainCheckCharacters, { props: { trace: trace('pair', '1987654Ad4X4bL5ttr2310c') } });
    expect(w.findAll('table.grid')).toHaveLength(2); // split after 14 positions, as in the figure
    expect(cells(w, 4).slice(0, 3)).toEqual(['1162', '1738', '1533']);
    expect(w.text()).toContain('24521 MOD 1021 = 17');
    expect(w.findAll('li.answer').map((li) => li.find('.ch').text())).toEqual(['2', 'K']);
  });
});

describe('App', () => {
  it('calculates as the user types and shows errors', async () => {
    const w = mount(App);
    expect(w.text()).toContain('Enter a value above');
    await w.find('#value').setValue('37610425002123456');
    expect(w.find('.result').text()).toContain('376104250021234569');
    await w.find('#value').setValue('3761 0425');
    expect(w.find('#value-error').text()).toContain('Character 5 is not a digit');
    await w.findAll('button').find((b) => b.text().startsWith('Remove spaces')).trigger('click');
    expect(w.find('#value').element.value).toBe('37610425');
  });

  it('verifies a key and clears the input when the preset changes', async () => {
    const w = mount(App);
    await w.find('#preset').setValue('GMN');
    await w.find('input[value="verify"]').setValue(true);
    await w.find('#value').setValue('1987654Ad4X4bL5ttr2310c2K');
    expect(w.find('.verdict').classes()).toContain('ok');
    await w.find('#value').setValue('1987654Ad4X4bL5ttr2310c2L');
    expect(w.find('.verdict').classes()).toContain('bad');
    await w.find('#preset').setValue('SSCC');
    expect(w.find('#value').element.value).toBe('');
  });
});
