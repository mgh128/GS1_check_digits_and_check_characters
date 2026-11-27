/**
 * GS1 check digit and check character calculations, exactly as defined in
 * section 7.9 of the GS1 General Specifications (checked against Release 26.0).
 *
 * Plain ES module with no dependencies. Every input and output is a string,
 * because leading zeros are significant and an 18-digit key does not fit
 * safely in a JavaScript number. Inputs are never normalised: spaces,
 * brackets and AI prefixes are rejected, not stripped.
 *
 * Each calculation has an `explain...` twin that returns a trace of every
 * intermediate value, mirroring the worked examples in section 7.9.
 *
 * @module gs1-check
 * @license Apache-2.0
 */

/** GS1 General Specifications release this module was checked against. */
export const GENSPECS_RELEASE = '26.0';

/* ------------------------------------------------------------------ */
/* Tables published in section 7.9                                    */
/* ------------------------------------------------------------------ */

/**
 * Weighted products for digits 0 to 9 under each weighting factor
 * (section 7.9.2, Tables 7-10 to 7-13). Index = digit.
 */
export const WEIGHTED_PRODUCTS = Object.freeze({
  '2-': Object.freeze([0, 2, 4, 6, 8, 9, 1, 3, 5, 7]), // Table 7-10
  '3': Object.freeze([0, 3, 6, 9, 2, 5, 8, 1, 4, 7]), // Table 7-11
  '5+': Object.freeze([0, 5, 1, 6, 2, 7, 3, 8, 4, 9]), // Table 7-12
  '5-': Object.freeze([0, 5, 9, 4, 8, 3, 7, 2, 6, 1]), // Table 7-13
});

/** Weighting factors assigned to positions 1 to 4 (section 7.9.3, Table 7-14). */
export const PRICE_WEIGHT_FACTORS_4 = Object.freeze(['2-', '2-', '3', '5-']);

/** Weighting factors assigned to positions 1 to 5 (section 7.9.4, Table 7-16). */
export const PRICE_WEIGHT_FACTORS_5 = Object.freeze(['5+', '2-', '5-', '5+', '2-']);

/**
 * GS1 AI encodable character set in assigned-value order
 * (section 7.9.5, Table 7-18). Index = assigned value, 0 to 81.
 */
export const AI_ENCODABLE_CHARACTERS =
  '!"%&\'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';

/**
 * Check character set in assigned-value order (section 7.9.5, Table 7-19).
 * Index = assigned value, 0 to 31. Omits 0, O, 1 and I.
 */
export const CHECK_CHARACTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Prime weights for the check character pair (section 7.9.5, step 2).
 * Index 0 is the weight of the rightmost data character.
 */
export const PRIME_WEIGHTS = Object.freeze([
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83,
]);

/**
 * Longest data string that can take a check character pair: GMN (AI 8013)
 * and HIDRI (AI 8014) are at most 25 characters including the pair.
 */
export const MAX_CHECK_CHARACTER_DATA_LENGTH = PRIME_WEIGHTS.length;

/**
 * Number of data digits (without the check digit) for each row of
 * Table 7-8 in section 7.9.1.
 */
export const CHECK_DIGIT_FORMATS = Object.freeze({
  'GTIN-8': 7,
  'GTIN-12': 11,
  'GTIN-13': 12,
  'GTIN-14': 13,
  '17 digits': 16,
  '18 digits': 17,
});

/* ------------------------------------------------------------------ */
/* Errors and validation                                              */
/* ------------------------------------------------------------------ */

/**
 * Thrown for any invalid input.
 * `code` is one of NOT_A_STRING, EMPTY, NOT_NUMERIC, BAD_LENGTH,
 * INVALID_CHARACTER, UNKNOWN_FORMAT. `position` is the zero-based index of
 * the first offending character, or null when it does not apply.
 */
export class Gs1CheckError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {number|null} [position]
   */
  constructor(code, message, position = null) {
    super(message);
    this.name = 'Gs1CheckError';
    this.code = code;
    this.position = position;
  }
}

function requireString(value, what) {
  if (typeof value !== 'string') {
    throw new Gs1CheckError('NOT_A_STRING', `${what} must be a string`);
  }
  if (value.length === 0) {
    throw new Gs1CheckError('EMPTY', `${what} must not be empty`);
  }
}

function requireDigits(value, what) {
  requireString(value, what);
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c < 48 || c > 57) {
      throw new Gs1CheckError(
        'NOT_NUMERIC',
        `${what} must contain only the digits 0 to 9; found "${value[i]}" at position ${i}`,
        i,
      );
    }
  }
}

