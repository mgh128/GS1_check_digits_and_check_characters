// worker.js
// Start it as a module worker: new Worker('worker.js', { type: 'module' })
import { Gs1CheckError } from '../../js/gs1-check.js';
import { verifyKey } from '../../js/gs1-keys.js';

self.onmessage = ({ data: { key, values } }) => {
  const total = values.length;
  const results = new Array(total);
  for (let i = 0; i < total; i++) {
    try {
      results[i] = { value: values[i], valid: verifyKey(key, values[i]) };
    } catch (e) {
      if (!(e instanceof Gs1CheckError)) throw e;
      results[i] = { value: values[i], valid: false, error: e.code, position: e.position };
    }
    const processed = i + 1;
    if (processed % 5000 === 0 || processed === total) {
      self.postMessage({ type: 'PROGRESS', processed, total, percent: Math.round((processed / total) * 100) });
    }
  }
  self.postMessage({ type: 'DONE', results });
};
