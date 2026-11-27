import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { evaluate, presetById, tidy, trace, CALCULATION_PRESETS, KEY_PRESETS } from '../src/compute.js';
import jsBackend from '../src/backends/js.js';
import * as wasm from '../../wasm/gs1-check-wasm.js';

// Vitest runs from the app folder.
const vectors = JSON.parse(readFileSync(resolve(process.cwd(), '../vectors/test-vectors.json'), 'utf8'));

// The same shape as backends/wasm.js, loaded from disk instead of fetched.
const wasmBackend = {
  id: 'wasm',
  checkDigit: wasm.checkDigit,
  priceWeightCheckDigit4: wasm.priceWeightCheckDigit4,
  priceWeightCheckDigit5: wasm.priceWeightCheckDigit5,
  checkCharacterPair: wasm.checkCharacterPair,
};

beforeAll(async () => {
  await wasm.init(readFileSync(resolve(process.cwd(), '../wasm/gs1-check.wasm')));
});

describe.each([['JavaScript', jsBackend], ['WebAssembly', wasmBackend]])('evaluate with the %s backend', (_, backend) => {
  it('reproduces the four worked examples from section 7.9', () => {
    for (const preset of CALCULATION_PRESETS) {
      const { data, check } = preset.example;
      const calculated = evaluate({ preset: preset.id, mode: 'calculate', input: data }, backend);
      expect(calculated).toMatchObject({ ok: true, check, supplied: null, valid: null, complete: data + check });
      const verified = evaluate({ preset: preset.id, mode: 'verify', input: data + check }, backend);
      expect(verified).toMatchObject({ ok: true, data, check, supplied: check, valid: true });
    }
  });

  it('handles every key vector in both modes', () => {
    for (const v of vectors.keys) {
      const calculated = evaluate({ preset: v.key, mode: 'calculate', input: v.data, serial: v.serial ?? '' }, backend);
      expect(calculated).toMatchObject({ ok: true, check: v.check, complete: v.value });
      const verified = evaluate({ preset: v.key, mode: 'verify', input: v.value }, backend);
      expect(verified).toMatchObject({ ok: true, data: v.data, valid: true, serial: v.serial ?? '' });
    }
  });

  it('reports a wrong check as not valid, with the right one', () => {
    expect(evaluate({ preset: 'standard', mode: 'verify', input: '376104250021234560' }, backend)).toMatchObject({ ok: true, valid: false, supplied: '0', check: '9' });
    expect(evaluate({ preset: 'price4', mode: 'verify', input: '28750' }, backend)).toMatchObject({ ok: true, valid: false, check: '9' });
    expect(evaluate({ preset: 'price5', mode: 'verify', input: '146856' }, backend)).toMatchObject({ ok: true, valid: true });
    expect(evaluate({ preset: 'GRAI', mode: 'verify', input: '4012345000015AB-12' }, backend)).toMatchObject({ ok: true, valid: false, check: '6', complete: '4012345000016AB-12' });
  });

  it('returns error codes and positions for invalid input', () => {
    expect(evaluate({ preset: 'standard', mode: 'calculate', input: '12 34' }, backend)).toEqual({ ok: false, error: { code: 'NOT_NUMERIC', position: 2 } });
    expect(evaluate({ preset: 'price4', mode: 'calculate', input: '123' }, backend)).toEqual({ ok: false, error: { code: 'BAD_LENGTH', position: null } });
    expect(evaluate({ preset: 'price4', mode: 'verify', input: '2875' }, backend)).toEqual({ ok: false, error: { code: 'BAD_LENGTH', position: null } });
    expect(evaluate({ preset: 'pair', mode: 'calculate', input: 'AB C' }, backend)).toEqual({ ok: false, error: { code: 'INVALID_CHARACTER', position: 2 } });
    expect(evaluate({ preset: 'GTIN-13', mode: 'verify', input: '629104150021' }, backend)).toEqual({ ok: false, error: { code: 'BAD_LENGTH', position: null } });
    expect(evaluate({ preset: 'GCN', mode: 'calculate', input: '401234500001', serial: '12x' }, backend)).toMatchObject({ ok: false, error: { code: 'NOT_NUMERIC' } });
    expect(evaluate({ preset: 'GLN', mode: 'calculate', input: '401234500001', serial: 'ignored' }, backend)).toMatchObject({ ok: true, complete: '4012345000016' });
  });
});

describe('presets, traces and tidy', () => {
  it('lists the four calculations and every key with a check', () => {
    expect(CALCULATION_PRESETS.map((p) => p.id)).toEqual(['standard', 'price4', 'price5', 'pair']);
    expect(KEY_PRESETS.map((p) => p.id)).toEqual(['GTIN-8', 'GTIN-12', 'GTIN-13', 'GTIN-14', 'SSCC', 'GLN', 'GSIN', 'GSRN', 'GRAI', 'GDTI', 'GCN', 'GMN', 'HIDRI']);
    expect(presetById('GMN').kind).toBe('pair');
    expect(presetById('GRAI').kind).toBe('digit');
  });

  it('produces the matching trace for each kind', () => {
    expect(trace('digit', '37610425002123456').sum).toBe(101);
    expect(trace('price4', '2875').sumTimesThree).toBe(39);
    expect(trace('price5', '14685').difference).toBe(7);
    expect(trace('pair', '1987654Ad4X4bL5ttr2310c').sum).toBe(24521);
  });

  it('tidies pasted values without touching valid alphanumeric characters', () => {
    expect(tidy('(00) 3761 0425-0021', 'digit')).toBe('00376104250021');
    expect(tidy(' AB-12 (x) ', 'pair')).toBe('AB-12(x)');
  });
});
