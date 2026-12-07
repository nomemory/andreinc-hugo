import { experimentModes } from "./arcade-experiments.js";

const turn = 2 * Math.PI;

function oscilloscopesTrace(ctx, width, sample) {
    ctx.beginPath();
    ctx.moveTo(0, sample(0));
    for (let x = 2; x < width; x += 2) ctx.lineTo(x, sample(x / width));
    ctx.lineTo(width, sample(1));
    ctx.stroke();
}

function oscilloscope(ctx, width, height) {
    const chords = [[1, 5 / 4, 3 / 2], [1, 6 / 5, 3 / 2], [1, 4 / 3, 5 / 3]];
    let chord = 0;
    let phase = 0;

    return {
        tap() { chord = (chord + 1) % chords.length; },
        draw(now, mouse) {
            const middle = height / 2;
            const time = now / 1000;
            phase += ((mouse.over ? mouse.x / width * turn : 0) - phase) * 0.12;

            ctx.strokeStyle = "#dedede";
            ctx.lineWidth = 1;
            for (let y = middle / 2; y < height; y += middle / 2) {
                oscilloscopesTrace(ctx, width, () => y);
            }

            const ratios = chords[chord];
            const wave = (ratio, x, age) => Math.sin(turn * 1.7 * ratio * x - (time - age) * 1.7 * ratio + phase * ratio);
            for (const [index, color] of ["#a2a2a2", "#8c8c8c", "#767676"].entries()) {
                ctx.strokeStyle = color;
                oscilloscopesTrace(ctx, width, (x) => middle + height * 0.17 * wave(ratios[index], x, 0));
            }
            for (const [age, color] of [[0.25, "#c8c8c8"], [0.12, "#969696"], [0, "#222"]]) {
                ctx.strokeStyle = color;
                ctx.lineWidth = age ? 1 : 1.6;
                oscilloscopesTrace(ctx, width, (x) => {
                    return middle + height * 0.12 * (wave(ratios[0], x, age) + wave(ratios[1], x, age) + wave(ratios[2], x, age));
                });
            }
        },
    };
}

function ripples(ctx, width, height) {
    const step = 4;
    const speed = 85;
    const lifetime = Math.hypot(width, height) / speed + 0.75;
    let pool = [];
    let lastDrop = performance.now();

    function drop(x, y, now) {
        if (pool.length === 6) pool.shift();
        pool.push({ x, y, time: now });
        lastDrop = now;
    }

    drop(width * 0.25, height * 0.62, lastDrop - 230);
    drop(width * 0.68, height * 0.36, performance.now());

    return {
        tap(x, y) { drop(x, y, performance.now()); },
        draw(now) {
            pool = pool.filter((drop) => (now - drop.time) / 1000 < lifetime);
            if (now - lastDrop > 1600) {
                drop(width * (0.12 + Math.random() * 0.76), height * (0.22 + Math.random() * 0.56), now);
            }
            const waves = pool.map((drop) => {
                const age = Math.max(0, now - drop.time) / 1000;
                return { x: drop.x, y: drop.y, front: age * speed, strength: 1 / (1 + age * 0.7) };
            });

            for (let y = 0; y < height; y += step) {
                for (let x = 0; x < width; x += step) {
                    let displacement = 0;
                    for (const wave of waves) {
                        const distance = Math.hypot(x - wave.x, y - wave.y) - wave.front;
                        if (distance > 14 || distance < -52) continue;
                        const envelope = Math.max(0, 1 - Math.abs(distance + 15) / 38);
                        displacement += Math.cos(distance * 0.26) * envelope * wave.strength;
                    }
                    const opacity = Math.min(0.7, Math.abs(displacement) * 0.68);
                    if (opacity < 0.05) continue;
                    ctx.fillStyle = displacement > 0 ? `rgba(34, 34, 34, ${opacity})` : `rgba(140, 140, 140, ${opacity})`;
                    ctx.fillRect(x, y, step, step);
                }
            }
        },
    };
}

