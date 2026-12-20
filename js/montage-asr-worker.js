/* BE+ sous-titres locaux. Seul du PCM est transmis à ce Worker sur l'appareil.
 * API : https://huggingface.co/docs/transformers.js/v3.8.1/en/api/pipelines
 * Sources : https://github.com/huggingface/transformers.js/tree/3.8.1 (Apache-2.0)
 * Modèle multilingue : https://huggingface.co/Xenova/whisper-tiny (Apache-2.0).
 */
const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
const MODEL = 'Xenova/whisper-tiny';
const REVISION = '5332fcc35e32a33b86612b9a57a89be7906102b1';
const WEIGHTS = 'https://huggingface.co/' + MODEL + '/resolve/' + REVISION + '/';
const baseFetch = self.fetch.bind(self);
// Laisser la bibliothèque lire uniquement ses ressources publiques et épinglées.
self.fetch = (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  const isAsset = request.url.startsWith(CDN) || request.url.startsWith(WEIGHTS);
  if (!isAsset || (request.method !== 'GET' && request.method !== 'HEAD') || url.search || url.hash) {
    return Promise.reject(new Error('Ressource de transcription non autorisée.'));
  }
  return baseFetch(request, { credentials: 'omit', referrerPolicy: 'no-referrer' });
};
let started = false;
self.onmessage = async ({ data }) => {
  if (started || !(data && data.audio instanceof Float32Array) || !data.audio.length || data.audio.length > 16000 * 600) return;
  started = true;
  try {
    self.postMessage({ type: 'model' });
    const { env, pipeline } = await import(CDN + 'transformers.min.js');
    env.allowLocalModels = false;
    env.useBrowserCache = true;
    env.backends.onnx.wasm.wasmPaths = CDN;
    env.backends.onnx.wasm.numThreads = 1;
    env.backends.onnx.wasm.proxy = false;
    const sizes = new Map();
    const transcribe = await pipeline('automatic-speech-recognition', MODEL, {
      revision: REVISION, device: 'wasm', dtype: 'q8',
      progress_callback: (item) => {
        if (item.status !== 'progress' || !item.file || !item.total) return;
        sizes.set(item.file, [item.loaded, item.total]);
        const values = Array.from(sizes.values());
        const total = values.reduce((n, item) => n + item[1], 0);
        const ratio = values.reduce((n, item) => n + item[0], 0) / total;
        self.postMessage({ type: 'model', percent: Math.min(99, Math.max(0, Math.round(100 * ratio))) });
      }
    });
    self.postMessage({ type: 'recognize' });
    const options = { language: 'french', task: 'transcribe', chunk_length_s: 25, stride_length_s: 4 };
    let result;
    try {
      result = await transcribe(data.audio, { ...options, return_timestamps: 'word' });
    } catch (alignmentError) {
      // Certains moteurs ONNX ne fournissent pas l'attention nécessaire aux horodatages par mot.
      result = await transcribe(data.audio, { ...options, return_timestamps: true });
    }
    self.postMessage({ type: 'result', chunks: Array.isArray(result.chunks) ? result.chunks : [] });
  } catch (e) {
    // Ne jamais relayer d'URL, de média ou de données d'administration.
    self.postMessage({ type: 'error' });
  }
};
