const trackEnd = 10;
const jumpCount = 5;

const puzzles = [
  {
    name: 'First landing', start: 8, exit: [2.5, 4], hazards: [],
    a: { min: 0.5, max: 1, step: 0.05, initial: 0.75 },
    b: { min: -1, max: 1, step: 0.25, initial: 0 },
    hint: 'If the robot goes too far left, try raising the offset. The same change affects every jump.',
  },
  {
    name: 'Mind the gap', start: 1, exit: [8, 9], hazards: [[4.5, 5.2]],
    a: { min: 0.75, max: 1.35, step: 0.05, initial: 1 },
    b: { min: 0.5, max: 2, step: 0.25, initial: 1.25 },
    hint: 'With a multiplier of 1, each jump moves by the same amount. Can you step across the gap in one jump?',
  },
  {
    name: 'Switch sides', start: 1.8, exit: [6.5, 7.2], hazards: [[1, 1.6], [3.4, 6.2]],
    a: { min: -1.2, max: -0.5, step: 0.05, initial: -1 },
    b: { min: 6, max: 10, step: 0.25, initial: 8 },
    hint: 'The negative multiplier sends the robot back and forth. Aim for two safe landing areas, one on each side of the wide hazard.',
  },
  {
    name: 'Bounce off zero', start: 9, exit: [3, 3.25], hazards: [[0.1, 1], [3.5, 5]],
    a: { min: 0.8, max: 1.2, step: 0.05, initial: 1 },
    b: { min: -5, max: -2.5, step: 0.25, initial: -3.5 },
    absolute: true,
    hint: 'The absolute value reflects a negative landing back onto the track. Look for an offset that uses that bounce.',
  },
];

const format = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const number = value => format.format(value).replace('-', '−');
const onTrack = x => Math.min(trackEnd, Math.max(0, x));
const position = x => `${100 * x / trackEnd}%`;
const includes = ([left, right], x) => x >= left - 1e-10 && x <= right + 1e-10;
const rangeLabel = ([left, right]) => `${number(left)}–${number(right)}`;

function jump(puzzle, a, b, x) {
  const landing = a * x + b;
  return puzzle.absolute ? Math.abs(landing) : landing;
}