function polygonHarmonics(sides) {
    const harmonics = [];
    // Linear interpolation between the vertices gives sinc-squared coefficients.
    for (let k = -4; k <= 4; k++) {
        const frequency = 1 + k * sides;
        const angle = Math.PI * frequency / sides;
        const radius = (Math.sin(angle) / angle) ** 2;
        harmonics.push([frequency, radius]);
    }
    return harmonics.sort((first, second) => Math.abs(first[0]) - Math.abs(second[0]));
}

function epicycles(ctx, width, height) {
    const figures = [
        { harmonics: polygonHarmonics(3), rotation: -Math.PI / 2 },
        { harmonics: polygonHarmonics(4), rotation: Math.PI / 4 },
        { harmonics: polygonHarmonics(5), rotation: -Math.PI / 2 },
    ];
    const columns = Math.max(1, Math.min(figures.length, Math.floor(width / 125)));
    const scale = Math.min(height * 0.41, width / columns * 0.43);
    let figure = 0;
    let startedAt = performance.now();

    function next(now) {
        figure = (figure + 1) % figures.length;
        startedAt = now;
    }

    function drawFigure({ harmonics, rotation }, centerX, centerY, phase, sweep) {
        let x = centerX;
        let y = centerY;
        ctx.strokeStyle = "#c6c6c6";
        ctx.lineWidth = 0.8;
        for (const [frequency, radius] of harmonics) {
            const r = radius * scale;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, turn);
            ctx.stroke();

            const angle = phase * frequency + rotation;
            const nextX = x + Math.cos(angle) * r;
            const nextY = y + Math.sin(angle) * r;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(nextX, nextY);
            ctx.stroke();
            x = nextX;
            y = nextY;
        }

        const samples = 112;
        ctx.beginPath();
        for (let sample = 0; sample <= samples; sample++) {
            const time = phase - sweep * (1 - sample / samples);
            let traceX = centerX;
            let traceY = centerY;
            for (const [frequency, radius] of harmonics) {
                const angle = time * frequency + rotation;
                traceX += Math.cos(angle) * radius * scale;
                traceY += Math.sin(angle) * radius * scale;
            }
            if (sample === 0) ctx.moveTo(traceX, traceY);
            else ctx.lineTo(traceX, traceY);
        }
        ctx.strokeStyle = "#444";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#222";
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, turn);
        ctx.fill();
    }

    return {
        tap() { next(performance.now()); },
        draw(now) {
            if (now - startedAt > 11000) next(now);
            const phase = Math.max(0, now - startedAt) / 4400 * turn;
            const sweep = Math.min(phase, turn);
            for (let i = 0; i < columns; i++) {
                drawFigure(figures[(figure + i) % figures.length], width * (i + 0.5) / columns, height / 2, phase + i, sweep);
            }
        },
    };
}

function rule30(ctx, width, height) {
    const size = 4;
    const columns = Math.max(1, Math.floor(width / size));
    const rows = Math.max(1, Math.floor(height / size));
    let history;

    function seed(index) {
        const row = new Uint8Array(columns);
        row[Math.max(0, Math.min(columns - 1, index))] = 1;
        history = [row];
    }

    seed(Math.floor(columns / 2));
    return {
        tap(x) { seed(Math.floor(x / size)); },
        draw() {
            const previous = history[history.length - 1];
            const next = new Uint8Array(columns);
            for (let x = 0; x < columns; x++) {
                next[x] = previous[(x + columns - 1) % columns] ^ (previous[x] | previous[(x + 1) % columns]);
            }
            if (history.length === rows) history.shift();
            history.push(next);

            for (const [y, row] of history.entries()) {
                ctx.fillStyle = `rgba(51, 51, 51, ${0.38 + 0.57 * y / rows})`;
                for (let x = 0; x < columns; x++) {
                    if (row[x]) ctx.fillRect(x * size, y * size, size - 1, size - 1);
                }
            }
        },
    };
}

