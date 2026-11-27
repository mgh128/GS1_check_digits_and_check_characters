// wasm-wrapper.mjs
// node wasm-wrapper.mjs
// The WebAssembly module behind the same function names as the engine.
import { readFile } from 'node:fs/promises';
import * as gs1 from '../../wasm/gs1-check-wasm.js';

// In a browser, `await gs1.init()` fetches gs1-check.wasm from next to the
// wrapper. Node has no fetch for local files, so pass the bytes.
await gs1.init(await readFile(new URL('../../wasm/gs1-check.wasm', import.meta.url)));

console.log(gs1.checkDigit('37610425002123456'));               // 9
console.log(gs1.priceWeightCheckDigit5('14685'));               // 6
console.log(gs1.checkCharacterPair('1987654Ad4X4bL5ttr2310c')); // 2K

try {
  gs1.checkDigit('12a4');
} catch (e) {
  console.log(e instanceof gs1.Gs1CheckError, e.code, e.position); // true NOT_NUMERIC 2
}
