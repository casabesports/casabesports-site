/* BE+ sous-titres locaux. Seul du PCM est transmis à ce Worker sur l'appareil.
 * API : https://huggingface.co/docs/transformers.js/v3.8.1/en/api/pipelines
 * Sources : https://github.com/huggingface/transformers.js/tree/3.8.1 (Apache-2.0)
 * Modèle multilingue : https://huggingface.co/Xenova/whisper-base (Apache-2.0).
 */
const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
const MODEL = 'Xenova/whisper-base';
const REVISION = '64da57285918e20ea79ea5c88eed7197933abaa8';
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
    let lastReport = 0;
    const transcribe = await pipeline('automatic-speech-recognition', MODEL, {
      revision: REVISION, device: 'wasm', dtype: 'q8',
      progress_callback: (item) => {
        if (item.status !== 'progress' || !item.file || !Number.isFinite(item.loaded)) return;
        sizes.set(item.file, item.loaded);
        const now = Date.now();
        if (now - lastReport < 600) return;
        lastReport = now;
        const bytes = Array.from(sizes.values()).reduce((n, size) => n + size, 0);
        self.postMessage({ type: 'model', bytes });
      }
    });
    self.postMessage({ type: 'recognize' });
    const duration = data.audio.length / 16000;
    // Horodater les phrases directement. L'alignement par mot peut se bloquer
    // en boucle et placer tous les mots à la fin de la fenêtre de 30 secondes.
    const options = {
      language: 'french', task: 'transcribe', return_timestamps: true,
      no_repeat_ngram_size: 4, repetition_penalty: 1.08,
      max_new_tokens: Math.min(140, Math.max(24, Math.ceil(duration * 6 + 22))),
      chunk_length_s: 22, stride_length_s: 3
    };
    const result = await transcribe(data.audio, options);
    const chunks = [];
    for (const [i, cue] of (Array.isArray(result.chunks) ? result.chunks : []).entries()) {
      if (!cue || !Array.isArray(cue.timestamp) || typeof cue.text !== 'string') continue;
      const [from, end] = cue.timestamp;
      const next = result.chunks[i + 1]?.timestamp?.[0];
      if (!Number.isFinite(from) || from >= duration || !cue.text.trim()) continue;
      const to = Math.min(duration, Number.isFinite(end) ? end : Number.isFinite(next) && next > from ? next : duration);
      const start = Math.max(0, from, chunks.at(-1)?.timestamp[1] ?? 0);
      if (to > start) chunks.push({ timestamp: [start, to], text: cue.text });
    }
    self.postMessage({ type: 'result', chunks });
  } catch (e) {
    // Ne jamais relayer d'URL, de média ou de données d'administration.
    self.postMessage({ type: 'error' });
  }
};
