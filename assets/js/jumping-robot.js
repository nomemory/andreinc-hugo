import { puzzles } from './jumping-robot-puzzles.js';
import { createSound } from './jumping-robot-sound.js';

const trackEnd = 10;
const tolerance = 1e-10;
const jumpHeight = 1.6;
const wheelHeight = 0.5;
const robotHalfWidth = 0.4;
const failureLabels = { gap: 'hit a hazard', 'off-track': 'left the track', wheel: 'hit the balance wheel' };
const waves = { sine: Math.sin, cosine: Math.cos };
const stageThemes = ['industrial', 'factory', 'greenhouse'];
const stageVents = { industrial: 'vent', factory: 'factory-vent', greenhouse: 'greenhouse-vent' };
const jumpLabels = { upcoming: 'upcoming', current: 'in progress', landed: 'landed', hazard: 'failed', exit: 'reached the exit' };
const playbackSpeeds = [[0.25, '¼×'], [0.5, '½×'], [1, '1×'], [2, '2×']];
const splashQuotes = [
  'Put your last answer back into the machine.',
  'It’s the same function all the way down.',
];
const tex = String.raw;

const format = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const number = value => format.format(value).replace('-', '−');
const onTrack = x => Math.min(trackEnd, Math.max(0, x));
const position = x => `${100 * x / trackEnd}%`;
const includes = ([left, right], x) => x >= left - tolerance && x <= right + tolerance;
const rowLabel = index => String.fromCharCode(65 + index);
const windAt = (puzzle, row) => puzzle.rows?.[row]?.wind ?? puzzle.wind;
const waveLanding = (wave, amplitude, frequency, x) => trackEnd / 2 + amplitude * wave(2 * Math.PI * frequency * x);

function portalsOnRow(puzzle, row) {
  return (puzzle.portals ?? []).flatMap(({ x, radius, rows }, index) => {
    const side = rows.indexOf(row);
    if (side < 0) return [];
    return [{ label: `(${rowLabel(index)})`, x, range: [x - radius, x + radius], partnerRow: rows[1 - side] }];
  });
}

function landingExpression(puzzle, row, turn, previous, landing) {
  const rounded = [previous, landing].some(value => Math.abs(value * 100 - Math.round(value * 100)) > tolerance);
  return `f(${number(previous)})${windAt(puzzle, row) ? ` + w(${turn})` : ''} ${rounded ? '≈' : '='} `;
}

function jump(puzzle, a, b, x, turn, row = 0) {
  const { rule } = puzzle;
  let landing = a * x + b;
  let wrap = 0;
  switch (rule?.kind) {
    case 'sine':
    case 'cosine':
      landing = waveLanding(waves[rule.kind], a, b, x);
      break;
    case 'piecewise-wave':
      landing = waveLanding(includes(rule.cosineRange, x) ? Math.cos : Math.sin, a, b, x);
      break;
    case 'absolute':
      landing = Math.abs(landing);
      break;
    case 'double-fold':
      landing = Math.abs(Math.abs(landing) - rule.fold);
      break;
    case 'piecewise':
      landing = x + (x < rule.cutoff - tolerance ? a : b);
      break;
    case 'wrap': {
      // An exact multiple can round just below the wrap point.
      const laps = Math.floor((landing + tolerance) / trackEnd);
      landing = Math.max(0, landing - laps * trackEnd);
      wrap = Math.sign(laps);
      break;
    }
  }
  return { landing: landing + (windAt(puzzle, row)?.value(turn) ?? 0), wrap };
}

function addOffset(term, offset) {
  return offset ? `${term} ${offset < 0 ? '−' : '+'} ${number(Math.abs(offset))}` : term;
}

