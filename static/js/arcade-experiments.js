function gray(value) {
    const channel = Math.round(value);
    return `rgb(${channel}, ${channel}, ${channel})`;
}

function doubleSlit(ctx, width, height) {
    const midline = height / 2;
    const wall = width * 0.23;
    const screen = width * 0.68;
    const screenWidth = width - screen - 6;
    const distances = [0.23, 0.36, 0.49];
    const wavelength = Math.max(2.5, height * height / (14 * (screen - wall)));
    const crestSpacing = Math.max(8, wavelength);
    let setting = 1;
    let gap = distances[setting] * height;

    return {
        tap() { setting = (setting + 1) % distances.length; },
        draw(now) {
            gap += (distances[setting] * height - gap) * 0.14;
            const upperSlit = midline - gap / 2;
            const lowerSlit = midline + gap / 2;
            const travel = (now * 0.042) % crestSpacing;

            ctx.save();
            ctx.beginPath();
            ctx.rect(wall, 0, screen - wall, height);
            ctx.clip();
            ctx.strokeStyle = "#b3b3b3";
            ctx.lineWidth = 0.65;
            for (const slit of [upperSlit, lowerSlit]) {
                const limit = Math.hypot(screen - wall, Math.max(slit, height - slit));
                for (let radius = travel; radius < limit; radius += crestSpacing) {
                    ctx.beginPath();
                    ctx.arc(wall, slit, radius, -Math.PI / 2, Math.PI / 2);
                    ctx.stroke();
                }
            }
            ctx.restore();

            ctx.beginPath();
            ctx.strokeStyle = "#b3b3b3";
            ctx.lineWidth = 0.8;
            for (let x = travel; x < wall - 2; x += crestSpacing) {
                ctx.moveTo(x, 12);
                ctx.lineTo(x, height - 12);
            }
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = "#444";
            ctx.lineWidth = 2;
            for (const [from, to] of [[4, upperSlit - 3], [upperSlit + 3, lowerSlit - 3], [lowerSlit + 3, height - 4]]) {
                ctx.moveTo(wall, from);
                ctx.lineTo(wall, to);
            }
            ctx.stroke();

            // The optical path difference determines the intensity on the screen.
            const distanceToScreen = screen - wall;
            for (let y = 6; y < height - 6; y++) {
                const upperPath = Math.hypot(distanceToScreen, y - upperSlit);
                const lowerPath = Math.hypot(distanceToScreen, y - lowerSlit);
                const intensity = Math.cos(Math.PI * (upperPath - lowerPath) / wavelength) ** 2;
                ctx.fillStyle = gray(42 + 198 * intensity);
                ctx.fillRect(screen, y, screenWidth, 1);
            }
            ctx.strokeStyle = "#666";
            ctx.lineWidth = 1;
            ctx.strokeRect(screen, 6, screenWidth, height - 12);
        },
    };
}

function caustics(ctx, width, height) {
    const waveNumber = 2 * Math.PI / Math.max(height * 0.52, width / 14);
    const surface = height * 0.30;
    const floor = Math.floor(height * 0.78);
    const bandHeight = Math.floor(height * 0.16);
    const binWidth = 3;
    const intensities = new Float32Array(Math.ceil(width / binWidth));
    const amplitudes = [0.055, 0.08, 0.10];
    const waterIndex = 1.333;
    let setting = 0;
    let amplitude = height * amplitudes[setting];

    return {
        tap() { setting = (setting + 1) % amplitudes.length; },
        draw(now) {
            amplitude += (height * amplitudes[setting] - amplitude) * 0.13;
            intensities.fill(0);
            const time = now / 900;
            const wave = (x) => Math.sin(waveNumber * x - time) + 0.36 * Math.sin(2 * waveNumber * x + 0.62 * time);

            ctx.beginPath();
            ctx.strokeStyle = "rgba(51, 51, 51, 0.17)";
            ctx.lineWidth = 0.7;
            for (let x = -24; x <= width + 24; x += 2) {
                const y = surface + amplitude * wave(x);
                const slope = amplitude * waveNumber * (Math.cos(waveNumber * x - time) + 0.72 * Math.cos(2 * waveNumber * x + 0.62 * time));
                const normalAngle = Math.atan(-slope);
                // Snell's law, with angles measured from the surface normal.
                const refractedAngle = normalAngle + Math.asin(Math.sin(-normalAngle) / waterIndex);
                const landing = x + (floor - y) * Math.tan(refractedAngle);
                const bin = landing / binWidth;
                const index = Math.floor(bin);
                const fraction = bin - index;
                if (index >= 0 && index < intensities.length) intensities[index] += 1 - fraction;
                if (index + 1 >= 0 && index + 1 < intensities.length) intensities[index + 1] += fraction;
                if (x % 8 === 0) {
                    ctx.moveTo(x, 4);
                    ctx.lineTo(x, y);
                    ctx.lineTo(landing, floor);
                }
            }
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, surface + amplitude * wave(0));
            for (let x = 2; x <= width; x += 2) ctx.lineTo(x, surface + amplitude * wave(x));
            ctx.strokeStyle = "#444";
            ctx.lineWidth = 1.4;
            ctx.stroke();

            for (let i = 0; i < intensities.length; i++) {
                ctx.fillStyle = gray(72 + 177 * (1 - Math.exp(-0.45 * intensities[i])));
                ctx.fillRect(i * binWidth, floor, Math.min(binWidth, width - i * binWidth), bandHeight);
            }
        },
    };
}

