/**
 * The logic behind the form, kept free of Vue so it can be tested directly.
 * Structure checks use the JavaScript modules; the check digit or pair itself
 * is calculated by whichever backend is passed in.
 */
import * as gs1 from '../../js/gs1-check.js';
import { GS1_KEYS, splitKey, keyCheck, completeKey } from '../../js/gs1-keys.js';

const { Gs1CheckError } = gs1;

/** @typedef {'digit'|'price4'|'price5'|'pair'} Kind */

export const CALCULATION_PRESETS = Object.freeze([
  Object.freeze({ id: 'standard', kind: 'digit', section: '7.9.1', example: { data: '37610425002123456', check: '9' } }),
  Object.freeze({ id: 'price4', kind: 'price4', section: '7.9.3', example: { data: '2875', check: '9' } }),
  Object.freeze({ id: 'price5', kind: 'price5', section: '7.9.4', example: { data: '14685', check: '6' } }),
  Object.freeze({ id: 'pair', kind: 'pair', section: '7.9.5', example: { data: '1987654Ad4X4bL5ttr2310c', check: '2K' } }),
]);

export const KEY_PRESETS = Object.freeze(
  Object.entries(GS1_KEYS).map(([key, definition]) =>
    Object.freeze({ id: key, key, definition, kind: definition.check === 'digit' ? 'digit' : 'pair', section: definition.check === 'digit' ? '7.9.1' : '7.9.5' }),
  ),
);

const BY_ID = new Map([...CALCULATION_PRESETS, ...KEY_PRESETS].map((p) => [p.id, p]));

export function presetById(id) {
  return BY_ID.get(id);
}

const CALCULATE = {
  digit: 'checkDigit',
  price4: 'priceWeightCheckDigit4',
  price5: 'priceWeightCheckDigit5',
  pair: 'checkCharacterPair',
};

/** Step-by-step trace for the explainer; always from the JavaScript module. */
export function trace(kind, data) {
  switch (kind) {
    case 'digit': return gs1.explainCheckDigit(data);
    case 'price4': return gs1.explainPriceWeightCheckDigit4(data);
    case 'price5': return gs1.explainPriceWeightCheckDigit5(data);
    default: return gs1.explainCheckCharacterPair(data);
  }
}

/** Split a complete value for one of the plain section 7.9 calculations. */
function splitPlain(kind, input) {
  if (kind === 'digit') {
    gs1.verifyCheckDigit(input); // throws on bad structure
    return { data: input.slice(0, -1), supplied: input.slice(-1) };
  }
  if (kind === 'pair') {
    gs1.verifyCheckCharacterPair(input);
    return { data: input.slice(0, -2), supplied: input.slice(-2) };
  }
  const fieldLength = kind === 'price4' ? 4 : 5;
  gs1.checkDigit(input); // digits only
  if (input.length !== fieldLength + 1) {
    throw new Gs1CheckError('BAD_LENGTH', `expected ${fieldLength + 1} digits`);
  }
  return { data: input.slice(0, fieldLength), supplied: input.slice(fieldLength) };
}

/**
 * @param {{preset:string, mode:'calculate'|'verify', input:string, serial?:string}} request
 * @param {object} backend One of the objects in `backends/`.
 * @returns {{ok:true, kind:Kind, data:string, check:string, supplied:string|null, valid:boolean|null, serial:string, complete:string}
 *   | {ok:false, error:{code:string, position:number|null}}}
 */
export function evaluate(request, backend) {
  const preset = presetById(request.preset);
  const { mode, input } = request;
  try {
    let data;
    let supplied = null;
    let serial = '';
    if (preset.key) {
      if (mode === 'verify') {
        const parts = splitKey(preset.key, input);
        ({ data, serial } = parts);
        supplied = parts.checkValue;
      } else {
        data = input;
        keyCheck(preset.key, data); // structure of the part before the check
        serial = preset.definition.serial ? request.serial ?? '' : '';
        completeKey(preset.key, data, serial); // structure of the serial component
      }
    } else if (mode === 'verify') {
      ({ data, supplied } = splitPlain(preset.kind, input));
    } else {
      data = input;
    }
    const check = backend[CALCULATE[preset.kind]](data);
    return {
      ok: true,
      kind: preset.kind,
      data,
      check,
      supplied,
      valid: supplied === null ? null : supplied === check,
      serial,
      complete: data + check + serial,
    };
  } catch (e) {
    if (e instanceof Gs1CheckError) {
      return { ok: false, error: { code: e.code, position: e.position } };
    }
    throw e;
  }
}

/**
 * Tidy-up for pasted values. Numeric inputs lose spaces, brackets and
 * hyphens; alphanumeric inputs lose only white space, because brackets and
 * hyphens are valid characters there.
 */
export function tidy(input, kind) {
  return kind === 'pair' ? input.replace(/\s/g, '') : input.replace(/[\s()\u002D\u2010-\u2015]/g, '');
}