function describeFormula(puzzle, a, b, math = false, compact = false) {
  const { rule } = puzzle;
  const wave = name => `${trackEnd / 2} + ${number(a)} ${math ? '\\' + name : name}(${math ? tex`2\pi\cdot` : '2π ·'} ${number(b)}x)`;
  const variable = a === 1 ? 'x' : a === -1 ? '−x' : `${number(a)}x`;
  const expression = addOffset(variable, b);
  function cases(first, firstWhen, second, secondWhen) {
    if (!math) return `f(x) = ${first}  ${firstWhen}\nf(x) = ${second}  ${secondWhen}`;
    const branch = (expression, condition) => compact
      ? tex`\begin{aligned}&${expression}\\[-0.2em]&\quad ${condition}\end{aligned}`
      : `${expression} & ${condition}`;
    return tex`f(x)=\begin{cases}${branch(first, firstWhen)}\\${branch(second, secondWhen)}\end{cases}`;
  }
  switch (rule?.kind) {
    case 'sine': return `f(x) = ${wave('sin')}`;
    case 'cosine': return `f(x) = ${wave('cos')}`;
    case 'piecewise-wave': {
      const [left, right] = rule.cosineRange.map(number);
      const interval = math ? tex`${left}\le x\le ${right}` : `${left} ≤ x ≤ ${right}`;
      return cases(wave('cos'), interval, wave('sin'), math ? tex`\text{otherwise}` : 'otherwise');
    }
    case 'absolute': return `f(x) = |${expression}|`;
    case 'double-fold': return math
      ? tex`f(x)=\bigl\lvert\lvert${expression}\rvert-${number(rule.fold)}\bigr\rvert`
      : `f(x) = ||${expression}| − ${number(rule.fold)}|`;
    case 'wrap': return `f(x) = (${expression}) ${math ? tex`\bmod` : 'mod'} ${trackEnd}`;
    case 'piecewise': {
      const cutoff = number(rule.cutoff);
      return cases(addOffset('x', a), `x < ${cutoff}`, addOffset('x', b), math ? tex`x\ge ${cutoff}` : `x ≥ ${cutoff}`);
    }
    default: return `f(x) = ${expression}`;
  }
}

function loadStageAsset(url) {
  const image = new Image();
  image.src = url;
  const asset = { image, result: undefined };
  asset.ready = image.decode().then(
    () => { asset.result = url; },
    () => { asset.result = null; },
  );
  return asset;
}

const interpolate = (from, to, progress) => from + (to - from) * progress;

function wheelRange({ center, reach }, turn, progress = 1) {
  const left = turn % 2 ? center - reach : center;
  const previous = turn === 1 ? left : center - (turn % 2 ? 0 : reach);
  const current = interpolate(previous, left, progress);
  return [current, current + reach];
}

function jumpPath(from, to, wrap) {
  const start = onTrack(from);
  const end = onTrack(to);
  const launch = { time: 0, x: start, height: 0, opacity: 1 };
  const landing = { time: 1, x: end, height: 0, opacity: 1 };
  if (!wrap) return [launch, { time: 0.5, x: (start + end) / 2, height: jumpHeight, opacity: 1 }, landing];
  const edge = wrap > 0 ? trackEnd : 0;
  return [launch, { time: 0.49, x: edge, height: jumpHeight, opacity: 0 },
    { time: 0.5, x: trackEnd - edge, height: jumpHeight, opacity: 0 }, landing];
}

// Every constraint is linear on a path segment. Intersect the portions in
// which the robot is low enough and inside both edges of the moving wheel.
function firstWheelContact(row, path, turn) {
  let first = null;
  for (const wheel of row.wheels ?? []) {
    for (let index = 1; index < path.length; index += 1) {
      const start = path[index - 1];
      const end = path[index];
      if (start.opacity === 0 && end.opacity === 0) continue;
      const [leftBefore, rightBefore] = wheelRange(wheel, turn, start.time);
      const [leftAfter, rightAfter] = wheelRange(wheel, turn, end.time);
      let low = 0;
      let high = 1;
      for (const [before, after] of [
        [start.x + robotHalfWidth - leftBefore, end.x + robotHalfWidth - leftAfter],
        [rightBefore - start.x + robotHalfWidth, rightAfter - end.x + robotHalfWidth],
        [wheelHeight - start.height, wheelHeight - end.height],
      ]) {
        if (before < 0 && after < 0) {
          low = Infinity;
          break;
        }
        if (before < 0) low = Math.max(low, before / (before - after));
        else if (after < 0) high = Math.min(high, before / (before - after));
      }
      if (low > high) continue;

      const time = interpolate(start.time, end.time, low);
      if (!first || time < first.time) {
        first = {
          time,
          x: interpolate(start.x, end.x, low),
          height: interpolate(start.height, end.height, low),
          opacity: interpolate(start.opacity, end.opacity, low),
        };
      }
      break;
    }
  }
  return first;
}

function collision(row, x, turn) {
  const touches = ([left, right]) => includes([left - robotHalfWidth, right + robotHalfWidth], x);
  if (row.hazards?.some(touches)) return 'gap';
  return row.wheels?.some(wheel => touches(wheelRange(wheel, turn))) ? 'wheel' : null;
}

