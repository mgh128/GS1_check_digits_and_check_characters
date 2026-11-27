/**
 * Wrapper around `gs1-check.wasm` that exposes the same functions, with the
 * same names and the same error behaviour, as the plain JavaScript module
 * `js/gs1-check.js`. Call `await init()` once before using anything else.
 *
 * The calculations run inside the WebAssembly module. This file only moves
 * strings in and results out; see `demo/index.html` for the same steps done
 * by hand.
 *
 * @module gs1-check-wasm
 * @license Apache-2.0
 */

import { Gs1CheckError, CHECK_DIGIT_FORMATS } from '../js/gs1-check.js';

export { Gs1CheckError, CHECK_DIGIT_FORMATS };

/** @type {WebAssembly.Exports | null} */
let wasm = null;
let inputAddress = 0;
let inputCapacity = 0;

/**
 * Load and instantiate the WebAssembly module. Safe to call more than once.
 * @param {string | URL | Response | Promise<Response> | BufferSource | WebAssembly.Module} [source]
 *   Where to get the module. Defaults to `gs1-check.wasm` next to this file.
 *   Pass the bytes directly in environments without `fetch` for local files.
 * @returns {Promise<void>}
 */
export async function init(source = new URL('./gs1-check.wasm', import.meta.url)) {
  if (wasm) return;
  let instance;
  if (source instanceof WebAssembly.Module) {
    instance = await WebAssembly.instantiate(source, {});
  } else if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
    ({ instance } = await WebAssembly.instantiate(source, {}));
  } else {
    const response = await (typeof source === 'string' || source instanceof URL ? fetch(source) : source);
    if (!response.ok) {
      throw new Error(`Could not load gs1-check.wasm: HTTP ${response.status}`);
    }
    const contentType = response.headers.get('Content-Type') ?? '';
    if (typeof WebAssembly.instantiateStreaming === 'function' && contentType.startsWith('application/wasm')) {
      ({ instance } = await WebAssembly.instantiateStreaming(response, {}));
    } else {
      // Servers that do not send application/wasm cannot be streamed.
      ({ instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {}));
    }
  }
  wasm = instance.exports;
  inputAddress = wasm.input_ptr() >>> 0;
  inputCapacity = wasm.input_capacity() >>> 0;
}

/** True once `init()` has completed. */
export function isReady() {
  return wasm !== null;
}

const ERROR_CODES = [null, 'EMPTY', 'NOT_NUMERIC', 'BAD_LENGTH', 'INVALID_CHARACTER'];
const ERROR_MESSAGES = {
  EMPTY: (what) => `${what} must not be empty`,
  NOT_NUMERIC: (what, position) => `${what} must contain only the digits 0 to 9; found a different character at position ${position}`,
  BAD_LENGTH: (what) => `${what} has the wrong length for this calculation`,
  INVALID_CHARACTER: (what, position) => `${what} contains a character outside the GS1 AI encodable character set at position ${position}`,
};

function requireString(value, what) {
  if (!wasm) throw new Error('gs1-check-wasm: call and await init() first');
  if (typeof value !== 'string') throw new Gs1CheckError('NOT_A_STRING', `${what} must be a string`);
  if (value.length === 0) throw new Gs1CheckError('EMPTY', `${what} must not be empty`);
}

/**
 * Copy `value` into the module's input buffer as ASCII bytes, call the named
 * export with the length, and turn a negative result into a Gs1CheckError.
 */
function call(name, value, what) {
  requireString(value, what);
  if (value.length > inputCapacity) {
    throw new Gs1CheckError('BAD_LENGTH', `${what} must be at most ${inputCapacity} characters long for the WebAssembly module; got ${value.length}`);
  }
  // Take a fresh view on every call: the buffer is replaced if memory grows.
  const bytes = new Uint8Array(wasm.memory.buffer, inputAddress, inputCapacity);
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    // Anything outside ASCII becomes 0xFF, which the module rejects at this position.
    bytes[i] = code < 128 ? code : 0xff;
  }
  const result = wasm[name](value.length);
  if (result >= 0) return result;
  const encoded = -result;
  const code = ERROR_CODES[encoded & 7];
  const position = code === 'NOT_NUMERIC' || code === 'INVALID_CHARACTER' ? encoded >>> 3 : null;
  throw new Gs1CheckError(code, ERROR_MESSAGES[code](what, position), position);
}

function requireLength(value, expected, what) {
  if (value.length !== expected) {
    throw new Gs1CheckError('BAD_LENGTH', `${what} must be exactly ${expected} characters long; got ${value.length}`);
  }
}

function dataLengthForFormat(format) {
  if (!Object.hasOwn(CHECK_DIGIT_FORMATS, format)) {
    throw new Gs1CheckError('UNKNOWN_FORMAT', `Unknown format "${format}"; expected one of ${Object.keys(CHECK_DIGIT_FORMATS).join(', ')}`);
  }
  return CHECK_DIGIT_FORMATS[format];
}