// Sample more densely near the release point, where a bead can start at rest.
const defaultRaceSampleCount = 144;
const defaultRaceSamples = Array.from({ length: defaultRaceSampleCount }, (_, i) => ((i + 1) / defaultRaceSampleCount) ** 2);

export function raceTrack(point, gravity, color, ball, dash = [], initialSpeed = 0, parameters = defaultRaceSamples) {
    const [startX, startY] = point(0);
    const samples = [{ x: startX, y: startY, time: 0, speed: initialSpeed }];

    for (const u of parameters) {
        const [x, y] = point(u);
        const previous = samples.at(-1);
        const speed = Math.sqrt(Math.max(0, initialSpeed ** 2 + 2 * gravity * (y - startY)));
        // On each straight segment the acceleration is constant.
        const time = previous.time + 2 * Math.hypot(x - previous.x, y - previous.y) / (previous.speed + speed);
        samples.push({ x, y, time, speed });
    }

    return { samples, finishTime: samples.at(-1).time, color, ball, dash };
}

export function racePosition(samples, elapsed) {
    let lower = 0;
    let upper = samples.length - 1;
    while (upper - lower > 1) {
        const middle = Math.floor((lower + upper) / 2);
        if (samples[middle].time < elapsed) lower = middle;
        else upper = middle;
    }
    const start = samples[lower];
    const end = samples[upper];
    const duration = end.time - start.time;
    const timeFraction = Math.max(0, Math.min(1, (elapsed - start.time) / duration));
    const speed = start.speed + (end.speed - start.speed) * timeFraction;
    // The distance fraction uses the average speed so far, relative to the segment average.
    const progress = timeFraction * (start.speed + speed) / (start.speed + end.speed);
    return [start.x + (end.x - start.x) * progress, start.y + (end.y - start.y) * progress];
}

function brachistochrone(ctx, width, height) {
    const finishAngle = 4.5;
    const runFactor = finishAngle - Math.sin(finishAngle);
    const radius = Math.min(height * 0.37, width * 0.85 / runFactor);
    const run = radius * runFactor;
    const drop = radius * (1 - Math.cos(finishAngle));
    const left = (width - run) / 2;
    const top = height * 0.12;
    const angularSpeed = 2.7;
    const gravity = radius * angularSpeed ** 2;
    const profile = (depth) => (u) => [left + run * u, top + drop * depth(u)];
    // All four beads slide under the same gravity, without friction.
    const tracks = [
        raceTrack(profile((u) => u), gravity, "#999", "#f5f5f5"),
        raceTrack(profile((u) => u + 0.145 * Math.sin(2 * Math.PI * u)), gravity, "#777", "#aaa", [4, 3]),
        raceTrack(profile((u) => 1 - (1 - u) ** 3), gravity, "#777", "#777"),
        raceTrack((u) => {
            const angle = u * finishAngle;
            return [left + radius * (angle - Math.sin(angle)), top + radius * (1 - Math.cos(angle))];
        }, gravity, "#444", "#333"),
    ];
    const duration = Math.max(...tracks.map((track) => track.finishTime)) + 0.85;
    let startedAt;

    function bead(x, y, fill) {
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, 2 * Math.PI);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = "#333";
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    return {
        tap() { startedAt = undefined; },
        draw(now) {
            if (startedAt === undefined || now - startedAt > 1000 * duration) startedAt = now;
            const elapsed = (now - startedAt) / 1000;

            for (const track of tracks) {
                ctx.beginPath();
                ctx.moveTo(left, top);
                for (const point of track.samples) ctx.lineTo(point.x, point.y);
                ctx.strokeStyle = track.color;
                ctx.lineWidth = 1.3;
                ctx.setLineDash(track.dash);
                ctx.stroke();
            }
            ctx.setLineDash([]);
            for (const track of tracks) bead(...racePosition(track.samples, elapsed), track.ball);
        },
    };
}

export const experimentModes = [
    { name: "Double Slit", interval: 30, hint: "click to change slit spacing", create: doubleSlit },
    { name: "Caustics", interval: 30, hint: "click to change the waves", create: caustics },
    { name: "Brachistochrone", interval: 25, hint: "click to restart the race", create: brachistochrone },
];