function initGame(game) {
  const get = name => game.querySelector(`[data-${name}]`);
  const level = get('level');
  const multiplier = get('a');
  const offset = get('b');
  const multiplierValue = get('a-value');
  const offsetValue = get('b-value');
  const completedLabel = get('completed');
  const terrain = get('terrain');
  const exitLabel = get('exit');
  const hazardKey = get('hazard-key');
  const hazardsLabel = get('hazards');
  const robot = get('robot');
  const ghost = get('ghost');
  const landings = [...get('landings').children];
  const values = landings.map(landing => landing.querySelector('strong'));
  const formula = get('formula');
  const preview = get('preview');
  const status = get('status');
  const hint = get('hint');
  const runButton = get('run');
  const nextButton = get('next');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const completed = new Set();
  let puzzle;
  let activeRun = null;

  puzzles.forEach(({ name }, index) => level.add(new Option(name, String(index))));

  function updateProgress() {
    completedLabel.textContent = `${completed.size} / ${puzzles.length} cleared`;
  }

  function showBand([left, right], kind) {
    const band = document.createElement('span');
    band.className = 'jump-game-band';
    band.dataset.terrainKind = kind;
    band.style.left = position(left);
    band.style.width = position(right - left);
    terrain.append(band);
  }

  function resetRun() {
    const interrupted = activeRun;
    activeRun = null;
    interrupted?.animation?.cancel();

    const a = multiplier.valueAsNumber;
    const b = offset.valueAsNumber;
    multiplierValue.textContent = number(a);
    offsetValue.textContent = number(b);
    const variable = a === 1 ? 'x' : a === -1 ? '−x' : `${number(a)}x`;
    const expression = b === 0 ? variable : `${variable} ${b < 0 ? '−' : '+'} ${number(Math.abs(b))}`;
    formula.textContent = `f(x) = ${puzzle.absolute ? `|${expression}|` : expression}`;

    const first = jump(puzzle, a, b, puzzle.start);
    preview.textContent = `First landing ${number(first)}`;
    ghost.hidden = first < 0 || first > trackEnd;
    ghost.style.left = position(onTrack(first));
    robot.style.left = position(puzzle.start);
    values.forEach((value, index) => { value.textContent = index ? '–' : number(puzzle.start); });
    landings.forEach(landing => { delete landing.dataset.landingResult; });

    runButton.disabled = false;
    runButton.textContent = 'Run 5 jumps';
    nextButton.hidden = true;
    status.textContent = 'Land in the exit on jump five.';
  }

  function choosePuzzle() {
    puzzle = puzzles[Number(level.value)];
    for (const [control, settings] of [[multiplier, puzzle.a], [offset, puzzle.b]]) {
      const { min, max, step, initial } = settings;
      Object.assign(control, { min, max, step, value: initial });
    }
    terrain.replaceChildren();
    showBand(puzzle.exit, 'exit');
    puzzle.hazards.forEach(hazard => showBand(hazard, 'hazard'));
    exitLabel.textContent = rangeLabel(puzzle.exit);
    hazardKey.hidden = puzzle.hazards.length === 0;
    hazardsLabel.textContent = puzzle.hazards.map(rangeLabel).join(', ');
    hint.textContent = puzzle.hint;
    hint.parentElement.open = false;
    resetRun();
  }

  async function animateJump(run, from, to) {
    const start = onTrack(from);
    const end = onTrack(to);
    robot.style.left = position(end);
    if (reducedMotion.matches) return;
    run.animation = robot.animate([
      { left: position(start), transform: 'translate(-50%, 0)' },
      { left: position((start + end) / 2), transform: 'translate(-50%, -2rem)' },
      { left: position(end), transform: 'translate(-50%, 0)' },
    ], { duration: 370, easing: 'ease-in-out' });
    // Changing the puzzle or a slider cancels the animation and invalidates the run.
    await run.animation.finished.catch(() => {});
  }

  async function play() {
    if (activeRun) return;
    resetRun();
    const run = {};
    activeRun = run;
    const { valueAsNumber: a } = multiplier;
    const { valueAsNumber: b } = offset;
    const currentPuzzle = puzzle;
    let x = currentPuzzle.start;

    ghost.hidden = true;
    runButton.disabled = true;
    runButton.textContent = 'Jumping…';
    let missed = false;
    for (let index = 1; index <= jumpCount; index += 1) {
      const landing = jump(currentPuzzle, a, b, x);
      status.textContent = `Jump ${index} of ${jumpCount}`;
      await animateJump(run, x, landing);
      if (activeRun !== run) return;
      x = landing;
      values[index].textContent = number(x);
      const offTrack = !includes([0, trackEnd], x);
      if (offTrack || currentPuzzle.hazards.some(hazard => includes(hazard, x))) {
        missed = true;
        landings[index].dataset.landingResult = 'hazard';
        status.textContent = `Jump ${index} ${offTrack ? 'left the track' : 'hit a hazard'} at ${number(x)}. Adjust the function and try again.`;
        break;
      }
    }

    if (!missed && includes(currentPuzzle.exit, x)) {
      completed.add(Number(level.value));
      updateProgress();
      landings[jumpCount].dataset.landingResult = 'exit';
      status.textContent = `Made it! The fifth jump landed in the exit at ${number(x)}.`;
      nextButton.hidden = Number(level.value) === puzzles.length - 1;
    } else if (!missed) {
      const side = x < currentPuzzle.exit[0] ? 'left' : 'right';
      status.textContent = `The fifth jump landed at ${number(x)}, ${side} of the exit. Adjust the function and try again.`;
    }
    activeRun = null;
    runButton.disabled = false;
    runButton.textContent = 'Run again';
  }

  level.addEventListener('change', choosePuzzle);
  multiplier.addEventListener('input', resetRun);
  offset.addEventListener('input', resetRun);
  runButton.addEventListener('click', play);
  nextButton.addEventListener('click', () => {
    level.selectedIndex += 1;
    choosePuzzle();
    runButton.focus();
  });

  updateProgress();
  choosePuzzle();
}

document.querySelectorAll('[data-jumping-robot]').forEach(initGame);
