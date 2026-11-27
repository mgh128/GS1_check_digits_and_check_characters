/** Backend that runs the WebAssembly module through its wrapper. */
import * as gs1 from '../../../wasm/gs1-check-wasm.js';
import wasmUrl from '../../../wasm/gs1-check.wasm?url';

let loading = null;

export default {
  id: 'wasm',
  /** Fetch and instantiate the module the first time it is needed. */
  init() {
    if (!loading) {
      loading = gs1.init(wasmUrl).catch((e) => {
        loading = null;
        throw e;
      });
    }
    return loading;
  },
  checkDigit: gs1.checkDigit,
  priceWeightCheckDigit4: gs1.priceWeightCheckDigit4,
  priceWeightCheckDigit5: gs1.priceWeightCheckDigit5,
  checkCharacterPair: gs1.checkCharacterPair,
};
