/**
 * Presets for the GS1 identification keys that carry a check digit or a
 * check character pair. Each preset records where the check sits inside the
 * key, taken from the element string definitions in section 3 of the GS1
 * General Specifications (checked against Release 26.0), and applies the
 * section 7.9 calculations from `gs1-check.js`.
 *
 * Values are the keys themselves, without the Application Identifier and
 * without the leading zero that AI (8003) requires in front of a GRAI.
 *
 * GIAI, GINC and CPID have no check digit or check character and are
 * therefore not listed.
 *
 * @module gs1-keys
 * @license Apache-2.0
 */

import {
  Gs1CheckError,
  AI_ENCODABLE_CHARACTERS,
  checkDigit,
  checkCharacterPair,
} from './gs1-check.js';

/**
 * @typedef {object} Gs1KeyDefinition
 * @property {string} title Full name of the key.
 * @property {string[]} ais Application Identifiers that carry the key.
 * @property {string} section General Specifications section defining the element string.
 * @property {'digit'|'pair'} check Standard check digit (7.9.1) or check character pair (7.9.5).
 * @property {number} [dataLength] For `digit` keys: number of digits before the check digit.
 * @property {number} [maxLength] For `pair` keys: maximum total length including the pair.
 * @property {{maxLength:number, characters:'numeric'|'ai82'}} [serial]
 *   Optional serial component that follows the check digit and is not part of the calculation.
 * @property {string} [note]
 */

/** @type {Readonly<Record<string, Readonly<Gs1KeyDefinition>>>} */
export const GS1_KEYS = Object.freeze({
  'GTIN-8': Object.freeze({ title: 'Global Trade Item Number (GTIN-8)', ais: ['01'], section: '3.3.2', check: 'digit', dataLength: 7 }),
  'GTIN-12': Object.freeze({ title: 'Global Trade Item Number (GTIN-12)', ais: ['01'], section: '3.3.2', check: 'digit', dataLength: 11 }),
  'GTIN-13': Object.freeze({ title: 'Global Trade Item Number (GTIN-13)', ais: ['01'], section: '3.3.2', check: 'digit', dataLength: 12 }),
  'GTIN-14': Object.freeze({ title: 'Global Trade Item Number (GTIN-14)', ais: ['01'], section: '3.3.2', check: 'digit', dataLength: 13 }),
  SSCC: Object.freeze({ title: 'Serial Shipping Container Code', ais: ['00'], section: '3.3.1', check: 'digit', dataLength: 17 }),
  GLN: Object.freeze({ title: 'Global Location Number', ais: ['410', '411', '412', '413', '414', '415', '416', '417'], section: '3.7.9', check: 'digit', dataLength: 12 }),
  GSIN: Object.freeze({ title: 'Global Shipment Identification Number', ais: ['402'], section: '3.7.3', check: 'digit', dataLength: 16 }),
  GSRN: Object.freeze({ title: 'Global Service Relation Number', ais: ['8017', '8018'], section: '3.9.15', check: 'digit', dataLength: 17 }),
  GRAI: Object.freeze({
    title: 'Global Returnable Asset Identifier',
    ais: ['8003'],
    section: '3.9.3',
    check: 'digit',
    dataLength: 12,
    serial: Object.freeze({ maxLength: 16, characters: 'ai82' }),
    note: 'AI (8003) requires a leading zero in front of the GRAI; that zero is not part of the key and must not be included here.',
  }),
  GDTI: Object.freeze({
    title: 'Global Document Type Identifier',
    ais: ['253'],
    section: '3.5.11',
    check: 'digit',
    dataLength: 12,
    serial: Object.freeze({ maxLength: 17, characters: 'ai82' }),
  }),
  GCN: Object.freeze({
    title: 'Global Coupon Number',
    ais: ['255'],
    section: '3.5.13',
    check: 'digit',
    dataLength: 12,
    serial: Object.freeze({ maxLength: 12, characters: 'numeric' }),
  }),
  GMN: Object.freeze({ title: 'Global Model Number', ais: ['8013'], section: '3.9.13', check: 'pair', maxLength: 25 }),
  HIDRI: Object.freeze({ title: 'Highly Individualised Device Registration Identifier', ais: ['8014'], section: '3.9.14', check: 'pair', maxLength: 25 }),
});

function definitionFor(key) {
  if (typeof key !== 'string' || !Object.hasOwn(GS1_KEYS, key)) {
    throw new Gs1CheckError('UNKNOWN_FORMAT', `Unknown key "${key}"; expected one of ${Object.keys(GS1_KEYS).join(', ')}`);
  }
  return GS1_KEYS[key];
}

function requireNonEmptyString(value, what) {
  if (typeof value !== 'string') throw new Gs1CheckError('NOT_A_STRING', `${what} must be a string`);
  if (value.length === 0) throw new Gs1CheckError('EMPTY', `${what} must not be empty`);
}

function requireDigitsAt(value, from, to, what) {
  for (let i = from; i < to; i++) {
    const c = value.charCodeAt(i);
    if (c < 48 || c > 57) {
      throw new Gs1CheckError('NOT_NUMERIC', `${what} must contain only the digits 0 to 9; found "${value[i]}" at position ${i}`, i);
    }
  }
}

