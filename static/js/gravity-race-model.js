import { racePosition, raceTrack } from "./arcade-experiments.js";

export const course = {
    width: 760,
    height: 384,
    startX: 48,
    startY: 72,
    finishX: 663,
    finishY: 192,
};

const gravity = 114;
const run = course.finishX - course.startX;
const drop = course.finishY - course.startY;
const minStartingSpeed = 10;
export const maxStartingSpeed = 300;
const samplesPerSegment = 256;
const segmentFractions = Array.from({ length: samplesPerSegment - 1 }, (_, i) =>
    (1 - Math.cos(Math.PI * (i + 1) / samplesPerSegment)) / 2);
const philosophers = [
    "Socrates", "Plato", "Aristotle", "Epicurus", "Seneca", "Epictetus", "Hypatia",
    "Confucius", "Zhuangzi", "Nāgārjuna", "Avicenna", "Averroes", "Montaigne",
    "Spinoza", "Hume", "Kant", "Kierkegaard", "Nietzsche", "Simone Weil",
    "Hannah Arendt", "Beauvoir", "Wittgenstein", "Camus", "Diogenes",
];

export function heightLimit(speed) {
    return course.startY - speed ** 2 / (2 * gravity);
}

function slopeBetween(a, b) {
    return (b[1] - a[1]) / (b[0] - a[0]);
}

function trackCurve(nodes) {
    // The shared first segment gives every ball the same initial direction.
    const knots = [[0, 0], [0.055, 0.055 * drop], ...nodes, [1, drop]];
    const secants = knots.slice(1).map((point, i) => slopeBetween(knots[i], point));
    const slopes = knots.map((_, i) => {
        if (i < 2) return drop;
        const left = secants[i - 1];
        const right = secants[i] ?? left;
        return left * right > 0 ? 2 * left * right / (left + right) : 0;
    });

    function point(u) {
        let i = 0;
        while (i < knots.length - 2 && u > knots[i + 1][0]) i++;
        const [from, lower] = knots[i];
        const [to, upper] = knots[i + 1];
        const length = to - from;
        const t = (u - from) / length;
        const t2 = t * t;
        const t3 = t2 * t;
        const depth = (2 * t3 - 3 * t2 + 1) * lower + (t3 - 2 * t2 + t) * length * slopes[i]
            + (-2 * t3 + 3 * t2) * upper + (t3 - t2) * length * slopes[i + 1];
        return [course.startX + u * run, course.startY + depth];
    }

    return { point, knots };
}

function shuffled(values, random) {
    const result = values.slice();
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function newTracks(random) {
    const between = (from, to) => from + (to - from) * random();
    const earlyDepths = shuffled([48, 101, 156], random);
    const lateDepths = shuffled([76, 128, 180], random);
    const middleDepths = shuffled([28, 122, 172], random);
    const definitions = [trackCurve([
        [0.2, between(12, 42)],
        [0.49, between(32, 90)],
        [0.72, between(59, 114)],
    ])];

    for (let i = 0; i < middleDepths.length; i++) {
        const depthOffset = between(-12, 43);
        definitions.push(trackCurve([
            [0.17, between(16, 94)],
            [0.30, earlyDepths[i] + depthOffset + between(-8, 8)],
            [0.49, middleDepths[i] + depthOffset + between(-4, 4)],
            [0.69, lateDepths[i] + depthOffset + between(-8, 8)],
            [0.84, between(75, 213)],
        ]));
    }

    const shallowDepthOffset = between(-12, 30);
    definitions.push(
        // A short climb followed by a gentler descent can pay off with a strong push.
        trackCurve([
            [between(0.071, 0.095), -between(1, 16)],
            [0.16, between(26, 38)],
            [0.38, between(84, 106)],
            [0.53, between(108, 132)],
            [0.70, between(122, 141)],
            [0.88, between(123, 140)],
        ]),
        trackCurve([
            [0.079, between(7, 9)],
            [between(0.108, 0.147), -between(0.8, 6)],
            [0.23, between(32, 49)],
            [0.38, between(77, 94)],
            [0.53, between(106, 122)],
            [0.67, between(123, 136)],
            [0.84, between(126, 137)],
        ]),
        // One route follows the course's cycloid after the launch ramp; the other is shallower.
        trackCurve([
            [0.15, between(121, 135)],
            [0.23, between(159, 177)],
            [0.40, between(199, 215)],
            [0.55, between(213, 227)],
            [0.72, between(199, 215)],
            [0.87, between(166, 183)],
        ]),
        trackCurve([
            [0.15, between(85, 109)],
            [0.26, between(130, 149) + shallowDepthOffset / 2],
            [0.44, between(157, 176) + shallowDepthOffset],
            [0.61, between(171, 190) + shallowDepthOffset],
            [0.77, between(154, 174) + shallowDepthOffset / 2],
            [0.91, between(133, 149)],
        ]),
    );

    const names = shuffled(philosophers, random);
    return shuffled(definitions, random).map(({ point, knots }, i) => ({
        name: names[i],
        point,
        knots,
        outline: Array.from({ length: 161 }, (_, i) => point(i / 160)),
    }));
}

export function newChallenge(random = Math.random) {
    const speed = minStartingSpeed + Math.floor(random() * (maxStartingSpeed - minStartingSpeed + 1));
    return { speed, tracks: newTracks(random) };
}

function turningPoint({ point, knots }, upperHeight) {
    // Each segment is monotone, so its ending height reveals any unreachable crest.
    for (let i = 1; i < knots.length; i++) {
        const [u, depth] = knots[i];
        if (course.startY + depth > upperHeight) continue;

        let upper = u;
        let lower = knots[i - 1][0];
        for (let step = 0; step < 32; step++) {
            const middle = (lower + upper) / 2;
            if (point(middle)[1] <= upperHeight) upper = middle;
            else lower = middle;
        }
        return lower;
    }
    return 1;
}

function trackParameters(knots, end) {
    const boundaries = knots.slice(1).map(([u]) => u).filter((u) => u < end);
    boundaries.push(end);
    const parameters = [];
    let from = 0;
    for (const to of boundaries) {
        // Include each crest exactly and place extra samples close to it on both sides.
        for (const fraction of segmentFractions) {
            parameters.push(from + (to - from) * fraction);
        }
        parameters.push(to);
        from = to;
    }
    return parameters;
}

export function createRound(tracks, speed) {
    const upperHeight = heightLimit(speed);
    const balls = tracks.map((track, index) => {
        const end = turningPoint(track, upperHeight);
        const trapped = end < 1;
        const parameters = trackParameters(track.knots, end);
        const travel = raceTrack((u) => {
            const [x, y] = track.point(u);
            return [x, trapped && u === end ? upperHeight : y];
        }, gravity, "", "", [], speed, parameters);
        return { index, trapped, ...travel };
    });
    const order = balls.filter((ball) => !ball.trapped).sort((a, b) => a.finishTime - b.finishTime);
    return { balls, order };
}

export function ballPosition(track, elapsed) {
    if (!track.trapped) return racePosition(track.samples, elapsed);

    // The starting gate acts as a backstop when a trapped ball rolls back.
    const period = 2 * track.finishTime;
    const phase = elapsed % period;
    return racePosition(track.samples, Math.min(phase, period - phase));
}
