(() => {
    "use strict";

    const BOARD_WIDTH = 8;
    const SQUARES = BOARD_WIDTH ** 2;
    const FRAME_SIZE = SQUARES * 2;
    const title = race => race[0].toUpperCase() + race.slice(1);
    const interpolate = (a, b, fraction) => a + (b - a) * fraction;
    const ease = fraction => fraction * fraction * (3 - 2 * fraction);
    const clampAxis = value => Math.max(0, Math.min(BOARD_WIDTH - 1, value));
    let pauseActive;

    function decode(tape) {
        const levels = Float32Array.from({ length: 36 }, (_, count) =>
            count === 0 ? 0 : 0.84 + Math.log2(count) * 0.25);
        const frames = [];
        for (let offset = 0; offset < tape.length; offset += FRAME_SIZE) {
            const coverage = [0, 0];
            const field = Float32Array.from(tape.slice(offset, offset + FRAME_SIZE), (digit, index) => {
                if (digit === ".") return 0.68; // Occupied with no friendly piece defending it.
                const count = parseInt(digit, 36);
                if (count) coverage[Math.floor(index / SQUARES)]++;
                return levels[count];
            });
            frames.push({ coverage, field });
        }
        return frames;
    }

    function membraneLight(value) {
        const body = Math.min(0.76, Math.max(0, (value - 0.15) * 0.64));
        const edge = Math.max(0, 1 - Math.abs(value - 0.42) * 20) * 0.22;
        const ridge = Math.max(0, 1 - Math.abs(value - 0.83) * 25) * 0.10;
        return body + edge + ridge;
    }

    function renderer(canvas, context, colors) {
        const size = canvas.width;
        const image = context.createImageData(size, size);
        const pixels = image.data;
        const field = new Float32Array(FRAME_SIZE);
        const axis = Float32Array.from({ length: size }, (_, pixel) => (pixel + 0.5) * BOARD_WIDTH / size - 0.5);
        const warpX = new Float32Array(size);
        const warpY = new Float32Array(size);
        const [north, south] = colors;

        return (before, after, fraction, position) => {
            const blend = ease(fraction);
            for (let i = 0; i < field.length; i++) field[i] = interpolate(before[i], after[i], blend);
            for (let i = 0; i < size; i++) {
                const wave = axis[i];
                warpX[i] = 0.115 * Math.sin(wave * 1.6 + position * 0.24) + 0.05 * Math.cos(wave * 3.0 - position * 0.19);
                warpY[i] = 0.105 * Math.sin(wave * 1.9 - position * 0.23) + 0.055 * Math.cos(wave * 2.7 + position * 0.20);
            }
            let pixel = 0;
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const sampleX = clampAxis(axis[x] + warpX[y]);
                    const sampleY = clampAxis(axis[y] + warpY[x]);
                    const x0 = Math.floor(sampleX), x1 = Math.min(x0 + 1, BOARD_WIDTH - 1);
                    const top = Math.floor(sampleY) * BOARD_WIDTH;
                    const bottom = Math.min(top + BOARD_WIDTH, SQUARES - BOARD_WIDTH);
                    const tx = ease(sampleX - x0), ty = ease(sampleY - Math.floor(sampleY));
                    const northLight = membraneLight(interpolate(
                        interpolate(field[top + x0], field[top + x1], tx),
                        interpolate(field[bottom + x0], field[bottom + x1], tx), ty
                    ));
                    const southLight = membraneLight(interpolate(
                        interpolate(field[SQUARES + top + x0], field[SQUARES + top + x1], tx),
                        interpolate(field[SQUARES + bottom + x0], field[SQUARES + bottom + x1], tx), ty
                    ));
                    const opacity = Math.min(0.94, Math.max(northLight, southLight) + Math.min(northLight, southLight) * 0.28);
                    const weight = northLight / (northLight + southLight || 1);
                    const ambient = (x * 27 + y * 19) % 11 * 0.27;
                    pixels[pixel++] = interpolate(13 + ambient, interpolate(south[0], north[0], weight), opacity);
                    pixels[pixel++] = interpolate(17 + ambient, interpolate(south[1], north[1], weight), opacity);
                    pixels[pixel++] = interpolate(29 + ambient, interpolate(south[2], north[2], weight), opacity);
                    pixels[pixel++] = 255;
                }
            }
            context.putImageData(image, 0, 0);
        };
    }

    function turnStartTimes(last, msPerTurn, cues) {
        const holds = new Map();
        for (let i = 0; i < cues.length - 1; i++) {
            const { ply, text } = cues[i];
            const timeUntilNextCue = (cues[i + 1].ply - ply) * msPerTurn;
            const readingTime = Math.min(3800, 900 + text.length * 24);
            holds.set(ply, Math.max(0, readingTime - timeUntilNextCue));
        }
        const times = [0];
        for (let turn = 0; turn < last; turn++) {
            times.push(times[turn] + msPerTurn + (holds.get(turn) ?? 0));
        }
        return times;
    }

    function mount(film) {
        const find = selector => film.querySelector(selector);
        const canvas = find("[data-film-canvas]");
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) return;
        const sides = [...film.querySelectorAll("[data-race]")];
        const names = sides.map(side => title(side.dataset.race));
        const values = sides.map(side => side.querySelector("[data-coverage]"));
        const colors = sides.map(side => getComputedStyle(side).getPropertyValue("--race-color").trim()
            .slice(1).match(/../g).map(channel => parseInt(channel, 16)));
        const winner = names[film.dataset.winner === "north" ? 0 : 1];
        const frames = decode(film.dataset.frames);
        const last = frames.length - 1;
        const play = find("[data-play]");
        const slider = find("[data-film-position]");
        const progress = find("[data-film-progress]");
        const caption = find("[data-commentary-text]");
        const screen = find("[data-film-screen]");
        const legend = find("[data-film-legend]");
        const switchView = find("[data-film-view]");
        const gameScreen = find("[data-film-game-screen]");
        const gameCanvas = find("[data-film-game-canvas]");
        const gameContext = gameCanvas.getContext("2d");
        const gameDetails = find("[data-film-game-details]");
        const gameMove = find("[data-film-game-move]");
        const boardView = window.XhaBoardView;
        const cues = JSON.parse(film.dataset.commentary);
        const notes = Array(frames.length).fill(caption.textContent);
        cues.forEach(({ ply, text }, i) => notes.fill(text, ply, cues[i + 1]?.ply));
        const draw = renderer(canvas, context, colors);
        const msPerTurn = Math.min(330, 33000 / last);
        const starts = turnStartTimes(last, msPerTurn, cues);
        const duration = starts[last];

        let elapsed = 0;
        let position = 0;
        let drawn = -1;
        let displayed = -1;
        let animation = null;
        let gameFrames;
        let showingGame = false;
        slider.max = last;

        function drawGame() {
            const { state, status, label } = gameFrames[displayed];
            boardView.drawPosition({ canvas: gameCanvas, ctx: gameContext, state, check: status.check, flipped: false });
            const turn = status.winner ? `${winner} wins by checkmate` : `${title(state.turn)} to move`;
            gameMove.textContent = label ?? turn;
            const positions = ["north", "south"].map((side, index) => {
                const pieces = state.board.flatMap((piece, square) => piece?.side === side
                    ? `${boardView.pieceName(piece)} ${window.XhaChess.coordinate(square)}` : []);
                return `${title(side)} ${names[index]}: ${pieces.join(", ")}.`;
            });
            gameCanvas.setAttribute("aria-label", [`${turn}.`, ...positions].join(" "));
        }

        function show(next) {
            position = next;
            const current = Math.floor(next);
            if (!showingGame && next !== drawn) {
                const after = Math.min(current + 1, last);
                draw(frames[current].field, frames[after].field, next - current, next);
                drawn = next;
            }
            if (current === displayed) return;
            displayed = current;
            const coverages = frames[current].coverage;
            for (const [i, value] of values.entries()) value.textContent = coverages[i];
            const atEnd = next === last;
            const summary = atEnd ? `${winner} wins by checkmate` :
                current === 0 ? "Opening" : `Turn ${current} of ${last}`;
            slider.value = current;
            slider.setAttribute("aria-valuetext", summary);
            progress.textContent = atEnd ? `${winner} wins` : current === 0 ? summary : `${current} / ${last}`;
            if (caption.textContent !== notes[current]) caption.textContent = notes[current];
            canvas.setAttribute("aria-label",
                `${summary}. ${names[0]} covers ${coverages[0]} squares. ${names[1]} covers ${coverages[1]} squares.`);
            if (showingGame) drawGame();
        }

        function seek(turn) {
            elapsed = starts[turn];
            show(turn);
        }

        function advance(time) {
            elapsed = Math.min(time, duration);
            if (elapsed === duration) {
                show(last);
                return;
            }
            const nextTurn = starts.findIndex(start => start > elapsed);
            // Hold at the annotated position before animating the next turn.
            const blend = Math.max(0, 1 - (starts[nextTurn] - elapsed) / msPerTurn);
            show(nextTurn - 1 + blend);
        }

        function pause() {
            if (animation !== null) cancelAnimationFrame(animation);
            animation = null;
            play.textContent = elapsed === duration ? "Replay" : "Play";
            if (pauseActive === pause) pauseActive = null;
        }

        function start() {
            pauseActive?.();
            if (elapsed === duration) seek(0);
            pauseActive = pause;
            play.textContent = "Pause";
            const offset = elapsed;
            let firstFrame;
            let painted = -Infinity;
            function tick(now) {
                firstFrame ??= now;
                const time = offset + Math.max(0, now - firstFrame);
                if (now - painted >= 30 || time >= duration) {
                    advance(time);
                    painted = now;
                }
                if (elapsed === duration) pause();
                else animation = requestAnimationFrame(tick);
            }
            animation = requestAnimationFrame(tick);
        }

        play.addEventListener("click", () => animation === null ? start() : pause());
        slider.addEventListener("input", () => {
            seek(Number(slider.value));
            pause();
        });
        if (gameContext && boardView && window.XhaReplay) {
            switchView.addEventListener("click", () => {
                if (!gameFrames) {
                    gameFrames = window.XhaReplay.buildTimeline(JSON.parse(film.dataset.gameStart), film.dataset.gameMoves);
                    new ResizeObserver(() => { if (showingGame) drawGame(); }).observe(gameCanvas);
                }
                showingGame = !showingGame;
                switchView.textContent = showingGame ? "Show membranes" : "Show game";
                screen.hidden = legend.hidden = showingGame;
                gameScreen.hidden = gameDetails.hidden = !showingGame;
                if (showingGame) drawGame();
                else show(position);
            });
            switchView.hidden = false;
        }
        show(0);
        for (const value of values) value.hidden = false;
        screen.hidden = false;
        find("[data-film-controls]").hidden = false;
    }

    document.querySelectorAll("[data-xha-films] [data-film]").forEach(mount);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) pauseActive?.();
    });
})();
