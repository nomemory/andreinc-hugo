import { lines } from './audio/lines.js';

function noiseBuffer(ctx, seconds) {
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noise;
}

function band(ctx, source, output, frequency, level, q = 1) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(output);
  return gain.gain;
}

// Independent gusts at the listener's ears and a low moan through the glass.
function wind(ctx, output) {
  const noise = noiseBuffer(ctx, 11);
  for (const [frequency, level, speed, side, q] of [
    [94, .17, .053, -.35, 1.4], [212, .085, .083, .48, 1],
    [310, .048, .031, -.55, 11], [2100, .014, .19, -.77, .9],
    [3270, .009, .123, .74, 1.1],
  ]) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const pan = ctx.createStereoPanner();
    pan.pan.value = side;
    pan.connect(output);
    const volume = band(ctx, source, pan, frequency, level, q);
    const breeze = ctx.createOscillator();
    breeze.frequency.value = speed;
    const depth = ctx.createGain();
    depth.gain.value = level * .78;
    breeze.connect(depth).connect(volume);
    breeze.start();
    source.start(0, Math.random() * 10);
  }
  return noise;
}

// Short splinters followed by a hollow wooden snap, or a soft exhalation
// over one shoulder. Positive Z puts the sound behind the listener.
function disturbance(ctx, output, noise, breath) {
  const pan = ctx.createPanner();
  pan.panningModel = 'HRTF';
  const side = Math.random() < .5 ? -1 : 1;
  const now = ctx.currentTime;
  pan.positionX.value = side * (breath ? .8 : 3 + Math.random() * 3);
  pan.positionZ.value = breath ? 1.3 : Math.random() * 6 - 2;
  pan.connect(output);
  const source = ctx.createBufferSource();
  source.buffer = noise;
  function burst(hz, amplitude, q, delay, attack, decay) {
    const volume = band(ctx, source, pan, hz, 0, q);
    const t = now + delay;
    volume.setValueAtTime(0, t);
    volume.linearRampToValueAtTime(amplitude, t + attack);
    volume.exponentialRampToValueAtTime(.00001, t + attack + decay);
  }
  if (breath) {
    pan.positionZ.linearRampToValueAtTime(.48, now + 1.2);
    burst(1450, .045, 1.8, 0, .29, .55);
    burst(720, .125, 2.4, .58, .34, 1.45);
    burst(2800, .035, 1.4, .62, .39, 1.18);
  } else {
    const snap = 450 + Math.random() * 400;
    burst(2800, .15, 1, 0, .002, .065);
    burst(snap, .85, 6, .043, .003, .21);
    burst(1640, .48, 1.8, .044, .002, .086);
    burst(3200, .09, 1, .14, .022, .43);
  }
  source.onended = () => pan.disconnect();
  source.start(now, Math.random() * 8, breath ? 2.45 : .65);
}