function requireLength(value, expected, what) {
  if (value.length !== expected) {
    throw new Gs1CheckError(
      'BAD_LENGTH',
      `${what} must be exactly ${expected} characters long; got ${value.length}`,
    );
  }
}

function dataLengthForFormat(format) {
  if (!Object.hasOwn(CHECK_DIGIT_FORMATS, format)) {
    throw new Gs1CheckError(
      'UNKNOWN_FORMAT',
      `Unknown format "${format}"; expected one of ${Object.keys(CHECK_DIGIT_FORMATS).join(', ')}`,
    );
  }
  return CHECK_DIGIT_FORMATS[format];
}

/* ------------------------------------------------------------------ */
/* 7.9.1 Standard check digit                                         */
/* ------------------------------------------------------------------ */

/**
 * @typedef {object} CheckDigitTrace
 * @property {'7.9.1'} section
 * @property {string} input Digits without the check digit.
 * @property {{position:number, digit:number, multiplier:3|1, product:number}[]} steps
 *   One entry per digit, left to right; `position` is 1-based (N1, N2, ...).
 * @property {number} sum Sum of the products.
 * @property {number} nearestMultipleOfTen Nearest multiple of ten equal to or higher than the sum.
 * @property {string} checkDigit
 * @property {string} result Input followed by the check digit.
 */

/**
 * Trace of the standard check digit calculation (section 7.9.1, Tables 7-8 and 7-9).
 * @param {string} data Digits without the check digit.
 * @param {{format?: keyof typeof CHECK_DIGIT_FORMATS}} [options]
 *   `format` restricts the length to one row of Table 7-8.
 * @returns {CheckDigitTrace}
 */
export function explainCheckDigit(data, options = {}) {
  requireDigits(data, 'data');
  if (options.format !== undefined) {
    requireLength(data, dataLengthForFormat(options.format), `data for ${options.format}`);
  }
  const n = data.length;
  let sum = 0;
  const steps = [];
  for (let i = 0; i < n; i++) {
    const digit = data.charCodeAt(i) - 48;
    // The rightmost data digit is multiplied by 3, then 1, 3, 1 ... leftwards.
    const multiplier = (n - 1 - i) % 2 === 0 ? 3 : 1;
    const product = digit * multiplier;
    sum += product;
    steps.push({ position: i + 1, digit, multiplier, product });
  }
  const nearestMultipleOfTen = Math.ceil(sum / 10) * 10;
  const checkDigit = String(nearestMultipleOfTen - sum);
  return {
    section: '7.9.1',
    input: data,
    steps,
    sum,
    nearestMultipleOfTen,
    checkDigit,
    result: data + checkDigit,
  };
}

/**
 * Standard GS1 check digit (section 7.9.1).
 * @param {string} data Digits without the check digit.
 * @param {{format?: keyof typeof CHECK_DIGIT_FORMATS}} [options]
 * @returns {string} The check digit, "0" to "9".
 */
export function checkDigit(data, options) {
  return explainCheckDigit(data, options).checkDigit;
}

/**
 * Verify a complete number whose last digit is a standard check digit (section 7.9.1).
 * @param {string} full Complete number including its check digit.
 * @param {{format?: keyof typeof CHECK_DIGIT_FORMATS}} [options]
 * @returns {boolean}
 */
export function verifyCheckDigit(full, options = {}) {
  requireDigits(full, 'full');
  if (options.format !== undefined) {
    requireLength(full, dataLengthForFormat(options.format) + 1, `full ${options.format}`);
  } else if (full.length < 2) {
    throw new Gs1CheckError('BAD_LENGTH', 'full must contain at least one data digit and a check digit');
  }
  return checkDigit(full.slice(0, -1)) === full.slice(-1);
}

/* ------------------------------------------------------------------ */
/* 7.9.2 Weighting factors                                            */
/* ------------------------------------------------------------------ */

/**
 * Weighted product of one digit (section 7.9.2, Tables 7-10 to 7-13).
 * @param {'2-'|'3'|'5+'|'5-'} factor
 * @param {string|number} digit A single digit, 0 to 9.
 * @returns {number}
 */
