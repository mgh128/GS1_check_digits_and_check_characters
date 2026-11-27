// A page that uses the WebAssembly wrapper has three states.
// Controls stay disabled until the module is ready, so nothing can call it early.
import * as gs1 from '../../wasm/gs1-check-wasm.js';

const input = document.getElementById('value');
const status = document.getElementById('status');

let state = 'LOADING';
input.disabled = true;
status.textContent = 'Loading…';

gs1.init().then(
  () => { state = 'READY'; input.disabled = false; status.textContent = ''; },
  (error) => { state = 'ERROR'; status.textContent = `Could not load the calculator: ${error.message}`; },
);

input.addEventListener('input', () => {
  if (state !== 'READY' || input.value === '') return;
  try {
    status.textContent = `Check digit ${gs1.checkDigit(input.value)}`;
  } catch (e) {
    if (!(e instanceof gs1.Gs1CheckError)) throw e;
    status.textContent = e.code;
  }
});
