/** Backend that runs the plain JavaScript module. */
import * as gs1 from '../../../js/gs1-check.js';

export default {
  id: 'js',
  init: () => Promise.resolve(),
  checkDigit: gs1.checkDigit,
  priceWeightCheckDigit4: gs1.priceWeightCheckDigit4,
  priceWeightCheckDigit5: gs1.priceWeightCheckDigit5,
  checkCharacterPair: gs1.checkCharacterPair,
};