export function weightedProduct(factor, digit) {
  if (!Object.hasOwn(WEIGHTED_PRODUCTS, factor)) {
    throw new Gs1CheckError('UNKNOWN_FORMAT', `Unknown weighting factor "${factor}"; expected 2-, 3, 5+ or 5-`);
  }
  const d = typeof digit === 'number' ? digit : /^[0-9]$/.test(digit) ? Number(digit) : NaN;
  if (!Number.isInteger(d) || d < 0 || d > 9) {
    throw new Gs1CheckError('NOT_NUMERIC', 'digit must be a single digit 0 to 9');
  }
  return WEIGHTED_PRODUCTS[factor][d];
}

function priceWeightSteps(field, factors) {
  requireDigits(field, 'field');
  requireLength(field, factors.length, 'field');
  let sum = 0;
  const steps = [];
  for (let i = 0; i < field.length; i++) {
    const digit = field.charCodeAt(i) - 48;
    const factor = factors[i];
    const product = WEIGHTED_PRODUCTS[factor][digit];
    sum += product;
    steps.push({ position: i + 1, digit, factor, weightedProduct: product });
  }
  return { steps, sum };
}

/* ------------------------------------------------------------------ */
/* 7.9.3 Four-digit price/weight field                                */
/* ------------------------------------------------------------------ */

/**
 * @typedef {object} PriceWeight4Trace
 * @property {'7.9.3'} section
 * @property {string} input
 * @property {{position:number, digit:number, factor:string, weightedProduct:number}[]} steps
 * @property {number} sum Step 2: sum of the weighted products.
 * @property {number} sumTimesThree Step 3: the sum multiplied by 3.
 * @property {string} checkDigit Units digit of `sumTimesThree`.
 */

/**
 * Trace of the four-digit price/weight check digit (section 7.9.3, Tables 7-14 and 7-15).
 * @param {string} field Exactly four digits.
 * @returns {PriceWeight4Trace}
 */
export function explainPriceWeightCheckDigit4(field) {
  const { steps, sum } = priceWeightSteps(field, PRICE_WEIGHT_FACTORS_4);
  const sumTimesThree = sum * 3;
  return {
    section: '7.9.3',
    input: field,
    steps,
    sum,
    sumTimesThree,
    checkDigit: String(sumTimesThree % 10),
  };
}

/**
 * Check digit for a four-digit price/weight field (section 7.9.3).
 * Section 2.1 calls this the price verifier digit or measure verifier digit.
 * @param {string} field Exactly four digits.
 * @returns {string} The check digit, "0" to "9".
 */
export function priceWeightCheckDigit4(field) {
  return explainPriceWeightCheckDigit4(field).checkDigit;
}

/* ------------------------------------------------------------------ */
/* 7.9.4 Five-digit price/weight field                                */
/* ------------------------------------------------------------------ */

/**
 * @typedef {object} PriceWeight5Trace
 * @property {'7.9.4'} section
 * @property {string} input
 * @property {{position:number, digit:number, factor:string, weightedProduct:number}[]} steps
 * @property {number} sum Step 2: sum of the weighted products.
 * @property {number} nearestMultipleOfTen Nearest multiple of ten equal to or higher than the sum.
 * @property {number} difference Step 3: `nearestMultipleOfTen - sum`.
 * @property {'5-'} reverseLookupFactor Step 4: table in which `difference` is looked up as a weighted product.
 * @property {string} checkDigit Digit whose 5- weighted product equals `difference`.
 */

/**
 * Trace of the five-digit price/weight check digit (section 7.9.4, Tables 7-16 and 7-17).
 * @param {string} field Exactly five digits.
 * @returns {PriceWeight5Trace}
 */
export function explainPriceWeightCheckDigit5(field) {
  const { steps, sum } = priceWeightSteps(field, PRICE_WEIGHT_FACTORS_5);
  const nearestMultipleOfTen = Math.ceil(sum / 10) * 10;
  const difference = nearestMultipleOfTen - sum;
  // Step 4: find the difference in the weighted product row of the 5- table
  // (Table 7-13); the check digit is the digit heading that column.
  const checkDigit = String(WEIGHTED_PRODUCTS['5-'].indexOf(difference));
  return {
    section: '7.9.4',
    input: field,
    steps,
    sum,
    nearestMultipleOfTen,
    difference,
    reverseLookupFactor: '5-',
    checkDigit,
  };
}

/**
 * Check digit for a five-digit price/weight field (section 7.9.4).
 * Section 2.1 calls this the price verifier digit or measure verifier digit.
 * @param {string} field Exactly five digits.
 * @returns {string} The check digit, "0" to "9".
 */
export function priceWeightCheckDigit5(field) {
  return explainPriceWeightCheckDigit5(field).checkDigit;
}