/**
 * Standard GS1 check digit (section 7.9.1).
 * @param {string} data Digits without the check digit.
 * @param {{format?: keyof typeof CHECK_DIGIT_FORMATS}} [options]
 * @returns {string}
 */
export function checkDigit(data, options = {}) {
  const digit = call('check_digit', data, 'data');
  if (options.format !== undefined) {
    requireLength(data, dataLengthForFormat(options.format), `data for ${options.format}`);
  }
  return String(digit);
}

/**
 * Verify a complete number whose last digit is a standard check digit (section 7.9.1).
 * @param {string} full
 * @param {{format?: keyof typeof CHECK_DIGIT_FORMATS}} [options]
 * @returns {boolean}
 */
export function verifyCheckDigit(full, options = {}) {
  // Validates every character, including the check digit itself.
  call('check_digit', full, 'full');
  if (options.format !== undefined) {
    requireLength(full, dataLengthForFormat(options.format) + 1, `full ${options.format}`);
  } else if (full.length < 2) {
    throw new Gs1CheckError('BAD_LENGTH', 'full must contain at least one data digit and a check digit');
  }
  return checkDigit(full.slice(0, -1)) === full.slice(-1);
}

const FACTORS = ['2-', '3', '5+', '5-'];

/**
 * Weighted product of one digit (section 7.9.2).
 * @param {'2-'|'3'|'5+'|'5-'} factor
 * @param {string|number} digit
 * @returns {number}
 */
export function weightedProduct(factor, digit) {
  if (!wasm) throw new Error('gs1-check-wasm: call and await init() first');
  const f = FACTORS.indexOf(factor);
  if (f === -1) {
    throw new Gs1CheckError('UNKNOWN_FORMAT', `Unknown weighting factor "${factor}"; expected 2-, 3, 5+ or 5-`);
  }
  const d = typeof digit === 'number' ? digit : /^[0-9]$/.test(digit) ? Number(digit) : NaN;
  if (!Number.isInteger(d) || d < 0 || d > 9) {
    throw new Gs1CheckError('NOT_NUMERIC', 'digit must be a single digit 0 to 9');
  }
  return wasm.weighted_product(f, d);
}

/**
 * Check digit for a four-digit price/weight field (section 7.9.3).
 * @param {string} field
 * @returns {string}
 */
export function priceWeightCheckDigit4(field) {
  return String(call('price_weight_check_digit_4', field, 'field'));
}

/**
 * Check digit for a five-digit price/weight field (section 7.9.4).
 * @param {string} field
 * @returns {string}
 */
export function priceWeightCheckDigit5(field) {
  return String(call('price_weight_check_digit_5', field, 'field'));
}

/**
 * Verify a price/weight check digit, choosing 7.9.3 or 7.9.4 by field length.
 * @param {string} field
 * @param {string} digit
 * @returns {boolean}
 */
export function verifyPriceWeightCheckDigit(field, digit) {
  call('check_digit', field, 'field');
  call('check_digit', digit, 'digit');
  requireLength(digit, 1, 'digit');
  if (field.length === 4) return priceWeightCheckDigit4(field) === digit;
  if (field.length === 5) return priceWeightCheckDigit5(field) === digit;
  throw new Gs1CheckError('BAD_LENGTH', `field must be 4 or 5 digits long; got ${field.length}`);
}

/**
 * Check character pair for alphanumeric keys such as GMN and HIDRI (section 7.9.5).
 * @param {string} data
 * @returns {string}
 */
export function checkCharacterPair(data) {
  const packed = call('check_character_pair', data, 'data');
  return String.fromCharCode(packed >>> 8, packed & 0xff);
}

/**
 * Verify a complete key whose last two characters are a check character pair (section 7.9.5).
 * @param {string} full
 * @returns {boolean}
 */
export function verifyCheckCharacterPair(full) {
  requireString(full, 'full');
  // Validate every character first, in chunks the module accepts, so that an
  // invalid character is reported before a wrong length.
  for (let offset = 0; offset < full.length; offset += 23) {
    try {
      call('check_value', full.slice(offset, offset + 23), 'full');
    } catch (e) {
      if (e instanceof Gs1CheckError && e.position !== null) {
        throw new Gs1CheckError(e.code, ERROR_MESSAGES[e.code]('full', e.position + offset), e.position + offset);
      }
      throw e;
    }
  }
  if (full.length < 3 || full.length > 25) {
    throw new Gs1CheckError('BAD_LENGTH', `full must be 3 to 25 characters long; got ${full.length}`);
  }
  return checkCharacterPair(full.slice(0, -2)) === full.slice(-2);
}