function resolveLanding(puzzle, from, x, turn) {
  const { rows } = puzzle;
  if (!includes([0, trackEnd], x)) return { row: from, x, failure: 'off-track' };
  const failure = collision(rows[from], x, turn);
  if (failure) return { row: from, x, failure };
  const portal = portalsOnRow(puzzle, from).find(({ range }) => includes(range, x));
  if (!portal) return { row: from, x, failure: null };

  // Only trigger one portal per landing. The partner is an arrival point for this jump.
  const { partnerRow: row, x: arrival } = portal;
  return { row, x: arrival, failure: collision(rows[row], arrival, turn), portal: portal.label };
}

function initGame(game) {
  game.style.setProperty('--jump-wheel-height', `${wheelHeight}rem`);
  game.style.setProperty('--jump-robot-width', position(2 * robotHalfWidth));
  game.style.setProperty('--jump-row-slots', Math.max(...puzzles.map(puzzle => puzzle.rows.length)));
  game.style.setProperty('--jump-trail-height', `${jumpHeight}rem`);
  const get = (name, container = game) => container.querySelector(`[data-${name}]`);
  const levelButton = get('level-button');
  const levelName = get('level-name');
  const levelNumber = get('level-number');
  const previousLevel = get('previous-level');
  const nextLevel = get('next-level');
  const levelPicker = get('level-picker');
  const pickerGroups = get('picker-groups', levelPicker);
  const pickerCard = get('picker-card');
  const multiplier = get('a');
  const offset = get('b');
  const multiplierLabel = get('a-label');
  const offsetLabel = get('b-label');
  const multiplierValue = get('a-value');
  const offsetValue = get('b-value');
  const completedLabel = get('completed');
  const rowsRoot = get('rows');
  const windHint = get('wind-hint');
  const rowTemplate = get('row-template');
  const robot = get('robot');
  const robotX = get('robot-x');
  const ghost = get('ghost');
  const robotGhost = get('robot-ghost');
  const ghostX = get('ghost-x');
  const jumpStrip = get('jump-strip');
  const formula = get('formula');
  const preview = get('preview');
  const calculation = get('calculation');
  const completion = get('completion');
  const completionNext = get('completion-next');
  const speed = get('speed');
  const status = get('status');
  const runButton = get('run');
  const solutionButton = get('show-solution');
  const soundButton = get('sound');
  const loading = get('loading');
  const loadingLevel = get('loading-level');
  const loadingX = get('loading-x');
  const splash = get('splash');
  const splashX = get('splash-x');
  const startButton = get('start-game');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrowFormula = window.matchMedia('(max-width: 480px)');
  const artBase = new URL(game.dataset.artBase, document.baseURI);
  const sound = createSound(artBase);
  const stageAssets = new Map();
  const completed = new Set();
  const levels = [];
  let selectedLevel = 0;
  let puzzle;
  let tracks;
  let jumpSlots;
  let exitDoor;
  let exitMarker;
  let stageRequest;
  let soundEnabled = false;
  let activeRun = null;
  const trackObserver = new ResizeObserver(() => {
    for (const row of tracks) {
      layoutPortalLabels(row);
      drawTrail(row);
    }
  });

  for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = difficulty;
    const grid = document.createElement('div');
    grid.className = 'jump-game-picker-grid';
    for (const item of puzzles) {
      if (item.difficulty !== difficulty) continue;
      const index = levels.length;
      const label = String(index + 1).padStart(2, '0');
      const theme = stageThemes[index % stageThemes.length];
      const button = pickerCard.content.firstElementChild.cloneNode(true);
      button.dataset.theme = theme;
      get('picker-number', button).textContent = label;
      get('picker-name', button).textContent = item.name;
      get('picker-jumps', button).textContent = `${item.jumps} jumps`;
      levels.push({ puzzle: item, theme, label, button, badge: get('picker-cleared', button) });
      button.addEventListener('click', () => {
        levelPicker.close();
        if (index !== selectedLevel) choosePuzzle(index);
        levelButton.focus();
      });
      grid.append(button);
    }
    group.append(heading, grid);
    pickerGroups.append(group);
  }

  function prepareStage(theme) {
    const request = {};
    stageRequest = request;
    game.dataset.theme = theme;
    loadingLevel.textContent = puzzle.name;
    loadingX.textContent = number(puzzle.start);

    const sharedArt = ['robot', 'portal', 'exit', 'wheel'];
    const art = [...sharedArt.map(name => [name, name]), ['stage', theme], ['vent', stageVents[theme]]].map(([kind, name]) => {
      if (!stageAssets.has(name)) stageAssets.set(name, loadStageAsset(new URL(name + '.webp', artBase).href));
      return { kind, asset: stageAssets.get(name) };
    });

    function showArt(kind, asset) {
      const property = '--jump-' + kind + '-art';
      if (asset.result) game.style.setProperty(property, 'url("' + asset.result + '")');
      else game.style.removeProperty(property);
    }

    function setLoading(pending) {
      loading.hidden = !pending;
      game.toggleAttribute('data-loading-active', pending);
      if (pending) rowsRoot.setAttribute('aria-busy', 'true');
      else rowsRoot.removeAttribute('aria-busy');
      runButton.disabled = pending;
      solutionButton.disabled = pending;
    }

    const pending = art.filter(({ asset }) => asset.result === undefined);
    setLoading(pending.length !== 0);
    for (const { kind, asset } of art) {
      if (asset.result !== undefined) showArt(kind, asset);
      else asset.ready.then(() => {
        if (stageRequest === request) showArt(kind, asset);
      });
    }
    if (pending.length) Promise.all(pending.map(({ asset }) => asset.ready)).then(() => {
      if (stageRequest === request) setLoading(false);
    });
  }

  function updateProgress() {
    completedLabel.textContent = `${completed.size} / ${puzzles.length} cleared`;
    levels.forEach(({ badge }, index) => { badge.hidden = !completed.has(index); });
  }

  function positionBand(band, [left, right]) {
    band.style.left = position(left);
    band.style.width = position(right - left);
  }

  function showBand(terrain, kind, range) {
    const band = document.createElement('span');
    band.className = 'jump-game-band';
    band.dataset.terrainKind = kind;
    if (range) positionBand(band, range);
    terrain.append(band);
    return band;
  }

  function layoutPortalLabels({ track, portalLabels }) {
    if (!portalLabels.length) return;

    const width = track.clientWidth;
    const halfLabel = portalLabels[0].label.offsetWidth / 2;
    const spacing = 2 * halfLabel + 3;
    const centers = portalLabels.map(({ x }) => width * x / trackEnd);
    const separated = [];
    for (const [index, center] of centers.entries()) {
      separated.push(Math.max(center, index ? separated[index - 1] + spacing : halfLabel));
    }

    // Keep every badge on one baseline. If the last badge hits the edge,
    // move its neighbors back just far enough to keep them from overlapping.
    let right = width - halfLabel;
    for (let index = separated.length - 1; index >= 0; index -= 1) {
      const { label } = portalLabels[index];
      const center = Math.min(separated[index], right);
      const shift = center - centers[index];
      label.style.setProperty('--jump-portal-label-shift', `${shift}px`);
      label.style.setProperty('--jump-portal-pointer-length', `${Math.hypot(shift, 6)}px`);
      label.style.setProperty('--jump-portal-pointer-angle', `${Math.atan2(shift, 6)}rad`);
      right = center - spacing;
    }
  }

  function drawTrail({ trail, paths }) {
    const width = trail.clientWidth;
    const height = trail.clientHeight;
    if (!width || !height) return;

    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * scale);
    const pixelHeight = Math.round(height * scale);
    if (trail.width !== pixelWidth) trail.width = pixelWidth;
    if (trail.height !== pixelHeight) trail.height = pixelHeight;
    const context = trail.getContext('2d');
    if (!context) return;
    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!paths.length) return;

    context.strokeStyle = getComputedStyle(game).getPropertyValue('--jump-accent').trim();
    context.lineJoin = 'round';
    context.lineCap = 'round';
    paths.forEach((path, index) => {
      const current = index === paths.length - 1;
      context.globalAlpha = current ? 0.55 : 0.24;
      context.lineWidth = current ? 2 : 1.5;
      context.beginPath();
      path.forEach((frame, point) => {
        const x = width * frame.x / trackEnd;
        const y = height - 2 - (height - 4) * frame.height / jumpHeight;
        if (!point || (!frame.opacity && !path[point - 1].opacity)) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.stroke();
    });
  }

  function buildRow({ exit, hazards = [], wheels = [] }, index) {
    const row = rowTemplate.content.firstElementChild.cloneNode(true);
    const track = get('track', row);
    const terrain = get('terrain', row);
    row.style.setProperty('--jump-floor-position', `${100 * (index + 1) / (puzzle.rows.length + 1)}%`);
    track.dataset.track = rowLabel(index);
    const rule = puzzle.rule;
    const cutoffs = rule?.kind === 'piecewise' ? [rule.cutoff] : rule?.cosineRange ?? [];
    for (const x of cutoffs) {
      const cutoff = document.createElement('span');
      cutoff.className = 'jump-game-cutoff';
      cutoff.style.left = position(x);
      track.append(cutoff);
    }
    const label = get('row-name', row);
    label.textContent = `Row ${rowLabel(index)}`;
    label.hidden = puzzle.rows.length === 1;

    const wind = windAt(puzzle, index);
    const windIndicator = get('wind', row);
    const windArrow = get('wind-arrow', row);
    const windValue = get('wind-value', row);
    const vent = get('vent', row);
    const ventArrow = get('vent-arrow', row);
    get('row-header', row).hidden = !wind && label.hidden;
    if (wind) {
      vent.hidden = false;
      windIndicator.id = `${rowsRoot.id}-wind-${index}`;
      vent.setAttribute('aria-controls', windIndicator.id);
      vent.setAttribute('aria-label', puzzle.rows.length > 1 ? `Wind information for row ${rowLabel(index)}` : 'Wind information');
      get('wind-formula', row).textContent = `w(n) = ${wind.formula}`;
      vent.addEventListener('click', () => {
        const expanded = windIndicator.hidden;
        windIndicator.hidden = !expanded;
        vent.setAttribute('aria-expanded', String(expanded));
        vent.title = expanded ? 'Hide wind information' : 'Show wind information';
      });
    }

    if (exit) {
      exitDoor = showBand(terrain, 'exit', exit);
      exitMarker = document.createElement('span');
      exitMarker.className = 'jump-game-exit-marker';
      exitMarker.textContent = 'Exit';
      exitMarker.style.left = position((exit[0] + exit[1]) / 2);
      track.append(exitMarker);
    }
    for (const range of hazards) showBand(terrain, 'hazard', range);
    const portalLabels = portalsOnRow(puzzle, index).sort((a, b) => a.x - b.x).map(({ range, x, label: letter }) => {
      const band = showBand(terrain, 'portal', range);
      band.dataset.portalLetter = letter;
      const label = document.createElement('span');
      label.className = 'jump-game-portal-label';
      label.textContent = letter;
      band.append(label);
      return { x, label };
    });
    const wheelBands = wheels.map(wheel => ({
      wheel,
      band: showBand(terrain, 'wheel'),
    }));
    rowsRoot.append(row);
    return { track, portalLabels, wheelBands, wind, windIndicator, windArrow, windValue, ventArrow, trail: get('trail', row), paths: [] };
  }

  function positionWheels(turn, progress = 1, run, duration) {
    const animations = [];
    for (const { wheelBands } of tracks) {
      for (const { wheel, band } of wheelBands) {
        const range = wheelRange(wheel, turn, progress);
        positionBand(band, range);
        const [leftBefore] = wheelRange(wheel, turn, 0);
        if (run && leftBefore !== range[0]) {
          animations.push(animate(run, band, [{ left: position(leftBefore) }, { left: position(range[0]) }], duration));
        }
      }
    }
    return animations;
  }

  function showWind(turn) {
    for (const { track, wind, windIndicator, windArrow, windValue, ventArrow } of tracks) {
      if (!wind) continue;
      const shift = wind.value(turn);
      const value = `${shift > 0 ? '+' : ''}${number(shift)}`;
      const direction = shift < 0 ? 'left' : shift > 0 ? 'right' : 'calm';
      const description = shift ? `${value} toward the ${direction}` : 'calm';
      track.dataset.windDirection = direction;
      ventArrow.textContent = shift < 0 ? '←' : shift > 0 ? '→' : '↔';
      windArrow.dataset.direction = direction;
      windValue.textContent = value;
      windIndicator.setAttribute('aria-label', `Wind w(n) = ${wind.formula}. Jump ${turn}, ${description}.`);
    }
  }

  function buildJumpStrip() {
    const slots = Array.from({ length: puzzle.jumps }, (_, index) => {
      const element = document.createElement('li');
      const label = document.createElement('span');
      const value = document.createElement('span');
      label.className = 'jump-game-jump-number';
      label.textContent = index + 1;
      value.className = 'jump-game-jump-value';
      element.append(label, value);
      return { element, value };
    });
    jumpStrip.replaceChildren(...slots.map(({ element }) => element));
    return slots;
  }

  function setJumpState(turn, state, x) {
    const { element, value } = jumpSlots[turn - 1];
    const landing = x === undefined ? '' : number(x);
    value.textContent = landing;
    element.dataset.jumpState = state;
    element.setAttribute('aria-label', `Jump ${turn}, ${jumpLabels[state]}${landing ? ` at ${landing}` : ''}`);
    if (state === 'current') element.setAttribute('aria-current', 'step');
    else element.removeAttribute('aria-current');
  }

  function showJumpRule(a = multiplier.valueAsNumber, b = offset.valueAsNumber) {
    if (window.katex) {
      window.katex.render(describeFormula(puzzle, a, b, true, narrowFormula.matches).replaceAll('−', '-'), formula, {
        displayMode: true,
        throwOnError: false,
      });
    } else {
      formula.textContent = describeFormula(puzzle, a, b);
    }
  }

  function resetRun() {
    const interrupted = activeRun;
    activeRun = null;
    interrupted?.animations.forEach(animation => animation.cancel());
    sound.stop();
    calculation.hidden = true;
    completion.textContent = '';
    completionNext.hidden = true;
    exitDoor.removeAttribute('data-exit-open');
    showWind(1);
    positionWheels(1);
    for (const row of tracks) {
      row.paths.length = 0;
      drawTrail(row);
    }

    const { valueAsNumber: a } = multiplier;
    const { valueAsNumber: b } = offset;
    for (const [control, output] of [[multiplier, multiplierValue], [offset, offsetValue]]) {
      const { valueAsNumber: value } = control;
      const min = Number(control.min);
      const progress = (value - min) / (Number(control.max) - min);
      output.textContent = number(value);
      control.style.setProperty('--jump-range-fill', `${100 * progress}%`);
    }
    showJumpRule(a, b);

    const { landing: first, wrap } = jump(puzzle, a, b, puzzle.start, 1);
    preview.textContent = `First landing ${number(first)}${wrap ? ' after wrap' : ''}`;
    ghost.hidden = first < 0 || first > trackEnd;
    ghost.style.left = position(onTrack(first));
    robot.style.left = position(puzzle.start);
    robot.style.removeProperty('transform');
    robotX.textContent = number(puzzle.start);
    tracks[0].track.append(ghost, robot);
    robot.hidden = false;
    robotGhost.hidden = true;
    exitMarker.hidden = false;
    jumpSlots.forEach((_, index) => setJumpState(index + 1, 'upcoming'));

    runButton.disabled = !loading.hidden;
    runButton.textContent = 'Launch';
    status.textContent = '';
  }

  function choosePuzzle(index) {
    levels[selectedLevel].button.removeAttribute('aria-current');
    selectedLevel = index;
    const level = levels[index];
    level.button.setAttribute('aria-current', 'true');
    puzzle = level.puzzle;
    levelNumber.textContent = level.label;
    levelName.textContent = puzzle.name;
    levelName.title = puzzle.name;
    previousLevel.disabled = index === 0;
    nextLevel.disabled = index === levels.length - 1;
    const kind = puzzle.rule?.kind;
    const piecewise = kind === 'piecewise';
    const wave = waves[kind] || kind === 'piecewise-wave';
    multiplierLabel.textContent = wave ? 'Amplitude' : piecewise ? 'Step below' : 'Multiplier';
    offsetLabel.textContent = wave ? 'Frequency' : piecewise ? 'Step at/above' : 'Offset';
    for (const [control, settings] of [[multiplier, puzzle.a], [offset, puzzle.b]]) {
      const { min, max, step, initial } = settings;
      Object.assign(control, { min, max, step, value: initial });
    }
    trackObserver.disconnect();
    rowsRoot.replaceChildren();
    tracks = puzzle.rows.map(buildRow);
    windHint.hidden = !tracks.some(track => track.wind);
    for (const row of tracks) {
      layoutPortalLabels(row);
      trackObserver.observe(row.track);
    }
    jumpSlots = buildJumpStrip();
    resetRun();
    prepareStage(level.theme);
  }

  function animate(run, element, keyframes, duration) {
    if (reducedMotion.matches || duration <= 0) return;
    const animation = element.animate(keyframes, { duration, easing: 'ease-in-out' });
    run.animations.add(animation);
    animation.updatePlaybackRate(Number(speed.value));
    // A slider or puzzle change cancels the animation and invalidates the run.
    return animation.finished.catch(() => {}).finally(() => run.animations.delete(animation));
  }

  const robotTransform = height => `translate(-50%, ${-height}rem)`;

  function animateJump(run, path, wrap, turn, impact) {
    const end = impact ?? path.at(-1);
    const duration = (wrap ? 500 : 370) * end.time;
    robot.style.left = position(end.x);
    robot.style.transform = robotTransform(end.height);
    const animation = positionWheels(turn, end.time, run, duration);
    if (duration > 0) {
      const frames = [...path.filter(frame => frame.time < end.time), end].map(frame => ({
        left: position(frame.x),
        transform: robotTransform(frame.height),
        opacity: frame.opacity,
        offset: frame.time / end.time,
      }));
      animation.push(animate(run, robot, frames, duration));
    }
    return Promise.all(animation);
  }

  async function teleport(run, outcome, turn) {
    if (!reducedMotion.matches) sound.play('portal');
    await animate(run, robot, [
      { transform: 'translateX(-50%) scale(1)', opacity: 1 },
      { transform: 'translateX(-50%) scale(0.2)', opacity: 0 },
    ], 150);
    if (activeRun !== run) return;
    robot.style.left = position(outcome.x);
    robotX.textContent = number(outcome.x);
    tracks[outcome.row].track.append(robot);
    status.textContent = `Jump ${turn} took portal ${outcome.portal} to ${number(outcome.x)} on row ${rowLabel(outcome.row)}.`;
    await animate(run, robot, [
      { transform: 'translateX(-50%) scale(0.2)', opacity: 0 },
      { transform: 'translateX(-50%) scale(1.13)', opacity: 1, offset: 0.75 },
      { transform: 'translateX(-50%) scale(1)', opacity: 1 },
    ], 210);
  }

  async function evaporate(run, row, x, failure, height = 0) {
    const endHeight = height + (failure === 'gap' || failure === 'off-track' ? -2.15 : 0.8);
    await animate(run, robot, [
      { transform: robotTransform(height), opacity: 1, filter: 'blur(0)' },
      { transform: `${robotTransform(endHeight)} scale(0.65)`, opacity: 0, filter: 'blur(4px)' },
    ], 420);
    if (activeRun !== run) return;
    robot.hidden = true;
    if (failure === 'off-track') return;

    const track = tracks[row].track;
    robotGhost.style.left = position(x);
    robotGhost.style.transform = robotTransform(height);
    ghostX.textContent = number(x);
    track.append(robotGhost);
    robotGhost.hidden = false;
  }

  async function enterExit(run, x, [left, right]) {
    const center = position((left + right) / 2);
    exitDoor.setAttribute('data-exit-open', '');
    sound.play('exit');
    await animate(run, robot, [
      { left: position(x), transform: 'translateX(-50%) scale(1)', opacity: 1, transformOrigin: '50% 100%' },
      { left: center, transform: 'translateX(-50%) scale(0.7)', opacity: 1, offset: 0.55, transformOrigin: '50% 100%' },
      { left: center, transform: 'translateX(-50%) scale(0.3)', opacity: 0, transformOrigin: '50% 100%' },
    ], 520);
  }

  async function play(solution = null) {
    if (!splash.hidden || !loading.hidden || (activeRun && !solution)) return;
    if (solution) {
      multiplier.valueAsNumber = solution.a;
      offset.valueAsNumber = solution.b;
    }
    resetRun();
    const run = { animations: new Set() };
    activeRun = run;
    const { valueAsNumber: a } = multiplier;
    const { valueAsNumber: b } = offset;
    const currentPuzzle = puzzle;
    const jumpCount = currentPuzzle.jumps;
    const exitRow = currentPuzzle.rows.findIndex(row => row.exit);
    const exit = currentPuzzle.rows[exitRow].exit;
    let row = 0;
    let x = currentPuzzle.start;

    ghost.hidden = true;
    exitMarker.hidden = true;
    runButton.disabled = true;
    runButton.textContent = 'Jumping…';
    let missed = false;
    for (let index = 1; index <= jumpCount; index += 1) {
      const { landing, wrap } = jump(currentPuzzle, a, b, x, index, row);
      const path = jumpPath(x, landing, wrap);
      const impact = firstWheelContact(currentPuzzle.rows[row], path, index);
      const outcome = impact ? { row, x: impact.x, failure: 'wheel' } : resolveLanding(currentPuzzle, row, landing, index);
      showWind(index);
      setJumpState(index, 'current');
      status.textContent = `${solution ? 'Solution · ' : ''}Jump ${index} of ${jumpCount}${wrap ? ' · wraparound' : ''}`;
      calculation.hidden = false;
      const rowText = currentPuzzle.rows.length > 1 ? `Row ${rowLabel(row)} · ` : '';
      calculation.textContent = `${rowText}Jump ${index} · ${landingExpression(currentPuzzle, row, index, x, landing)}${number(landing)}`;
      await animate(run, calculation, [{ opacity: 0.3 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], 390);
      if (activeRun !== run) return;
      if (!reducedMotion.matches) sound.play('jump');
      await animateJump(run, path, wrap, index, impact);
      if (activeRun !== run) return;
      const trailRow = tracks[row];
      trailRow.paths.push(impact ? [...path.filter(frame => frame.time < impact.time), impact] : path);
      drawTrail(trailRow);
      robotX.textContent = number(impact?.x ?? landing);
      x = outcome.x;
      if (outcome.portal) {
        await teleport(run, outcome, index);
        if (activeRun !== run) return;
        row = outcome.row;
      }
      if (outcome.failure) {
        missed = true;
        setJumpState(index, 'hazard', x);
        sound.play('hazard');
        const where = currentPuzzle.rows.length > 1 ? ` on row ${rowLabel(row)}` : '';
        const failure = outcome.failure;
        const message = failureLabels[failure];
        status.textContent = `Jump ${index} ${message} at ${number(x)}${where}. Adjust the function and try again.`;
        await evaporate(run, row, x, failure, impact?.height);
        if (activeRun !== run) return;
        break;
      }
      const finalExit = index === jumpCount && row === exitRow && includes(exit, x);
      setJumpState(index, finalExit ? 'exit' : 'landed', landing);
      if (!outcome.portal && !finalExit && !reducedMotion.matches) sound.play('landing');
    }

    if (!missed && row === exitRow && includes(exit, x)) {
      if (!solution) {
        completed.add(selectedLevel);
        updateProgress();
      }
      await enterExit(run, x, exit);
      if (activeRun !== run) return;
      robot.hidden = true;
      calculation.hidden = true;
      status.textContent = solution?.explanation ?? '';
      if (solution && !nextLevel.disabled) completionNext.hidden = false;
      else completion.textContent = solution ? 'Solution complete' : 'Level completed';
    } else if (!missed && row !== exitRow) {
      status.textContent = `The last jump landed on row ${rowLabel(row)}. The exit is on row ${rowLabel(exitRow)}.`;
    } else if (!missed) {
      const side = x < exit[0] ? 'left' : 'right';
      status.textContent = `The last jump landed at ${number(x)}, ${side} of the exit. Adjust the function and try again.`;
    }
    activeRun = null;
    runButton.disabled = false;
    runButton.textContent = 'Launch again';
  }

  startButton.addEventListener('click', () => {
    splash.hidden = true;
    game.querySelectorAll('[data-await-start]').forEach(control => { control.inert = false; });
    levelButton.focus({ preventScroll: true });
  });
  levelButton.addEventListener('click', () => {
    levelPicker.showModal();
    levels[selectedLevel].button.focus();
  });
  narrowFormula.addEventListener('change', () => showJumpRule());
  multiplier.addEventListener('input', resetRun);
  offset.addEventListener('input', resetRun);
  speed.addEventListener('click', () => {
    const current = playbackSpeeds.findIndex(([rate]) => rate === Number(speed.value));
    const [rate, label] = playbackSpeeds[(current + 1) % playbackSpeeds.length];
    speed.value = String(rate);
    speed.textContent = label;
    speed.setAttribute('aria-label', `Playback speed ${label}`);
    activeRun?.animations.forEach(animation => animation.updatePlaybackRate(rate));
  });
  soundButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    sound.setEnabled(soundEnabled);
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.title = soundEnabled ? 'Turn sound off' : 'Turn sound on';
  });
  runButton.addEventListener('click', () => play());
  solutionButton.addEventListener('click', () => play(puzzle.solution));
  completionNext.addEventListener('click', () => {
    if (completionNext.hidden || nextLevel.disabled) return;
    choosePuzzle(selectedLevel + 1);
    levelButton.focus();
  });
  previousLevel.addEventListener('click', () => {
    choosePuzzle(selectedLevel - 1);
    if (previousLevel.disabled) nextLevel.focus();
  });
  nextLevel.addEventListener('click', () => {
    choosePuzzle(selectedLevel + 1);
    if (nextLevel.disabled) previousLevel.focus();
  });

  updateProgress();
  get('splash-quote').textContent = splashQuotes[Math.floor(Math.random() * splashQuotes.length)];
  choosePuzzle(0);
  splashX.textContent = number(puzzle.start);
}

document.querySelectorAll('[data-jumping-robot]').forEach(initGame);