// A short call stays on its branch when the visitor turns. Vary pulse spacing,
// pitch bends and the amount of dry wing noise on each repetition.
function call(ctx, output, camera, bird) {
  const rand = Math.random, tau = Math.PI * 2;
  const angle = rand() * tau, distance = bird ? 6 + rand() * 6 : 2 + rand() * 4;
  const point = camera.position.clone();
  point.x += distance * Math.cos(angle);
  point.z += distance * Math.sin(angle);
  point.y += bird ? 4 + rand() * 5 : rand() * 2 - 1.4;
  const pan = ctx.createPanner();
  pan.panningModel = 'HRTF';
  pan.refDistance = bird ? 5 : 2;
  pan.connect(output);
  const rate = ctx.sampleRate, buffer = ctx.createBuffer(1, rate * 3, rate);
  const samples = buffer.getChannelData(0);
  const rattle = !bird && rand() < .35;
  const pitch = bird ? 390 + rand() * 520 : 2700 + rand() * 1800;
  const count = bird ? 2 + Math.floor(rand() * 2) : 6 + Math.floor(rand() * 12);
  let start = 0;
  for (let i = 0; i < count; i++) {
    const length = bird ? .24 + rand() * .37 : rattle ? .014 : .025 + rand() * .014;
    const hz = pitch * (bird ? [1, .77, .68][i] : .97 + rand() * .06);
    const volume = (bird ? .043 : .019) * (.55 + .45 * rand());
    let phase = 0;
    for (let j = 0; j < length * rate; j++) {
      const t = j / (length * rate);
      const bend = bird ? .14 * Math.sin(4 * t) - .1 * t + .017 * Math.sin(25 * t) : -.08 * t;
      phase += tau * hz * (1 + bend) / rate;
      const grain = (rand() - .5) * (rattle ? 1.6 : .12);
      const harmonic = bird ? .38 * Math.sin(2 * phase) + .13 * Math.sin(3 * phase) : 0;
      samples[Math.floor(start * rate) + j] = volume * Math.sin(Math.PI * t) ** 2 *
        (Math.sin(phase) + harmonic + grain);
    }
    start += length + (bird ? .1 + rand() * .21 : .011 + rand() * .016 + (i % 4 === 3 ? .23 : 0));
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(pan);
  source.onended = () => pan.disconnect();
  source.start(0, 0, Math.min(3, start));
  return { pan, point, until: ctx.currentTime + start };
}

// Follow each syllable's loudness with filtered air. A quieter, slightly
// slower double makes the grain of the voice audible beneath the words.
function whisper(ctx, buffer, output, id) {
  const input = buffer.getChannelData(0);
  const air = ctx.createBuffer(1, input.length, buffer.sampleRate);
  const samples = air.getChannelData(0);
  let envelope = 0;
  for (let i = 0; i < input.length; i++) {
    envelope += (Math.abs(input[i]) - envelope) * .007;
    samples[i] = envelope * (Math.random() * 2 - 1);
  }
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 3950;
  tone.connect(output);
  const rate = {blue: .93, red: .94, gold: .91, green: .97, left: .98, right: .94}[id];
  const start = ctx.currentTime;
  const layers = [];
  for (const [clip, speed, level, delay] of [
    [buffer, rate, .72, 0], [buffer, rate * .957, .145, .032], [air, rate, .82, 0],
  ]) {
    const source = ctx.createBufferSource();
    source.buffer = clip;
    source.playbackRate.value = speed;
    if (clip === air) band(ctx, source, output, 2300, level, 1.15);
    else {
      const gain = ctx.createGain();
      gain.gain.value = level;
      source.connect(gain).connect(tone);
    }
    source.start(start + delay);
    layers.push(source);
  }
  layers[1].onended = () => tone.disconnect();
  return layers;
}

export class Sound {
  constructor(captionCallback) {
    this.caption = captionCallback;
    this.active = null;
    this.paused = true;
    this.muted = false;
    this.buffers = new Map();
    this.token = 0;
  }

  get busy() { return this.active !== null; }

  resume() {
    this.paused = false;
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const ctx = this.ctx = new Audio();
        this.master = ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.master.connect(ctx.destination);
        this.pan = ctx.createPanner();
        this.pan.panningModel = 'HRTF';
        this.pan.refDistance = 3;
        this.pan.rolloffFactor = .6;
        this.pan.connect(this.master);
        this.noise = wind(ctx, this.master);
        this.nextSound = ctx.currentTime + 4;
        this.wildlife = ctx.createGain();
        this.wildlife.connect(this.master);
        this.nextCall = ctx.currentTime + .85;
        this.nextBird = ctx.currentTime + 6 + Math.random() * 4;
      }
      this.ctx.resume().catch(() => {});
    } catch {
      // The walkthrough can still run with captions alone.
    }
  }

  pause() {
    this.paused = true;
    this.token++;
    clearTimeout(this.timer);
    this.source?.forEach(layer => layer.stop());
    this.source = null;
    this.active = null;
    this.caption('');
    this.wildlife?.gain.setTargetAtTime(1, this.ctx.currentTime, .35);
    this.ctx?.suspend().catch(() => {});
  }

  mute(value) {
    this.muted = value;
    this.master?.gain.setTargetAtTime(value ? 0 : 1, this.ctx.currentTime, .02);
  }

  play(id, kind) {
    if (this.paused || this.busy || !lines[id]?.[kind]) return false;
    const twin = id === 'left' || id === 'right';
    this.speak(twin ? 'left' : id, kind, ++this.token);
    return true;
  }

  async speak(id, kind, token) {
    this.active = id;
    this.wildlife?.gain.setTargetAtTime(.12, this.ctx.currentTime, .045);
    const [file, text] = lines[id][kind];
    const finish = () => {
      if (token !== this.token) return;
      this.source = null;
      if (id === 'left') {
        this.speak('right', kind, token);
      } else {
        this.active = null;
        this.wildlife?.gain.setTargetAtTime(1, this.ctx.currentTime, .35);
        this.caption('');
      }
    };
    if (this.ctx && this.pan && this.ctx.state !== 'closed') {
      try {
        let buffer = this.buffers.get(file);
        if (!buffer) {
          const response = await fetch(new URL('./audio/' + file, import.meta.url),
            { signal: AbortSignal.timeout(3000) });
          if (!response.ok) throw new Error(file);
          buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
          this.buffers.set(file, buffer);
        }
        if (token !== this.token) return;
        if (this.ctx.state === 'running') {
          this.source = whisper(this.ctx, buffer, this.pan, id);
          this.source[0].onended = finish;
          this.caption(text);
          return;
        }
      } catch {
        // Missing files, network errors and disabled audio use the same caption timing.
      }
    }
    if (token !== this.token) return;
    this.caption(text);
    this.timer = setTimeout(finish, Math.max(2000, text.length * 80));
  }

  update(camera, positions) {
    if (this.noise && !this.paused && !this.busy && this.ctx.currentTime >= this.nextSound) {
      this.nextSound = this.ctx.currentTime + 7 + Math.random() * 10;
      disturbance(this.ctx, this.master, this.noise, Math.random() < .36);
    }
    if (this.wildlife && !this.paused && !this.muted) {
      const now = this.ctx.currentTime;
      if (!this.busy && now >= this.nextCall) {
        const bird = now >= this.nextBird;
        this.caller = call(this.ctx, this.wildlife, camera, bird);
        if (bird) this.nextBird = now + 13 + Math.random() * 19;
        this.nextCall = this.caller.until + .7 + Math.random() * 2.8;
      }
      if (this.caller && now < this.caller.until) this.position(camera, this.caller.pan, this.caller.point);
    }
    this.position(camera, this.pan, positions[this.active]);
  }

  position(camera, pan, point) {
    if (!pan || !point) return;
    // The listener stays at the origin facing -Z. Move the speaker into camera space.
    this.local ??= point.clone();
    const { x, y, z } = camera.worldToLocal(this.local.copy(point));
    if (pan.positionX) {
      pan.positionX.value = x;
      pan.positionY.value = y;
      pan.positionZ.value = z;
    } else {
      pan.setPosition(x, y, z);
    }
  }
}
