import { portraitMesh } from './book-of-life-mesh.js';

const root = document.getElementById('book-of-life');
if (root) mountBook(root);

function mountBook(root) {
  const canvas = root.querySelector('[data-face]');
  const portrait = canvas.parentElement;
  const book = root.querySelector('[data-score]');
  const facetPitch = root.querySelector('[data-pitch]');
  const reset = root.querySelector('[data-reset]');
  const resume = root.querySelector('[data-resume]');
  const presetControls = root.querySelector('[data-presets]');
  const pages = root.querySelector('[data-pages]');
  const previous = root.querySelector('[data-previous]');
  const next = root.querySelector('[data-next]');
  const pageNumber = root.querySelector('[data-page-number]');
  const follow = root.querySelector('[data-follow]');
  const announcement = root.querySelector('[data-announcement]');
  const ctx = canvas.getContext('2d');
  const pen = book.getContext('2d');
  if (!ctx || !pen) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = matchMedia('(prefers-color-scheme: dark)');
  const storageKey = 'andreinc.arcade.book-of-life.v1';
  const tau = Math.PI * 2;
  const modelCenterY = 1.39;
  const clamp = value => Math.max(0, Math.min(1, value));
  const lerp = (a, b, weight) => a + (b - a) * weight;
  const mix = (a, b, weight) => a.map((value, i) => lerp(value, b[i], weight));
  const rgba = (color, opacity = 1) => `rgba(${color.map(Math.round).join(',')},${opacity})`;
  const smooth = value => {
    const x = clamp(value);
    return x * x * (3 - 2 * x);
  };
  const motionSeed = Math.floor(Math.random() * 0x100000000);
  const cycle = [
    [.04, .56], [.39, .87], [.74, .66], [.25, .92], [.90, .28],
    [.48, .62], [.12, .53], [.58, .77], [.31, .89], [.73, .37],
    [.05, .72], [0, .56], [0, .56],
  ];
  const phraseLength = (cycle.length - 2) / 3.5;
  const shadowOffset = 1.02;
  const secondCue = phraseLength + shadowOffset + .62;
  const returnAt = secondCue + shadowOffset + phraseLength + .68;
  const sceneLength = returnAt + 1.25;
  const motionPerScene = phraseLength * 2 + sceneLength - returnAt;
  const stepsPerPage = 8;
  const stepsPerSpread = stepsPerPage * 2;
  const defaultStepLength = .3125;
  const shakeLength = .78;
  const pageFlipDuration = 520;

  function namedPitch(label) {
    const degree = 'CDEFGAB'.indexOf(label[0]);
    const octave = Number(label.at(-1));
    const accidental = label.slice(1, -1);
    const semitone = [0, 2, 4, 5, 7, 9, 11][degree] + ({'♭': -1, '♯': 1}[accidental] || 0);
    return {label, accidental, midi: (octave + 1) * 12 + semitone, staff: (octave - 4) * 7 + degree - 2};
  }

  function scorePages(lines) {
    return lines.flatMap((line, page) => line.map(([step, label]) => [page * stepsPerPage + step, label]));
  }

  // The three phrases of the opening chant. Each left page is answered on the right.
  const chant = [
    [[0,'F'],[1,'E'],[2,'F'],[3,'D'],[4,'E'],[5,'C'],[6,'D'],[7,'D']],
    [[0,'F'],[1,'F'],[1.5,'G'],[2,'F'],[2.5,'E'],[3,'D'],[3.5,'C'],[4,'E'],[5,'F'],[6,'E'],[7,'D']],
    [[0,'A'],[1,'C'],[1.5,'D'],[2,'D'],[3,'D'],[3.5,'C'],[4,'E'],[5,'F'],[6,'E'],[7,'D']],
  ];
  const twinkleOpening = 'C C G G A A G';
  const twinkleEnding = 'F F E E D D C';
  const twinkleMiddle = 'G G F F E E D';
  const eliseAnswer = [[0,'A3'],[0,'A4'],[1,'E4'],[2,'A4'],[3,'C4'],[4,'E4'],[5,'A4'],
    [6,'E3'],[6,'B4'],[7,'E4']];
  // A note is its position in the loop, pitch, and an optional position on alternate passes.
  const presets = {
    wrath: {
      title: 'Dies irae',
      color: 'rose',
      spiralPosition: .005,
      notes: chant.flatMap((phrase, spread) => phrase.flatMap(([step, note]) => {
        const call = spread * stepsPerSpread + step;
        const answer = call + stepsPerPage;
        const octave = note === 'A' ? 4 : 5;
        return [[call, `${note}${octave}`, answer], [answer, `${note}${octave - 1}`, call]];
      })),
    },
    bulbs: {
      title: 'Twinkle, Twinkle, Little Star',
      color: 'blue',
      spiralPosition: .122,
      stepLength: .42,
      notes: scorePages([twinkleOpening, twinkleEnding, twinkleMiddle, twinkleMiddle, twinkleOpening, twinkleEnding]
        .map(line => line.split(' ').map((note, step) => [step, `${note}4`]))),
    },
    monads: {
      title: 'Gnossienne No. 1 · Erik Satie',
      color: 'amber',
      spiralPosition: .375,
      stepLength: .36,
      notes: scorePages([
        [[0,'F3'],[2,'C4'],[2,'C5'],[3,'E♭5'],[4,'D5'],[6,'C5']],
        [[0,'F3'],[0,'B4'],[3.5,'C5'],[4,'B4'],[6,'C4']],
        [[0,'F3'],[2,'C4'],[2,'C5'],[3,'E♭5'],[4,'D5'],[6,'C5'],[7.5,'E5']],
        [[0,'F3'],[0,'F5'],[3.5,'E5'],[4,'F5'],[6,'C4']],
        [[0,'F3'],[2,'C4'],[2,'C5'],[3,'E♭5'],[4,'D5'],[6,'C5']],
        [[0,'F3'],[0,'B4'],[3.5,'A♭4'],[4,'G4'],[6,'C4'],[7.5,'F4']],
        [[0,'C4'],[0,'G4'],[1.5,'F4'],[2,'G4'],[7.5,'A♭4']],
        [[0,'F3'],[0,'G4'],[1.5,'G4'],[2,'F4'],[4,'C4']],
      ]),
    },
    sugar: {
      title: 'Dance of the Sugar Plum Fairy · Pyotr Ilyich Tchaikovsky',
      color: 'green',
      spiralPosition: .592,
      stepLength: .195,
      staccato: true,
      notes: scorePages([
        [[0,'E3'],[2,'G5'],[3,'E5'],[4,'G5'],[6,'F♯5']],
        [[0,'E3'],[0,'D♯5'],[2,'E5'],[4,'D5'],[5,'D5'],[6,'D5']],
        [[0,'E3'],[0,'C♯5'],[1,'C♯5'],[2,'C♯5'],[4,'C5'],[5,'C5'],[6,'C5']],
        [[0,'E3'],[0,'B4'],[1,'E5'],[2,'C5'],[3,'E5'],[4,'B4']],
        [[0,'C♯4'],[2,'G4'],[3,'E4'],[4,'C4'],[4,'G4'],[6,'F♯4']],
        [[0,'B3'],[0,'C5'],[2,'B4'],[4,'A3'],[4,'G5'],[5,'G5'],[6,'G5']],
        [[0,'A3'],[0,'F♯5'],[1,'F♯5'],[2,'F♯5'],[4,'B3'],[4,'E5'],[5,'E5'],[6,'E5']],
        [[0,'B3'],[0,'D♯5'],[1,'F♯5'],[2,'E5'],[3,'F♯5'],[4,'D♯5']],
      ]),
    },
    elise: {
      title: 'Für Elise · Ludwig van Beethoven',
      color: 'violet',
      spiralPosition: .88,
      stepLength: .208,
      // The opening phrase with the left hand voiced an octave higher.
      notes: scorePages([
        [[0,'E5'],[1,'D♯5'],[2,'E5'],[3,'D♯5'],[4,'E5'],[5,'B4'],[6,'D5'],[7,'C5']],
        eliseAnswer,
        [[0,'G♯4'],[1,'E4'],[2,'G♯4'],[3,'B4'],[4,'A3'],[4,'C5'],[5,'E4'],[6,'A4'],[7,'E4']],
        [[0,'E5'],[1,'D♯5'],[2,'E5'],[3,'D♯5'],[4,'E5'],[5,'B4'],[6,'D5'],[7,'C5']],
        eliseAnswer,
        [[0,'G♯4'],[1,'E4'],[2,'C5'],[3,'B4'],[4,'A3'],[4,'A4'],[5,'E4'],[6,'A4']],
      ]),
    },
  };
  const presetNotes = Object.values(presets).flatMap(preset => preset.notes);
  const pitchByLabel = new Map(presetNotes.map(([, label]) => [label, namedPitch(label)]));
  // Saved recordings use facet IDs, so the tuning order stays fixed as presets change.
  const facePitches = ['F5', 'F4', 'E5', 'E4', 'D5', 'D4', 'C5', 'C4', 'G5', 'G4', 'A4', 'A3',
    'F3', 'D♯5', 'B4', 'A♭4', 'E3', 'F♯5', 'C♯5', 'C♯4', 'F♯4', 'B3', 'D3'].map(namedPitch);
  const capacity = spreadLength(Math.max(...presetNotes.map(([step, , alternate]) => Math.max(step, alternate ?? step))));
  const eyes = [
    {x: -.71, y: 1.56, z: 1.95},
    {x: .71, y: 1.56, z: 1.87},
  ];
  const swatch = document.createElement('canvas').getContext('2d');
  const shadowCanvas = document.createElement('canvas');
  const shadowCtx = shadowCanvas.getContext('2d');
  const frontPaper = document.createElement('canvas');
  const backPaper = document.createElement('canvas');
  const probe = document.createElement('span');
  probe.hidden = true;
  root.append(probe);

  // Coordinates are packed in thousandths of a model unit.
  const mesh = readMesh(portraitMesh);
  const gem = makeGem();
  const visible = [];
  const facetsByMidi = new Map(facePitches.map(pitch => [pitch.midi, []]));
  for (const polygon of mesh.polygons) {
    if (polygon.alpha >= .23) facetsByMidi.get(polygon.pitch.midi).push(polygon);
  }
  const manualNotes = new Map();
  const presetFacetIds = new Set();
  let songNotes = [];
  const slots = Array.from({length: capacity}, () => new Set());
  const alternateSlots = Array.from({length: capacity}, () => new Set());
  const presetButtons = new Map();
  let time = .82;
  let frame = 0;
  let lastTime = 0;
  let width = 0, height = 0, palette;
  let portraitTop = 0, portraitHeight = 0, portraitLayout;
  let bookWidth = 0, bookHeight = 0, scoreFont;
  let audioContext = null;
  let transport = null;
  let selectedFacet = null;
  let pressedFacet;
  let selectedPreset = null;
  let loopLength = stepsPerSpread;
  let openSpread = 0;
  let followPlayback = true;
  let pageFlip = null;
  let shakeStarted = -Infinity;
  let bookStep = -1;

  function readMesh(encoded) {
    const raw = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const data = new DataView(raw.buffer);
    const points = data.getUint16(0, true);
    const count = data.getUint16(2, true);
    let offset = 4;
    const vertices = Array.from({length: points}, () => {
      const x = data.getInt16(offset, true) / 1000;
      const y = data.getInt16(offset + 2, true) / 1000;
      const z = data.getInt16(offset + 4, true) / 1000;
      offset += 6;
      const front = smooth((z - .35) / 1.32);
      const jaw = front * smooth((.55 - y) / .69) * smooth((y + 1.61) / 1.06);
      const lips = front * Math.exp(-((x / .81) ** 2 + ((y - .43) / .30) ** 2));
      return {x, y, z, jaw, lips,
        upperLip: Math.tanh((y - .43) * 17), worldY: y, rx: 0, ry: 0, rz: 0, px: 0, py: 0};
    });
    const polygons = Array.from({length: count}, (_, i) => {
      const a = vertices[data.getUint16(offset, true)];
      const b = vertices[data.getUint16(offset + 2, true)];
      const c = vertices[data.getUint16(offset + 4, true)];
      offset += 6;
      const x = (a.x + b.x + c.x) / 3;
      const y = (a.y + b.y + c.y) / 3;
      const z = (a.z + b.z + c.z) / 3;
      const phaseOffset = Math.sin(i * 35.618 + 1.8) * .052;
      const irisX = Math.abs(x) - .71;
      const pitch = facePitches[(i * 11 + Math.floor(i / 19) * 7) % facePitches.length];
      return {id: i, a, b, c, x, y, z, pitch,
        hue: x * .088 - y * .108 + z * .041 + phaseOffset,
        seed: i * .639, alpha: smooth((y + 1.53) / .70),
        front: smooth((z - 1.05) / .90),
        socket: Math.exp(-((irisX / .32) ** 2 + ((y - 1.55) / .147) ** 2)),
        depth: 0, illumination: 0};
    });
    return {vertices, polygons};
  }

  function makeGem() {
    // Two staggered pentagons and two poles make an icosahedron.
    const level = 1 / Math.sqrt(5);
    const ring = sign => Array.from({length: 5}, (_, index) => {
      const angle = (index + (sign < 0 ? .5 : 0)) * tau / 5;
      return {x: 2 * level * Math.cos(angle), y: sign * level, z: 2 * level * Math.sin(angle)};
    });
    const upper = ring(1);
    const lower = ring(-1);
    const top = {x: 0, y: 1, z: 0};
    const bottom = {x: 0, y: -1, z: 0};
    const faces = upper.flatMap((point, index) => {
      const next = (index + 1) % upper.length;
      return [
        {a: top, b: upper[next], c: point, alpha: 1},
        {a: point, b: upper[next], c: lower[index], alpha: 1},
        {a: lower[index], b: upper[next], c: lower[next], alpha: 1},
        {a: bottom, b: lower[index], c: lower[next], alpha: 1},
      ];
    });
    return {vertices: [...upper, ...lower, top, bottom], faces};
  }

  function color(property, fallback) {
    probe.style.color = `var(${property}, ${fallback})`;
    swatch.clearRect(0, 0, 1, 1);
    swatch.fillStyle = getComputedStyle(probe).color;
    swatch.fillRect(0, 0, 1, 1);
    return Array.from(swatch.getImageData(0, 0, 1, 1).data.slice(0, 3));
  }

  function readTheme() {
    const typography = getComputedStyle(book);
    scoreFont = `400 ${typography.fontSize} ${typography.fontFamily}`;
    const surface = color('--background-color', 'Canvas');
    const ink = color('--text-color', 'CanvasText');
    const blue = color('--life-blue', 'Highlight');
    const aqua = color('--life-green', rgba(blue));
    const violet = color('--life-violet', 'Highlight');
    const rose = color('--life-red', rgba(violet));
    const amber = color('--life-orange', 'AccentColor');
    const lightSurface = surface[0] + surface[1] + surface[2] > 420;
    const luminous = lightSurface ? surface : ink;
    const deep = lightSurface ? ink : surface;
    palette = {
      prism: [blue, mix(aqua, blue, .37), mix(aqua, amber, .35), amber, rose, violet],
      shadow: mix(deep, violet, lightSurface ? .30 : .21),
      highlight: mix(luminous, blue, .08),
      inner: mix(deep, violet, lightSurface ? .15 : .12),
      glow: mix(amber, rose, .12),
      starlight: mix(luminous, amber, .12),
      aura: mix(blue, violet, .44),
      haloOpacity: lightSurface ? .10 : .13,
      wallLight: mix(violet, luminous, .42),
      wallOpacity: lightSurface ? .078 : .38,
      castTone: lightSurface ? mix(ink, violet, .17) : mix(surface, violet, .063),
      castLight: lightSurface ? mix(ink, surface, .48) : mix(surface, ink, .22),
      castDark: lightSurface ? mix(ink, violet, .05) : mix(surface, ink, .025),
      castOpacity: lightSurface ? .58 : .91,
      engraving: mix(deep, violet, lightSurface ? .40 : .30),
      gold: mix(amber, luminous, .28),
      presetInk: mix(blue, luminous, lightSurface ? .17 : .34),
      gems: {rose, blue, amber, green: aqua, violet},
      page: mix(surface, lightSurface ? amber : ink, lightSurface ? .072 : .104),
      pageEdge: mix(surface, ink, lightSurface ? .25 : .29),
      binding: mix(deep, violet, .26),
      staff: mix(ink, surface, .70),
      notation: mix(ink, violet, lightSurface ? .15 : .24),
      playhead: mix(amber, ink, lightSurface ? .28 : .13),
    };
  }

  function expression(t) {
    const index = (t * 3.50) % cycle.length;
    const whole = Math.floor(index);
    const [open, wide] = mix(cycle[whole], cycle[(whole + 1) % cycle.length],
      smooth(index - whole));
    return {open, wide};
  }

  function performanceAt(t) {
    const position = t % sceneLength;
    const sceneStart = Math.floor(t / sceneLength) * motionPerScene;
    const returning = smooth((position - returnAt) / (sceneLength - returnAt));

    function performer(firstCue, nextCue) {
      const first = Math.max(0, Math.min(phraseLength, position - firstCue));
      const second = Math.max(0, Math.min(phraseLength, position - nextCue));
      const phraseTime = position < nextCue ? first : second;
      const pose = expression(phraseTime);
      pose.open *= smooth(phraseTime / .14);
      return {
        pose,
        motionTime: sceneStart + first + second + returning * (sceneLength - returnAt),
        turn: -.37 * smooth(second / 1.13) * (1 - returning),
      };
    }

    return {
      face: performer(0, secondCue + shadowOffset),
      shadow: performer(shadowOffset, secondCue),
    };
  }

  function poseRandom(index, channel) {
    let bits = motionSeed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca77);
    bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d);
    bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b);
    return ((bits ^ (bits >>> 16)) >>> 0) / 0x100000000;
  }

  function cameraKeyframe(index) {
    if (!index) return [-.04, .065, 0];
    const group = (index - 1) % 4;
    const side = poseRandom(index, 0);
    const tilt = poseRandom(index, 1);
    const yaw = group === 0 ? .85 + side * .30
      : group === 2 ? -.87 - side * .29 : .91 * (side - .5);
    const pitch = group === 1 ? -.22 - tilt * .16
      : group === 3 ? .21 + tilt * .16 : .40 * (tilt - .5);
    return [yaw, pitch, .41 * (poseRandom(index, 2) - .5)];
  }

  function cameraAt(t, turn = 0, sweep = 1) {
    const position = t / 2.08;
    const key = Math.floor(position);
    const angles = mix(cameraKeyframe(key), cameraKeyframe(key + 1), smooth(position - key));
    const yaw = Math.max(-1.22, Math.min(1.35, angles[0] * sweep + turn));
    const pitch = angles[1] * (.45 + .55 * sweep);
    const roll = angles[2] * (.45 + .55 * sweep);
    return {
      cy: Math.cos(yaw), sy: Math.sin(yaw),
      cp: Math.cos(pitch), sp: Math.sin(pitch),
      cr: Math.cos(roll), sr: Math.sin(roll),
      x: portraitLayout.faceCenter + width * .016 * Math.sin(t * .48),
      y: portraitTop + portraitHeight * (.507 + .023 * Math.sin(t * 1.04)),
      scale: portraitLayout.faceScale,
    };
  }

  function project(point, x, y, z, camera) {
    const centeredY = y - modelCenterY;
    const turnX = x * camera.cy + z * camera.sy;
    const turnZ = z * camera.cy - x * camera.sy;
    const tiltY = centeredY * camera.cp - turnZ * camera.sp;
    const rz = centeredY * camera.sp + turnZ * camera.cp;
    const rx = turnX * camera.cr - tiltY * camera.sr;
    const ry = turnX * camera.sr + tiltY * camera.cr;
    const scale = camera.scale * 14 / (14 - rz);
    point.rx = rx;
    point.ry = ry;
    point.rz = rz;
    point.px = camera.x + rx * scale;
    point.py = camera.y - ry * scale;
    return scale;
  }

  function triangleLight({a, b, c}) {
    const ux = b.rx - a.rx;
    const uy = b.ry - a.ry;
    const uz = b.rz - a.rz;
    const vx = c.rx - a.rx;
    const vy = c.ry - a.ry;
    const vz = c.rz - a.rz;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    if (nz <= .000015) return -1;
    const size = Math.hypot(nx, ny, nz);
    const diffuse = clamp((-.46 * nx + .58 * ny + .67 * nz) / size);
    const rim = (1 - nz / size) * clamp((.38 * nx + .72 * ny + .52 * nz) / size);
    return clamp(.13 + .75 * diffuse + .44 * rim);
  }

  function poseMesh(camera, pose) {
    const {open, wide} = pose;
    for (const point of mesh.vertices) {
      point.worldY = point.y - .37 * open * point.jaw
        + .155 * open * point.lips * point.upperLip;
      const x = point.x * (1 + (wide - .62) * .31 * point.lips);
      const z = point.z - .09 * open * point.jaw + .085 * (1 - wide) * point.lips;
      project(point, x, point.worldY, z, camera);
    }

    visible.length = 0;
    for (const polygon of mesh.polygons) {
      if (polygon.alpha < .025) continue;
      const {a, b, c} = polygon;
      const light = triangleLight(polygon);
      if (light < 0) continue;
      polygon.illumination = light;
      polygon.depth = (a.rz + b.rz + c.rz) / 3;
      visible.push(polygon);
    }
    visible.sort((a, b) => a.depth - b.depth);
  }

  function litColor(hue, light) {
    const shade = mix(palette.shadow, hue, .30 + light * .69);
    return mix(shade, palette.highlight, .18 * light * light);
  }

  function facetColor(polygon, pose, t) {
    const count = palette.prism.length;
    const drift = t * .102 + polygon.hue + .047 * Math.sin(t * 1.27 + polygon.seed);
    const wrapped = (drift - Math.floor(drift)) * count;
    const first = Math.floor(wrapped);
    const color = mix(palette.prism[first], palette.prism[(first + 1) % count], wrapped - first);
    const polished = litColor(color, polygon.illumination);

    return mix(polished, palette.inner, clamp(polygon.socket * .68 * polygon.front + mouthCoverage(polygon, pose) * .97));
  }

  function mouthCoverage(polygon, pose) {
    const {open, wide} = pose;
    const {a, b, c, x, front} = polygon;
    const y = (a.worldY + b.worldY + c.worldY) / 3;
    const lipWidth = .48 + wide * .24;
    const lipCenter = .44 - .105 * open;
    const aperture = .028 + .188 * open;
    const boundary = Math.hypot(x / lipWidth, (y - lipCenter - .053 * x * x) / aperture);
    return (1 - smooth((boundary - .62) / .58)) * front;
  }

  function drawTriangle(context, polygon, color, edge = color) {
    const {a, b, c} = polygon;
    context.globalAlpha = polygon.alpha;
    context.fillStyle = color;
    context.strokeStyle = edge;
    context.beginPath();
    context.moveTo(a.px, a.py);
    context.lineTo(b.px, b.py);
    context.lineTo(c.px, c.py);
    context.closePath();
    context.fill();
    context.stroke();
  }

  function drawShadow(actor) {
    const {room} = portraitLayout;
    const view = cameraAt(actor.motionTime, actor.turn * .66 + .74, .44);
    view.x += Math.min(width * lerp(.14, .20, room), portraitHeight * .31);
    view.y += portraitHeight * lerp(.053, .035, room);
    view.scale *= lerp(.72, .87, room);
    poseMesh(view, actor.pose);

    shadowCtx.clearRect(0, 0, width, height);
    shadowCtx.lineWidth = .62;
    shadowCtx.lineJoin = 'round';
    for (const polygon of visible) {
      const reflect = mix(palette.castTone, palette.castLight, .12 + .25 * polygon.illumination);
      const cavity = Math.max(mouthCoverage(polygon, actor.pose), polygon.socket * polygon.front * .4);
      const color = mix(reflect, palette.castDark, cavity);
      drawTriangle(shadowCtx, polygon, rgba(color));
    }
    shadowCtx.globalAlpha = 1;

    ctx.save();
    ctx.globalAlpha = palette.castOpacity;
    ctx.filter = `blur(${Math.max(.75, width * .0023)}px)`;
    ctx.drawImage(shadowCanvas, 0, 0, width, height);
    ctx.restore();
  }

  function drawStar(eye, index, t, camera) {
    const visibility = 1 - smooth((eye.x * camera.sy - .36) / .30);
    if (visibility <= .01) return;
    const p = {};
    const scale = project(p, eye.x, eye.y, eye.z, camera);
    const pulse = .9 + .10 * Math.sin(t * 1.65 + index * .57);
    const reach = scale * .275 * pulse;
    const turn = .12 * Math.sin(t * .64 + index * .42);

    ctx.save();
    ctx.globalAlpha = visibility;
    const halo = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, reach * 2.45);
    halo.addColorStop(0, rgba(palette.starlight, .83));
    halo.addColorStop(.15, rgba(palette.glow, .52));
    halo.addColorStop(.43, rgba(palette.glow, .15));
    halo.addColorStop(1, rgba(palette.glow, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.px, p.py, reach * 2.45, 0, tau);
    ctx.fill();

    ctx.fillStyle = rgba(palette.glow, .85);
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const angle = k * tau / 16 + turn;
      const distance = k % 2 ? reach * .14 : (k % 4 ? reach * .57 : reach);
      const x = p.px + Math.cos(angle) * distance;
      const y = p.py + Math.sin(angle) * distance * 1.13;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgba(palette.starlight);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const angle = k * tau / 8 + turn;
      const distance = k % 2 ? reach * .085 : reach * .66;
      const x = p.px + Math.cos(angle) * distance;
      const y = p.py + Math.sin(angle) * distance * 1.13;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.px, p.py, reach * .13, 0, tau);
    ctx.fill();
    ctx.restore();
  }

  function layoutPortrait() {
    const room = smooth((width - 350) / 340);
    return {
      room,
      faceCenter: width * lerp(.66, .575, room),
      faceScale: Math.min(width / lerp(6.6, 5.2, room), portraitHeight / lerp(7.45, 6.51, room)),
      spiral: {
        x: width * lerp(.201, .231, room),
        y: portraitTop + portraitHeight * .49,
        rx: Math.min(width * lerp(.153, .148, room), lerp(48, 108, room)),
        ry: Math.min(portraitHeight * .43, lerp(138, 155, room)),
        gemRadius: Math.max(14, Math.min(20, width * .035)),
      },
    };
  }

  function drawGem(center, radius, angles, hue, active) {
    const [yaw, pitch, roll] = angles;
    const view = {
      x: center.px, y: center.py, scale: radius * 14 / (14 - center.rz),
      cy: Math.cos(yaw), sy: Math.sin(yaw),
      cp: Math.cos(pitch), sp: Math.sin(pitch),
      cr: Math.cos(roll), sr: Math.sin(roll),
    };
    if (active) {
      const {x, y, scale} = view;
      const light = ctx.createRadialGradient(x, y, scale * .6, x, y, scale * 1.85);
      light.addColorStop(0, rgba(hue, .65));
      light.addColorStop(1, rgba(hue, 0));
      ctx.fillStyle = light;
      ctx.fillRect(x - scale * 2, y - scale * 2, scale * 4, scale * 4);
    }

    for (const vertex of gem.vertices) project(vertex, vertex.x, vertex.y + modelCenterY, vertex.z, view);
    ctx.lineWidth = .65;
    ctx.lineJoin = 'round';
    for (const face of gem.faces) {
      const light = triangleLight(face);
      if (light < 0) continue;
      const shade = litColor(hue, light);
      drawTriangle(ctx, face, rgba(shade), rgba(mix(shade, palette.highlight, active ? .29 : .13)));
    }
  }

  function drawSpiral(camera) {
    const {faceCenter, spiral} = portraitLayout;
    const yaw = Math.atan2(camera.sy, camera.cy);
    const pitch = Math.atan2(camera.sp, camera.cp);
    const roll = Math.atan2(camera.sr, camera.cr);
    // Let the spiral tilt with the face while keeping its curl open on screen.
    const view = {
      x: spiral.x + .55 * (camera.x - faceCenter),
      y: spiral.y + .42 * (camera.y - (portraitTop + portraitHeight * .507)),
      scale: camera.scale,
      cy: Math.cos(yaw * .22), sy: Math.sin(yaw * .22),
      cp: Math.cos(pitch * .18), sp: Math.sin(pitch * .18),
      cr: Math.cos(roll * .22), sr: Math.sin(roll * .22),
    };
    const point = (progress, result = {}) => {
      const angle = tau * (1.16 * progress - .26);
      const radius = lerp(1, .10, progress);
      const x = radius * spiral.rx * Math.cos(angle) / view.scale;
      const y = modelCenterY - radius * spiral.ry * Math.sin(angle) / view.scale;
      project(result, x, y, lerp(-.22, .30, progress) + x * .08, view);
      return result;
    };

    ctx.save();
    const ink = mix(palette.engraving, palette.gems.amber, .43);
    ctx.beginPath();
    const start = point(0);
    ctx.moveTo(start.px, start.py);
    const sample = {};
    for (let index = 1; index <= 80; index++) {
      point(index / 80, sample);
      ctx.lineTo(sample.px, sample.py);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(ink, .11);
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = rgba(ink, .51);
    ctx.lineWidth = .95;
    ctx.stroke();

    for (const [index, [id, button]] of [...presetButtons].entries()) {
      const preset = presets[id];
      const center = point(preset.spiralPosition);
      button.style.setProperty('--life-spiral-x', `${center.px.toFixed(1)}px`);
      button.style.setProperty('--life-spiral-y', `${center.py.toFixed(1)}px`);
      const angles = [yaw * .75 + index * .83, pitch * .75 + .27 + .21 * Math.sin(index * 2.19),
        roll * .6 + .23 * Math.cos(index * 1.65)];
      drawGem(center, spiral.gemRadius, angles, palette.gems[preset.color], id === selectedPreset);
    }
    ctx.restore();
  }

  function render(t, now = performance.now()) {
    if (!width || !height) return;
    const scene = performanceAt(t);
    ctx.clearRect(0, 0, width, height);

    const {faceCenter} = portraitLayout;
    const glowCenter = portraitTop + portraitHeight * .47;
    const ambientGlow = ctx.createRadialGradient(faceCenter, glowCenter, portraitHeight * .17,
      faceCenter, glowCenter, portraitHeight * .52);
    ambientGlow.addColorStop(0, rgba(palette.aura, palette.haloOpacity));
    ambientGlow.addColorStop(1, rgba(palette.aura, 0));
    ctx.fillStyle = ambientGlow;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(Math.min(width * .85, faceCenter + width * .18), portraitTop + portraitHeight * .52);
    ctx.scale(width * .272, portraitHeight * .48);
    const wall = ctx.createRadialGradient(0, 0, .13, 0, 0, 1);
    wall.addColorStop(0, rgba(palette.wallLight, palette.wallOpacity));
    wall.addColorStop(.58, rgba(palette.wallLight, palette.wallOpacity * .55));
    wall.addColorStop(1, rgba(palette.wallLight, 0));
    ctx.fillStyle = wall;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    drawShadow(scene.shadow);

    const shakeTime = (now - shakeStarted) / 1000;
    const shaking = (1 - clamp(shakeTime / shakeLength)) ** 1.7;
    const shakePhase = shakeTime * tau * 6.8;
    const shakeYaw = shaking ? .71 * shaking * Math.sin(shakePhase) : 0;
    const camera = cameraAt(scene.face.motionTime, scene.face.turn + shakeYaw);
    if (shaking) {
      const roll = .19 * shaking * Math.sin(shakePhase * 1.19);
      const base = Math.atan2(camera.sr, camera.cr);
      camera.cr = Math.cos(base + roll);
      camera.sr = Math.sin(base + roll);
      camera.x += width * .036 * shaking * Math.sin(shakePhase * 1.07);
      camera.y += portraitHeight * .017 * shaking * Math.sin(shakePhase * 1.37);
    }
    const {pose} = scene.face;
    poseMesh(camera, pose);
    drawSpiral(camera);
    const position = activePosition();
    const sounding = new Set();
    if (position >= 0) {
      const flash = .23 / transport.stepLength;
      for (let beat = Math.max(0, Math.floor(position - flash)); beat <= Math.floor(position); beat++) {
        for (const note of scoreAt(beat)[beat % loopLength]) {
          const age = position - beat - (note.offset || 0);
          if (note.enterAt <= beat && age >= 0 && age < flash) sounding.add(note.id);
        }
      }
    }
    ctx.lineWidth = .52;
    ctx.lineJoin = 'round';
    for (const polygon of visible) {
      const base = facetColor(polygon, pose, t);
      const note = manualNotes.get(polygon.id);
      const inPreset = presetFacetIds.has(polygon.id);
      if (note || inPreset) {
        const resonating = sounding.has(polygon.id) || now < note?.flashUntil;
        const accent = inPreset ? palette.presetInk : palette.gold;
        const etched = mix(base, palette.engraving, .68);
        const fill = mix(etched, accent, resonating ? .77 : (inPreset ? .38 : .18));
        drawTriangle(ctx, polygon, rgba(fill), rgba(accent, resonating ? .96 : .71));
      } else {
        drawTriangle(ctx, polygon, rgba(base));
      }
    }
    ctx.globalAlpha = 1;
    eyes.forEach((eye, i) => drawStar(eye, i, t, camera));
    if (canvas.matches(':focus-visible') && selectedFacet && visible.includes(selectedFacet)) {
      const {a, b, c} = selectedFacet;
      ctx.lineWidth = 2;
      ctx.strokeStyle = rgba(palette.gold);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.lineTo(c.px, c.py);
      ctx.closePath();
      ctx.stroke();
    }
  }

  function prepareTransport() {
    if (transport) return transport;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    try {
      audioContext ??= new Audio();
      const output = audioContext.createGain();
      const limiter = audioContext.createDynamicsCompressor();
      output.gain.value = .78;
      limiter.threshold.value = -13;
      limiter.ratio.value = 4;
      output.connect(limiter);
      limiter.connect(audioContext.destination);
      for (const note of manualNotes.values()) note.enterAt = 0;
      transport = {output, limiter, origin: audioContext.currentTime + .016,
        stepLength: presets[selectedPreset]?.stepLength ?? defaultStepLength,
        next: 0, timer: null, started: false, sources: new Set()};
      return transport;
    } catch {
      return null;
    }
  }

  function activePosition() {
    if (!transport?.started || audioContext.state !== 'running') return -1;
    return (audioContext.currentTime - transport.origin) / transport.stepLength;
  }

  function activeBeat() {
    return Math.floor(activePosition());
  }

  function spreadLength(lastStep) {
    return (Math.floor(Math.max(0, lastStep) / stepsPerSpread) + 1) * stepsPerSpread;
  }

  function spreadAt(beat) {
    return Math.floor((Math.max(0, beat) % loopLength) / stepsPerSpread);
  }

  function scoreAt(beat) {
    return Math.floor(beat / loopLength) % 2 === 1 ? alternateSlots : slots;
  }

  function addToScore(note) {
    slots[note.step].add(note);
    const alternate = note.alternateStep === undefined ? note.step : note.alternateStep;
    if (alternate !== null) alternateSlots[alternate].add(note);
  }

  function removeFromScore(note) {
    slots[note.step].delete(note);
    const alternate = note.alternateStep === undefined ? note.step : note.alternateStep;
    if (alternate !== null) alternateSlots[alternate].delete(note);
  }

  function clearScore() {
    manualNotes.clear();
    presetFacetIds.clear();
    songNotes = [];
    slots.forEach(slot => slot.clear());
    alternateSlots.forEach(slot => slot.clear());
    selectedPreset = null;
    openSpread = 0;
    followPlayback = true;
    pageFlip = null;
  }

  function ringNote(channel, pitch, at, staccato = false) {
    const moment = Math.max(at, audioContext.currentTime + .004);
    const hz = 440 * 2 ** ((pitch.midi - 69) / 12);
    const decay = staccato ? .32 : .86;
    const envelope = audioContext.createGain();
    envelope.gain.setValueAtTime(.0001, moment);
    envelope.gain.exponentialRampToValueAtTime(.17, moment + .011);
    envelope.gain.exponentialRampToValueAtTime(.035, moment + (staccato ? .085 : .16));
    envelope.gain.exponentialRampToValueAtTime(.0001, moment + decay);
    envelope.connect(channel.output);
    let remaining = 2;
    for (const [ratio, loudness] of [[1, .84], [2.002, .16]]) {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = hz * ratio;
      gain.gain.value = loudness;
      oscillator.connect(gain);
      gain.connect(envelope);
      channel.sources.add(oscillator);
      oscillator.onended = () => {
        channel.sources.delete(oscillator);
        oscillator.disconnect();
        gain.disconnect();
        remaining--;
        if (!remaining) envelope.disconnect();
      };
      oscillator.start(moment);
      oscillator.stop(moment + decay + .03);
    }
  }

  function scheduleNotes(channel) {
    if (transport !== channel || audioContext.state !== 'running') return;
    const {stepLength} = channel;
    const now = audioContext.currentTime;
    const current = Math.floor((now - channel.origin) / stepLength);
    channel.next = Math.max(channel.next, current);
    while (channel.origin + channel.next * stepLength < now + .11) {
      const heard = new Set();
      const at = channel.origin + channel.next * stepLength;
      for (const note of scoreAt(channel.next)[channel.next % loopLength].values()) {
        const offset = note.offset || 0;
        const key = `${note.pitch.midi}/${offset}`;
        if (note.enterAt > channel.next || heard.has(key)) continue;
        ringNote(channel, note.pitch, at + offset * stepLength, note.staccato);
        heard.add(key);
      }
      channel.next++;
    }
  }

  function startAudio(channel, note) {
    if (!channel) {
      updateBookInfo('Sound unavailable');
      return;
    }
    const wake = audioContext.state === 'running' ? Promise.resolve() : audioContext.resume();
    wake.then(() => {
      if (transport !== channel) return;
      if (note && manualNotes.get(note.id) === note) {
        ringNote(channel, note.pitch, audioContext.currentTime);
      }
      if (!channel.started) {
        channel.started = true;
        channel.timer = setInterval(() => scheduleNotes(channel), 26);
        updateBookInfo();
      }
      scheduleNotes(channel);
      schedule();
    }).catch(() => {
      if (transport === channel) updateBookInfo('Sound is paused');
    });
  }

  function endMusic() {
    const channel = transport;
    if (!channel) return;
    transport = null;
    clearInterval(channel.timer);
    const now = audioContext.currentTime;
    channel.output.gain.cancelScheduledValues(now);
    channel.output.gain.setValueAtTime(channel.output.gain.value, now);
    channel.output.gain.linearRampToValueAtTime(0, now + .017);
    for (const oscillator of channel.sources) oscillator.stop(now + .019);
    setTimeout(() => {
      channel.output.disconnect();
      channel.limiter.disconnect();
    }, 28);
  }

  function updateBookInfo(detail) {
    const hasNotes = manualNotes.size > 0 || songNotes.length > 0;
    resume.hidden = !hasNotes || (transport?.started && !detail);
    if (detail) announcement.textContent = detail;
    for (const [id, button] of presetButtons) {
      button.setAttribute('aria-pressed', id === selectedPreset);
    }
    loopLength = spreadLength(Math.max(slots.findLastIndex(slot => slot.size), alternateSlots.findLastIndex(slot => slot.size)));
    if (pageFlip) pageFlip.dirty = true;
    showSpread(openSpread, activeBeat());
  }

  function showSpread(index, beat) {
    const spreadCount = loopLength / stepsPerSpread;
    openSpread = Math.max(0, Math.min(spreadCount - 1, index));
    const firstPage = 2 * openSpread + 1;
    pageNumber.textContent = `Pages ${firstPage}–${firstPage + 1} of ${spreadCount * 2}`;
    pages.hidden = spreadCount === 1;
    previous.disabled = openSpread === 0;
    next.disabled = openSpread + 1 === spreadCount;
    follow.hidden = followPlayback || !transport?.started;

    const score = scoreAt(beat);
    const start = openSpread * stepsPerSpread;
    const populated = score.slice(start, start + stepsPerSpread).flatMap((slot, i) => {
      if (!slot.size) return [];
      const labels = [...new Set([...slot.values()].map(note => note.pitch.label))];
      return [`Position ${start + i + 1}, ${labels.join(', ')}`];
    });
    const title = selectedPreset ? `${presets[selectedPreset].title}. ` : '';
    const description = populated.length ? `${populated.join('. ')}.` : 'Empty spread.';
    book.setAttribute('aria-label', `${title}${pageNumber.textContent}. ${description}`);
  }

  function turnPage(direction) {
    followPlayback = false;
    const beat = activeBeat();
    flipToSpread(openSpread + direction, beat, performance.now());
    drawBook(beat);
    announcement.textContent = `${pageNumber.textContent}.`;
    remember();
    schedule();
  }

  function startPageFlip(from, to, fromBeat, toBeat, now) {
    if (from === to || reducedMotion.matches || document.hidden || !bookWidth) return;
    pageFlip = {from, to, fromBeat, toBeat, started: now, dirty: true};
  }

  function flipToSpread(index, beat, now) {
    const from = openSpread;
    showSpread(index, beat);
    if (!pageFlip) startPageFlip(from, openSpread, bookStep, beat, now);
  }

  function bookLayout() {
    const mid = bookWidth / 2;
    const pad = Math.max(8, bookWidth * .032);
    return {
      mid, pad, half: mid - pad, height: bookHeight, crease: Math.min(20, bookWidth * .035),
      top: bookHeight * .18, bottom: bookHeight * .91, staffBase: bookHeight * .575,
      lineSpace: bookHeight * .035, rim: Math.min(3, pad * .22),
    };
  }

  function paperEdges(layout, u) {
    const {top, bottom, crease, rim} = layout;
    const bow = crease * 1.35 * u * (1 - u);
    return {
      top: lerp(top + crease * .51, top - rim, u) - bow,
      bottom: lerp(bottom + crease * .25, bottom - rim * 1.75, u) - bow,
    };
  }

  function tracePaper(context, layout, spine, side) {
    const inside = paperEdges(layout, 0);
    const middle = paperEdges(layout, .5);
    const outside = paperEdges(layout, 1);
    const end = spine + side * layout.half;
    const control = (spine + end) / 2;
    context.moveTo(spine, inside.top);
    context.quadraticCurveTo(control, 2 * middle.top - (inside.top + outside.top) / 2, end, outside.top);
    context.lineTo(end, outside.bottom);
    context.quadraticCurveTo(control, 2 * middle.bottom - (inside.bottom + outside.bottom) / 2, spine, inside.bottom);
    context.closePath();
  }

  function drawBinding(layout, side, spread) {
    const {mid, half, top, bottom, crease, rim} = layout;
    const under = side < 0 ? spread : loopLength / stepsPerSpread - 1 - spread;
    const layers = Math.min(3, under);
    pen.save();
    pen.translate(mid, 0);
    pen.scale(side, 1);
    pen.beginPath();
    pen.moveTo(0, top + crease * .55);
    pen.quadraticCurveTo(half * .58, top - crease * .45, half + rim, top + rim);
    pen.lineTo(half + rim, bottom + layers);
    pen.quadraticCurveTo(half * .55, bottom + layers - crease * .46, 0, bottom + crease * .33);
    pen.closePath();
    pen.fillStyle = rgba(palette.binding, .75);
    pen.fill();
    pen.strokeStyle = rgba(palette.pageEdge, .9);
    pen.lineWidth = .7;
    for (let layer = layers; layer > 0; layer--) {
      const edge = bottom - rim * 1.75 + layer * 1.4;
      pen.beginPath();
      pen.moveTo(half, edge);
      pen.quadraticCurveTo(half * .55, edge - crease * .65, 0, bottom + crease * .25);
      pen.stroke();
    }
    pen.restore();
  }

  function drawLeaf(context, layout, spine, side, spread, score, step) {
    const {half, pad, staffBase, lineSpace} = layout;
    context.beginPath();
    tracePaper(context, layout, spine, side);
    const page = context.createLinearGradient(spine, 0, spine + side * half, 0);
    page.addColorStop(0, rgba(mix(palette.page, palette.pageEdge, .52)));
    page.addColorStop(.14, rgba(palette.page));
    page.addColorStop(.88, rgba(palette.page));
    page.addColorStop(1, rgba(mix(palette.page, palette.pageEdge, .13)));
    context.fillStyle = page;
    context.fill();
    context.strokeStyle = rgba(palette.pageEdge, .72);
    context.lineWidth = .65;
    context.stroke();
    context.save();
    context.clip();

    const start = (side < 0 ? spine - half : spine + pad) + half * .095;
    const end = (side < 0 ? spine - pad : spine + half) - half * .062;
    const cell = (end - start) / stepsPerPage;
    const firstStep = spread * stepsPerSpread + (side < 0 ? 0 : stepsPerPage);
    context.strokeStyle = rgba(palette.staff);
    context.lineWidth = .68;
    for (let line = 0; line < 5; line++) {
      const y = staffBase - 2 * line * lineSpace;
      context.beginPath();
      context.moveTo(start, y);
      context.lineTo(end, y);
      context.stroke();
    }

    for (let i = 0; i < stepsPerPage; i++) {
      const index = firstStep + i;
      const x = start + cell * (i + .5);
      const sounding = index === step;
      if (sounding) {
        context.fillStyle = rgba(palette.playhead, .15);
        context.fillRect(x - cell * .32, staffBase - lineSpace * 10, cell * .64, lineSpace * 18.5);
      }
      const notes = new Map([...score[index]].map(note => [`${note.pitch.midi}/${note.offset || 0}`, note]));
      const subdivided = [...notes.values()].some(note => note.offset);
      for (const note of notes.values()) {
        const pitch = note.pitch;
        const noteX = subdivided ? x + cell * ((note.offset || 0) - .25) * .85 : x;
        const y = staffBase - pitch.staff * lineSpace;
        const radius = Math.min(5, cell * (subdivided ? .184 : .255));
        const color = sounding ? palette.playhead : (note.preset ? palette.presetInk : palette.notation);
        context.strokeStyle = rgba(color);
        context.fillStyle = rgba(color);
        context.lineWidth = .85;
        const direction = pitch.staff < 0 ? -1 : 1;
        for (let line = direction < 0 ? -2 : 10; (pitch.staff - line) * direction >= 0; line += 2 * direction) {
          const ledger = staffBase - line * lineSpace;
          context.beginPath();
          context.moveTo(noteX - radius * 1.55, ledger);
          context.lineTo(noteX + radius * 1.55, ledger);
          context.stroke();
        }
        if (pitch.accidental) {
          context.font = scoreFont;
          context.textAlign = 'right';
          context.fillText(pitch.accidental, noteX - radius - 1.2, y + lineSpace * .56);
        }
        context.beginPath();
        context.ellipse(noteX, y, radius, radius * .62, -.26, 0, tau);
        context.fill();
        const stem = pitch.staff < 4 ? -1 : 1;
        const stemX = noteX - stem * radius * .86;
        context.beginPath();
        context.moveTo(stemX, y);
        context.lineTo(stemX, y + stem * lineSpace * 3);
        context.stroke();
      }
    }
    context.restore();
  }

  function paintPaperTexture(texture, layout, side, spread, score, step) {
    const width = Math.ceil(layout.half * book.width / bookWidth);
    if (texture.width !== width || texture.height !== book.height) {
      texture.width = width;
      texture.height = book.height;
    }
    const context = texture.getContext('2d');
    context.setTransform(texture.width / layout.half, 0, 0, texture.height / layout.height, 0, 0);
    context.clearRect(0, 0, layout.half, layout.height);
    drawLeaf(context, layout, side < 0 ? layout.half : 0, side, spread, score, step);
  }

  function drawPageShadow(layout, edge, lift) {
    pen.save();
    pen.beginPath();
    tracePaper(pen, layout, layout.mid, -1);
    tracePaper(pen, layout, layout.mid, 1);
    pen.clip();
    const radius = layout.half * (.12 + .25 * lift);
    const shade = pen.createLinearGradient(edge - radius, 0, edge + radius, 0);
    shade.addColorStop(0, rgba(palette.binding, 0));
    shade.addColorStop(.56, rgba(palette.binding, .32 * lift));
    shade.addColorStop(1, rgba(palette.binding, 0));
    pen.fillStyle = shade;
    pen.fillRect(edge - radius, 0, radius * 2, layout.height);
    pen.restore();
  }

  function drawCurl(layout, side, progress) {
    const strips = 30;
    const angle = Math.PI * progress;
    const lift = Math.sin(angle);
    const bend = .97 * lift;
    const hinge = angle - .60 * bend;
    const columns = Array.from({length: strips + 1}, (_, index) => {
      const u = index / strips;
      // Integrate the sheet's changing angle from the fixed spine to the free edge.
      const tangent = hinge + bend * u;
      const across = bend > .0001 ? (Math.sin(tangent) - Math.sin(hinge)) / bend : u * Math.cos(angle);
      const depth = bend > .0001 ? (Math.cos(hinge) - Math.cos(tangent)) / bend : u * lift;
      const scale = 1 + .15 * depth;
      const x = layout.mid + side * layout.half * across * scale;
      const y = ((1 - scale) * .49 - .095 * depth) * layout.height;
      const edges = paperEdges(layout, u);
      return {u, x, y, scale, depth, top: y + scale * edges.top, bottom: y + scale * edges.bottom};
    });
    drawPageShadow(layout, columns.at(-1).x, lift);

    const panelWidth = layout.half / strips;
    const panels = columns.slice(0, -1).map((inner, i) => ({inner, outer: columns[i + 1]}));
    panels.sort((a, b) => a.inner.depth + a.outer.depth - b.inner.depth - b.outer.depth);
    for (const {inner, outer} of panels) {
      const front = side * (outer.x - inner.x) >= 0;
      const faceSide = front ? side : -side;
      const [left, right] = faceSide > 0 ? [inner, outer] : [outer, inner];
      const width = right.x - left.x;
      if (width < .07) continue;

      const texture = front ? frontPaper : backPaper;
      const sourceX = (faceSide > 0 ? inner.u : 1 - outer.u) * texture.width;
      const sourceWidth = texture.width / strips;
      // Draw a little beyond each cut so the curved sheet has no seams between strips.
      const bleed = Math.min(1.15 / width, .6) * sourceWidth;
      const sourceStart = Math.max(0, sourceX - bleed);
      const sourceEnd = Math.min(texture.width, sourceX + sourceWidth + bleed);
      const unit = panelWidth / sourceWidth;
      const scale = (left.scale + right.scale) / 2;
      const leftY = left.y + (left.scale - scale) * layout.height / 2;
      const rightY = right.y + (right.scale - scale) * layout.height / 2;
      pen.save();
      pen.transform(width / panelWidth, (rightY - leftY) / panelWidth, 0, scale, left.x, leftY);
      pen.drawImage(texture, sourceStart, 0, sourceEnd - sourceStart, texture.height,
        (sourceStart - sourceX) * unit, 0, (sourceEnd - sourceStart) * unit, layout.height);
      pen.restore();

      pen.beginPath();
      pen.moveTo(inner.x, inner.top);
      pen.lineTo(outer.x, outer.top);
      if (outer.u === 1) pen.lineTo(outer.x, outer.bottom);
      else pen.moveTo(outer.x, outer.bottom);
      pen.lineTo(inner.x, inner.bottom);
      pen.strokeStyle = rgba(palette.pageEdge, .4 + .25 * lift);
      pen.lineWidth = .9;
      pen.stroke();
    }
  }

  function drawPageFlip(layout, flip, step, now) {
    const {from, to} = flip;
    const turningSide = Math.sign(to - from);
    const oldScore = scoreAt(flip.fromBeat);
    const newScore = scoreAt(flip.toBeat);
    for (const side of [-1, 1]) {
      const revealed = side === turningSide;
      drawBinding(layout, side, revealed ? to : from);
      drawLeaf(pen, layout, layout.mid, side, revealed ? to : from, revealed ? newScore : oldScore, step);
    }
    if (flip.dirty || flip.inkStep !== step || flip.palette !== palette) {
      paintPaperTexture(frontPaper, layout, turningSide, from, oldScore, step);
      paintPaperTexture(backPaper, layout, -turningSide, to, newScore, step);
      Object.assign(flip, {dirty: false, inkStep: step, palette});
    }
    drawCurl(layout, turningSide, smooth((now - flip.started) / pageFlipDuration));
  }

  function drawBook(beat = -1, now = performance.now()) {
    const score = scoreAt(beat);
    const targetSpread = followPlayback ? spreadAt(beat) : openSpread;
    if (targetSpread !== openSpread) flipToSpread(targetSpread, beat, now);
    else if (score !== scoreAt(bookStep)) showSpread(openSpread, beat);
    bookStep = beat;
    if (!bookWidth || !bookHeight) return;
    if (pageFlip && now >= pageFlip.started + pageFlipDuration) {
      const {to, toBeat} = pageFlip;
      pageFlip = null;
      startPageFlip(to, openSpread, toBeat, beat, now);
    }

    const step = beat >= 0 ? beat % loopLength : -1;
    const layout = bookLayout();
    pen.clearRect(0, 0, bookWidth, bookHeight);
    if (pageFlip) {
      drawPageFlip(layout, pageFlip, step, now);
      return;
    }
    for (const side of [-1, 1]) {
      drawBinding(layout, side, openSpread);
      drawLeaf(pen, layout, layout.mid, side, openSpread, score, step);
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const sheet = book.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    portraitTop = Number.parseFloat(getComputedStyle(portrait).paddingBlockStart);
    portraitHeight = Math.max(0, height - portraitTop);
    bookWidth = sheet.width;
    bookHeight = sheet.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    book.width = Math.round(bookWidth * ratio);
    book.height = Math.round(bookHeight * ratio);
    shadowCanvas.width = Math.ceil(width);
    shadowCanvas.height = Math.ceil(height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    readTheme();
    portraitLayout = layoutPortrait();
    render(time);
    drawBook(bookStep);
  }

  function needsFrames(now) {
    return !reducedMotion.matches || transport?.started || pageFlip || now - shakeStarted < shakeLength * 1000;
  }

  function tick(now) {
    frame = 0;
    if (document.hidden) return;
    const delta = lastTime ? (now - lastTime) / 1000 : 0;
    if (!lastTime || delta >= .028) {
      if (!reducedMotion.matches) time += Math.min(delta, .075);
      lastTime = now;
      render(time, now);
    }
    const active = Math.max(-1, activeBeat());
    if (active !== bookStep || pageFlip) drawBook(active, now);
    schedule();
  }

  function schedule() {
    if (!document.hidden && !frame && needsFrames(performance.now())) frame = requestAnimationFrame(tick);
  }

  function hitFacet(x, y) {
    const side = (a, b) => (b.px - a.px) * (y - a.py) - (b.py - a.py) * (x - a.px);
    for (let i = visible.length - 1; i >= 0; i--) {
      const polygon = visible[i];
      if (polygon.alpha < .23) continue;
      const {a, b, c} = polygon;
      const ab = side(a, b), bc = side(b, c), ca = side(c, a);
      if ((ab <= 0 && bc <= 0 && ca <= 0) || (ab >= 0 && bc >= 0 && ca >= 0)) return polygon;
    }
    return null;
  }

  function isLocked(id) {
    return manualNotes.has(id) || presetFacetIds.has(id);
  }

  function showPitch(polygon) {
    const note = polygon && (manualNotes.get(polygon.id) ?? songNotes.find(note => note.id === polygon.id));
    facetPitch.textContent = note?.pitch.label || polygon?.pitch.label || '';
  }

  function chooseFacet(direction) {
    const center = polygon => [(polygon.a.px + polygon.b.px + polygon.c.px) / 3,
      (polygon.a.py + polygon.b.py + polygon.c.py) / 3];
    const origin = direction && selectedFacet ? center(selectedFacet)
      : [portraitLayout.faceCenter, portraitTop + portraitHeight * .48];
    let best = null, distance = Infinity;
    for (const polygon of visible) {
      if (polygon.alpha < .5 || isLocked(polygon.id) || polygon === selectedFacet) continue;
      const [x, y] = center(polygon);
      const deltaX = x - origin[0], deltaY = y - origin[1];
      const forward = direction ? deltaX * direction[0] + deltaY * direction[1] : 0;
      if (direction && forward <= 1) continue;
      const radial = Math.hypot(deltaX, deltaY);
      const score = direction ? radial * (1 + 1.6 * (1 - forward / radial)) : radial;
      if (score >= distance) continue;
      best = polygon;
      distance = score;
    }
    if (best) selectedFacet = best;
    return best;
  }

  function keyboardFacet() {
    if (!selectedFacet || isLocked(selectedFacet.id) || !visible.includes(selectedFacet)) return chooseFacet();
    return selectedFacet;
  }

  function remember() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        notes: Array.from(manualNotes.values(), ({id, step}) => [id, step]),
        preset: selectedPreset,
        presetFacets: songNotes.map(note => note.id),
        spread: followPlayback ? null : openSpread,
      }));
    } catch {
      // Play still works with browser storage disabled.
    }
  }

  function preparePreset(id, savedFacets = []) {
    const preset = presets[id];
    const restoredIds = savedFacets.length === preset.notes.length ? savedFacets : [];
    const picked = new Set();
    const onFace = new Set();
    for (const polygon of visible) {
      if (polygon.alpha < .88) continue;
      const {a, b, c} = polygon;
      const x = (a.px + b.px + c.px) / 3;
      const y = (a.py + b.py + c.py) / 3;
      if (hitFacet(x, y)?.id === polygon.id) onFace.add(polygon.id);
    }

    const notes = [];
    for (const [index, [position, label, alternate]] of preset.notes.entries()) {
      const pitch = pitchByLabel.get(label);
      const restoredId = restoredIds[index];
      let polygon = Number.isInteger(restoredId) ? mesh.polygons[restoredId] : null;
      if (polygon?.pitch.midi !== pitch.midi || polygon.alpha < .23) {
        let best = -Infinity;
        polygon = null;
        // A facet can carry another occurrence of its pitch if the others are in use.
        for (const candidate of facetsByMidi.get(pitch.midi) ?? []) {
          const spread = ((Math.imul(candidate.id + 1, (index + 17) * 15731) >>> 0) % 991) / 991;
          const available = (manualNotes.has(candidate.id) ? -16 : 0) + (picked.has(candidate.id) ? -8 : 0);
          const score = available + (onFace.has(candidate.id) ? 5 : 0) + candidate.front * .65 + spread;
          if (score > best) {
            best = score;
            polygon = candidate;
          }
        }
      }
      if (!polygon) return null;
      picked.add(polygon.id);
      const step = Math.floor(position);
      notes.push({
        id: polygon.id, pitch, step, offset: position - step,
        alternateStep: alternate === null ? null : Math.floor(alternate ?? position),
        preset: id, staccato: preset.staccato, enterAt: 0,
      });
    }
    return notes;
  }

  function installPreset(id, notes) {
    for (const note of songNotes) removeFromScore(note);
    songNotes = notes;
    presetFacetIds.clear();
    for (const note of notes) {
      presetFacetIds.add(note.id);
      addToScore(note);
    }
    selectedPreset = id;
  }

  function playPreset(id) {
    const score = selectedPreset === id ? songNotes : preparePreset(id);
    if (!score?.length) {
      announcement.textContent = 'A note in this preset has no matching facet.';
      return;
    }
    endMusic();
    openSpread = 0;
    followPlayback = true;
    pageFlip = null;
    installPreset(id, score);
    updateBookInfo();
    announcement.textContent = `${presets[id].title} selected. ${loopLength / stepsPerPage} pages. ${presetFacetIds.size} facets selected.`;
    drawBook();
    startAudio(prepareTransport());
    remember();
    render(time);
  }

  function recordFacet(polygon) {
    if (!polygon || isLocked(polygon.id)) return;
    const channel = prepareTransport();
    const position = channel ? Math.max(0, Math.round((audioContext.currentTime - channel.origin) / channel.stepLength)) : 0;
    const note = {id: polygon.id, pitch: polygon.pitch, step: position % loopLength,
      enterAt: position + loopLength, flashUntil: performance.now() + 370};
    manualNotes.set(note.id, note);
    addToScore(note);
    showPitch(polygon);
    announcement.textContent = `${note.pitch.label} recorded on page ${Math.floor(note.step / stepsPerPage) + 1}.`;
    updateBookInfo();
    drawBook(activeBeat());
    startAudio(channel, note);
    remember();
    if (selectedFacet === polygon) chooseFacet();
    render(time);
  }

  function restore() {
    let state;
    try {
      state = JSON.parse(localStorage.getItem(storageKey));
    } catch {
      return;
    }
    if (!state || typeof state !== 'object') return;
    for (const entry of Array.isArray(state.notes) ? state.notes : []) {
      if (!Array.isArray(entry)) continue;
      const [id, step] = entry;
      if (!Number.isInteger(id) || !Number.isInteger(step) || step < 0 || step >= capacity) continue;
      const polygon = mesh.polygons[id];
      if (!polygon || manualNotes.has(id)) continue;
      const note = {id, step, pitch: polygon.pitch, enterAt: 0, flashUntil: 0};
      manualNotes.set(id, note);
      addToScore(note);
    }
    if (typeof state.preset === 'string' && Object.hasOwn(presets, state.preset)) {
      const score = preparePreset(state.preset, Array.isArray(state.presetFacets) ? state.presetFacets : []);
      if (score?.length) installPreset(state.preset, score);
    }
    if (Number.isInteger(state.spread)) {
      openSpread = state.spread;
      followPlayback = false;
    }
    updateBookInfo();
  }

  function facetAtEvent(event) {
    const bounds = canvas.getBoundingClientRect();
    return hitFacet(event.clientX - bounds.left, event.clientY - bounds.top);
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) pressedFacet = facetAtEvent(event);
  });
  canvas.addEventListener('pointercancel', () => { pressedFacet = undefined; });
  canvas.addEventListener('pointermove', event => {
    const polygon = facetAtEvent(event);
    canvas.classList.toggle('has-playable-facet', !!polygon && !isLocked(polygon.id));
    showPitch(polygon);
  });
  canvas.addEventListener('pointerleave', () => showPitch(null));
  canvas.addEventListener('click', event => {
    let polygon = pressedFacet;
    if (event.detail === 0) polygon = keyboardFacet();
    else if (polygon === undefined) polygon = facetAtEvent(event);
    pressedFacet = undefined;
    recordFacet(polygon);
    canvas.classList.remove('has-playable-facet');
  });
  canvas.addEventListener('focus', () => {
    if (!canvas.matches(':focus-visible')) return;
    showPitch(keyboardFacet());
    render(time);
  });
  canvas.addEventListener('blur', () => {
    showPitch(null);
    render(time);
  });
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) recordFacet(keyboardFacet());
      return;
    }
    const directions = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
    if (!directions[event.key]) return;
    event.preventDefault();
    const choice = chooseFacet(directions[event.key]);
    if (choice) {
      showPitch(choice);
      announcement.textContent = `${choice.pitch.label} facet selected.`;
    }
    render(time);
  });
  previous.addEventListener('click', () => turnPage(-1));
  next.addEventListener('click', () => turnPage(1));
  follow.addEventListener('click', () => {
    followPlayback = true;
    const beat = activeBeat();
    flipToSpread(spreadAt(beat), beat, performance.now());
    drawBook(beat);
    announcement.textContent = 'Following playback.';
    remember();
    schedule();
  });
  resume.addEventListener('click', () => startAudio(prepareTransport()));
  reset.addEventListener('click', () => {
    endMusic();
    clearScore();
    showPitch(null);
    shakeStarted = reducedMotion.matches ? -Infinity : performance.now();
    announcement.textContent = 'The score is empty. The music has ended.';
    updateBookInfo();
    drawBook();
    remember();
    render(time);
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    schedule();
  });
  window.addEventListener('pagehide', () => {
    if (!transport) return;
    endMusic();
    pageFlip = null;
    updateBookInfo();
    drawBook();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      pageFlip = null;
      drawBook(activeBeat());
    }
    lastTime = 0;
    schedule();
  });
  theme.addEventListener('change', () => {
    readTheme();
    render(time);
    drawBook(bookStep);
  });
  for (const [id, preset] of Object.entries(presets)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.preset = id;
    button.title = preset.title;
    button.setAttribute('aria-label', preset.title);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => playPreset(id));
    presetControls.append(button);
    presetButtons.set(id, button);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(book);
  restore();
  resize();
  schedule();
}
