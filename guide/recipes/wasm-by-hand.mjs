// wasm-by-hand.mjs
// node wasm-by-hand.mjs
// The module's raw interface, with no wrapper: write bytes, call, read an integer.
import { readFile } from 'node:fs/promises';

const bytes = await readFile(new URL('../../wasm/gs1-check.wasm', import.meta.url));
const { instance } = await WebAssembly.instantiate(bytes, {}); // no imports
const wasm = instance.exports;

function run(name, text) {
  const ascii = new TextEncoder().encode(text);
  if (ascii.length > wasm.input_capacity()) throw new RangeError('input longer than the 4096-byte buffer');
  // Take a fresh view on every call: the buffer object is replaced if memory ever grows.
  new Uint8Array(wasm.memory.buffer, wasm.input_ptr(), ascii.length).set(ascii);
  return wasm[name](ascii.length);
}

/** A negative result is -(code + 8 * position). */
function decode(result) {
  if (result >= 0) return { ok: true, value: result };
  const n = -result;
  return { ok: false, code: ['', 'EMPTY', 'NOT_NUMERIC', 'BAD_LENGTH', 'INVALID_CHARACTER'][n % 8], position: Math.floor(n / 8) };
}

console.log(run('check_digit', '37610425002123456'));             // 9
console.log(run('price_weight_check_digit_4', '2875'));           // 9
console.log(run('check_value', '1987654Ad4X4bL5ttr2310c'));       // 17

const packed = run('check_character_pair', '1987654Ad4X4bL5ttr2310c');
console.log(String.fromCharCode(packed >> 8, packed & 255));      // 2K

console.log(run('check_digit', '12a4'), decode(run('check_digit', '12a4'))); // -18 { ok: false, code: 'NOT_NUMERIC', position: 2 }
console.log(wasm.weighted_product(3, 8));                          // 6  (factor 3 is "5-")