function pendulumRates([firstAngle, secondAngle, firstSpeed, secondSpeed]) {
    // Both arms have unit length and carry equal point masses.
    const gravity = 12;
    const difference = firstAngle - secondAngle;
    const sine = Math.sin(difference);
    const cosine = Math.cos(difference);
    const firstForce = -2 * gravity * Math.sin(firstAngle) - sine * secondSpeed ** 2;
    const secondForce = -gravity * Math.sin(secondAngle) + sine * firstSpeed ** 2;
    const firstAcceleration = (firstForce - cosine * secondForce) / (2 - cosine ** 2);
    const secondAcceleration = secondForce - cosine * firstAcceleration;
    return [firstSpeed, secondSpeed, firstAcceleration, secondAcceleration];
}

function pendulumStep(state, step) {
    // Fourth-order Runge–Kutta keeps the trace stable as the arms swing.
    const offset = (rates, time) => state.map((value, i) => value + rates[i] * time);
    const first = pendulumRates(state);
    const second = pendulumRates(offset(first, step / 2));
    const third = pendulumRates(offset(second, step / 2));
    const fourth = pendulumRates(offset(third, step));
    return state.map((value, i) => value + step / 6 * (first[i] + 2 * second[i] + 2 * third[i] + fourth[i]));
}

function doublePendulum(ctx, width, height) {
    const pivotY = height / 2;
    const arm = Math.min(height / 5, width / 14);
    const startingAngles = [[2.55, 1.25], [1.4, -2.35], [-2.2, 0.9]];
    let preset = 0;

    function makePendulum(x, angles) {
        return { x, state: [...angles, 0, 0], lastFrame: undefined, trail: [] };
    }

    const left = makePendulum(width / 6, [-1.4 - Math.random() * 1.2, 0.45 + Math.random() * 1.1]);
    const middle = makePendulum(width / 2, startingAngles[preset]);
    const right = makePendulum(width * 5 / 6, [1.1 + Math.random() * 1.35, 1.6 + Math.random() * 1.1]);
    const pendulums = [left, middle, right];

    function drawPendulum(pendulum, now) {
        const { x, trail } = pendulum;
        const elapsed = Math.min(0.06, Math.max(0, now - (pendulum.lastFrame ?? now)) / 1000);
        pendulum.lastFrame = now;
        if (elapsed > 0) {
            for (let step = 0; step < 3; step++) pendulum.state = pendulumStep(pendulum.state, elapsed / 3);
        }

        const [firstAngle, secondAngle] = pendulum.state;
        const jointX = x + arm * Math.sin(firstAngle);
        const jointY = pivotY + arm * Math.cos(firstAngle);
        const tipX = jointX + arm * Math.sin(secondAngle);
        const tipY = jointY + arm * Math.cos(secondAngle);
        if (trail.length === 75) trail.shift();
        trail.push([tipX, tipY]);

        ctx.lineWidth = 1;
        for (let i = 1; i < trail.length; i++) {
            ctx.strokeStyle = `rgba(51, 51, 51, ${0.6 * i / trail.length})`;
            ctx.beginPath();
            ctx.moveTo(...trail[i - 1]);
            ctx.lineTo(...trail[i]);
            ctx.stroke();
        }

        ctx.strokeStyle = "#444";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, pivotY);
        ctx.lineTo(jointX, jointY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = "#333";
        for (const [dotX, dotY, radius] of [[x, pivotY, 2], [jointX, jointY, 2.6], [tipX, tipY, 3.6]]) {
            ctx.beginPath();
            ctx.arc(dotX, dotY, radius, 0, turn);
            ctx.fill();
        }
    }

    return {
        tap() {
            preset = (preset + 1) % startingAngles.length;
            middle.state = [...startingAngles[preset], 0, 0];
            middle.lastFrame = undefined;
            middle.trail.length = 0;
        },
        draw(now) {
            for (const pendulum of pendulums) drawPendulum(pendulum, now);
        },
    };
}

export const visualModes = [
    { name: "Oscilloscope", interval: 25, hint: "click to change chord", create: oscilloscope },
    { name: "Ripples", interval: 30, hint: "click to make a ripple", create: ripples },
    { name: "Epicycles", interval: 25, hint: "click to change figure", create: epicycles },
    { name: "Rule 30", interval: 85, hint: "click to plant a seed", create: rule30 },
    { name: "Double Pendulum", interval: 25, hint: "click to reset the middle pendulum", create: doublePendulum },
    ...experimentModes,
];
