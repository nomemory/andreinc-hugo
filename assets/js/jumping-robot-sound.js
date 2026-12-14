const cues = new Set(['jump', 'landing', 'portal', 'hazard', 'exit']);
const maxCueDelay = 300;

export function createSound(base) {
  const assetBase = new URL(base, document.baseURI);
  const buffers = new Map();
  const voices = new Set();
  let context;
  let enabled = false;
  let run = 0;

  function load(cue) {
    if (!buffers.has(cue)) {
      const buffer = fetch(new URL(`sound/${cue}.wav`, assetBase))
        .then(response => {
          if (!response.ok) throw new Error(`Could not load ${cue} audio`);
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes))
        .catch(() => {
          buffers.delete(cue);
          return null;
        });
      buffers.set(cue, buffer);
    }

    return buffers.get(cue);
  }

  function resume() {
    return context.state === 'running' ? Promise.resolve() : context.resume().catch(() => {});
  }

  function stop() {
    // Invalidate queued cues as well as sounds already playing.
    run += 1;
    for (const voice of voices) {
      voice.stop();
      voice.disconnect();
    }
    voices.clear();
  }

  function setEnabled(on) {
    enabled = on;
    if (!on) {
      stop();
      return;
    }

    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return;
    try {
      context ??= new Audio();
    } catch {
      return;
    }

    // Called in the toggle gesture so mobile browsers can unlock audio.
    resume();
    for (const cue of cues) load(cue);
  }

  async function play(cue) {
    if (!enabled || !context || !cues.has(cue)) return;

    const currentRun = run;
    const started = performance.now();
    const [buffer] = await Promise.all([load(cue), resume()]);
    // Skip a cue if playback unlocked too late to match the action.
    if (!buffer || currentRun !== run || context.state !== 'running' || performance.now() - started > maxCueDelay) return;

    const voice = context.createBufferSource();
    voice.buffer = buffer;
    voice.connect(context.destination);
    voice.addEventListener('ended', () => {
      voices.delete(voice);
      voice.disconnect();
    }, { once: true });

    try {
      voice.start();
      voices.add(voice);
    } catch {
      voice.disconnect();
    }
  }

  return { setEnabled, play, stop };
}
