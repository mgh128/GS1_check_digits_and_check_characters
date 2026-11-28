// Main thread: hand a batch to worker.js and keep the page responsive.
export function verifyInBackground(key, values, onProgress) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'PROGRESS') onProgress(data); // { processed, total, percent }
      if (data.type === 'DONE') { worker.terminate(); resolve(data.results); }
    };
    worker.onerror = (event) => { worker.terminate(); reject(new Error(event.message)); };
    worker.postMessage({ key, values });
  });
}

// const results = await verifyInBackground('GTIN-13', values, ({ percent }) => { bar.value = percent; });