function requireAi82At(value, from, to, what) {
  for (let i = from; i < to; i++) {
    if (AI_ENCODABLE_CHARACTERS.indexOf(value[i]) === -1) {
      throw new Gs1CheckError('INVALID_CHARACTER', `${what} contains a character outside the GS1 AI encodable character set at position ${i}`, i);
    }
  }
}

/**
 * Validate the serial component that starts at `offset` inside `whole`,
 * so that reported positions refer to the whole string the caller passed.
 */
function requireSerial(def, key, whole, offset) {
  const length = whole.length - offset;
  if (length === 0) return;
  if (!def.serial) {
    throw new Gs1CheckError('BAD_LENGTH', `${key} has no serial component`);
  }
  if (length > def.serial.maxLength) {
    throw new Gs1CheckError('BAD_LENGTH', `${key} serial component must be at most ${def.serial.maxLength} characters long; got ${length}`);
  }
  if (def.serial.characters === 'numeric') requireDigitsAt(whole, offset, whole.length, `${key} serial component`);
  else requireAi82At(whole, offset, whole.length, `${key} serial component`);
}

/**
 * @typedef {object} Gs1KeyParts
 * @property {string} key Preset name, for example "GRAI".
 * @property {'digit'|'pair'} check
 * @property {string} data The part the check is calculated over.
 * @property {string} checkValue The check digit or check character pair found in the value.
 * @property {number} checkPosition Zero-based index of the first check character in the value.
 * @property {string} serial Serial component after the check digit ("" when absent).
 */

/**
 * Split a complete key into the data the check covers, the check itself and
 * any serial component, validating length and characters on the way.
 * @param {string} key Preset name from `GS1_KEYS`.
 * @param {string} value Complete key including its check digit or pair.
 * @returns {Gs1KeyParts}
 */
export function splitKey(key, value) {
  const def = definitionFor(key);
  requireNonEmptyString(value, 'value');
  if (def.check === 'pair') {
    requireAi82At(value, 0, value.length, key);
    if (value.length < 3 || value.length > def.maxLength) {
      throw new Gs1CheckError('BAD_LENGTH', `${key} must be 3 to ${def.maxLength} characters long including the check character pair; got ${value.length}`);
    }
    return {
      key,
      check: 'pair',
      data: value.slice(0, -2),
      checkValue: value.slice(-2),
      checkPosition: value.length - 2,
      serial: '',
    };
  }
  const fixed = def.dataLength + 1;
  requireDigitsAt(value, 0, Math.min(value.length, fixed), key);
  if (value.length < fixed || (!def.serial && value.length !== fixed)) {
    const expected = def.serial
      ? `${fixed} digits, optionally followed by a serial component of up to ${def.serial.maxLength} characters`
      : `exactly ${fixed} digits`;
    throw new Gs1CheckError('BAD_LENGTH', `${key} must be ${expected}; got ${value.length} characters`);
  }
  requireSerial(def, key, value, fixed);
  return {
    key,
    check: 'digit',
    data: value.slice(0, def.dataLength),
    checkValue: value[def.dataLength],
    checkPosition: def.dataLength,
    serial: value.slice(fixed),
  };
}

/**
 * Calculate the check digit or check character pair for a key.
 * @param {string} key Preset name from `GS1_KEYS`.
 * @param {string} data The key without its check digit or pair, and without any serial component.
 * @returns {string} The check digit (7.9.1) or the check character pair (7.9.5).
 */
export function keyCheck(key, data) {
  const def = definitionFor(key);
  requireNonEmptyString(data, 'data');
  if (def.check === 'pair') {
    requireAi82At(data, 0, data.length, key);
    if (data.length > def.maxLength - 2) {
      throw new Gs1CheckError('BAD_LENGTH', `${key} must be at most ${def.maxLength - 2} characters long before the check character pair; got ${data.length}`);
    }
    return checkCharacterPair(data);
  }
  requireDigitsAt(data, 0, data.length, key);
  if (data.length !== def.dataLength) {
    throw new Gs1CheckError('BAD_LENGTH', `${key} must have exactly ${def.dataLength} digits before the check digit; got ${data.length}`);
  }
  return checkDigit(data);
}

/**
 * Build a complete key by inserting the calculated check digit or pair.
 * @param {string} key Preset name from `GS1_KEYS`.
 * @param {string} data The key without its check digit or pair, and without any serial component.
 * @param {string} [serial] Optional serial component (GRAI, GDTI and GCN only), appended after the check digit.
 * @returns {string}
 */
export function completeKey(key, data, serial = '') {
  const def = definitionFor(key);
  const check = keyCheck(key, data);
  if (typeof serial !== 'string') throw new Gs1CheckError('NOT_A_STRING', 'serial must be a string');
  const whole = data + check + serial;
  if (def.check === 'digit') requireSerial(def, key, whole, data.length + 1);
  else if (serial.length > 0) throw new Gs1CheckError('BAD_LENGTH', `${key} has no serial component`);
  return whole;
}

/**
 * Verify the check digit or check character pair of a complete key.
 * Throws `Gs1CheckError` when the value does not have the structure of the
 * key; returns false when the structure is right but the check is wrong.
 * @param {string} key Preset name from `GS1_KEYS`.
 * @param {string} value Complete key.
 * @returns {boolean}
 */
export function verifyKey(key, value) {
  const parts = splitKey(key, value);
  return keyCheck(key, parts.data) === parts.checkValue;
}