/**
 * Verify a price/weight check digit, choosing 7.9.3 or 7.9.4 by field length.
 * @param {string} field Four or five digits (the price or weight field only).
 * @param {string} digit The check digit to verify.
 * @returns {boolean}
 */
export function verifyPriceWeightCheckDigit(field, digit) {
  requireDigits(field, 'field');
  requireDigits(digit, 'digit');
  requireLength(digit, 1, 'digit');
  if (field.length === 4) return priceWeightCheckDigit4(field) === digit;
  if (field.length === 5) return priceWeightCheckDigit5(field) === digit;
  throw new Gs1CheckError('BAD_LENGTH', `field must be 4 or 5 digits long; got ${field.length}`);
}

/* ------------------------------------------------------------------ */
/* 7.9.5 Check character pair                                         */
/* ------------------------------------------------------------------ */

function requireAiEncodable(value, what) {
  requireString(value, what);
  for (let i = 0; i < value.length; i++) {
    if (AI_ENCODABLE_CHARACTERS.indexOf(value[i]) === -1) {
      throw new Gs1CheckError(
        'INVALID_CHARACTER',
        `${what} contains a character outside the GS1 AI encodable character set at position ${i}`,
        i,
      );
    }
  }
}

/**
 * @typedef {object} CheckCharacterPairTrace
 * @property {'7.9.5'} section
 * @property {string} input Data characters without the check character pair.
 * @property {{position:number, character:string, value:number, weight:number, product:number}[]} steps
 *   One entry per character, left to right; `position` is 1-based (P1, P2, ...).
 * @property {number} sum Step 4: sum of the products.
 * @property {number} checkValue Step 5: `sum` modulo 1021.
 * @property {number} c1 Step 7: integer part of `checkValue / 32`.
 * @property {number} c2 Step 7: `checkValue` modulo 32.
 * @property {string} checkCharacters The two check characters (Table 7-19).
 * @property {string} result Input followed by the check character pair.
 */

/**
 * Trace of the check character pair calculation (section 7.9.5, Figure 7-15).
 * @param {string} data 1 to 23 characters from the GS1 AI encodable character set.
 * @returns {CheckCharacterPairTrace}
 */
export function explainCheckCharacterPair(data) {
  requireAiEncodable(data, 'data');
  const n = data.length;
  if (n > MAX_CHECK_CHARACTER_DATA_LENGTH) {
    throw new Gs1CheckError(
      'BAD_LENGTH',
      `data must be at most ${MAX_CHECK_CHARACTER_DATA_LENGTH} characters long; got ${n}`,
    );
  }
  let sum = 0;
  const steps = [];
  for (let i = 0; i < n; i++) {
    const character = data[i];
    const value = AI_ENCODABLE_CHARACTERS.indexOf(character);
    // The rightmost data character has weight 2, then 3, 5, 7 ... leftwards.
    const weight = PRIME_WEIGHTS[n - 1 - i];
    const product = value * weight;
    sum += product;
    steps.push({ position: i + 1, character, value, weight, product });
  }
  const checkValue = sum % 1021;
  const c1 = Math.floor(checkValue / 32);
  const c2 = checkValue % 32;
  const checkCharacters = CHECK_CHARACTERS[c1] + CHECK_CHARACTERS[c2];
  return {
    section: '7.9.5',
    input: data,
    steps,
    sum,
    checkValue,
    c1,
    c2,
    checkCharacters,
    result: data + checkCharacters,
  };
}

/**
 * Check character pair for alphanumeric keys such as GMN and HIDRI (section 7.9.5).
 * @param {string} data 1 to 23 characters from the GS1 AI encodable character set.
 * @returns {string} The two check characters.
 */
export function checkCharacterPair(data) {
  return explainCheckCharacterPair(data).checkCharacters;
}

/**
 * Verify a complete key whose last two characters are a check character pair (section 7.9.5).
 * @param {string} full 3 to 25 characters including the pair.
 * @returns {boolean}
 */
export function verifyCheckCharacterPair(full) {
  requireAiEncodable(full, 'full');
  if (full.length < 3 || full.length > MAX_CHECK_CHARACTER_DATA_LENGTH + 2) {
    throw new Gs1CheckError(
      'BAD_LENGTH',
      `full must be 3 to ${MAX_CHECK_CHARACTER_DATA_LENGTH + 2} characters long; got ${full.length}`,
    );
  }
  return checkCharacterPair(full.slice(0, -2)) === full.slice(-2);
}
