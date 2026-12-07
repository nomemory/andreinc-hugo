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
export const maxStartingSpeed = 120;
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

    return (u) => {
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
    };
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
        [0.2, between(20, 36)],
        [0.49, between(52, 65)],
        [0.72, between(74, 109)],
    ])];

    for (let i = 0; i < middleDepths.length; i++) {
        definitions.push(trackCurve([
            [0.17, between(16, 94)],
            [0.30, earlyDepths[i] + between(-8, 8)],
            [0.49, middleDepths[i] + between(-4, 4)],
            [0.69, lateDepths[i] + between(-8, 8)],
            [0.84, between(75, 213)],
        ]));
    }

    definitions.push(trackCurve([
        [between(0.063, 0.076), between(8, 24)],
        [between(0.085, 0.112), -between(1, 15)],
        [0.23, between(141, 211)],
        [0.49, between(223, 246)],
        [0.68, between(184, 246)],
        [0.84, between(140, 216)],
    ]));
    definitions.push(trackCurve([
        [0.19, between(22, 108)],
        [0.35, between(55, 134)],
        [0.49, between(90, 102)],
        [0.62, between(74, 136)],
        [between(0.72, 0.79), -between(15, 43)],
        [0.90, between(104, 173)],
    ]));

    const names = shuffled(philosophers, random);
    return definitions.map((point, i) => ({
        name: names[i],
        point,
        outline: Array.from({ length: 161 }, (_, i) => point(i / 160)),
    }));
}

export function newChallenge(random = Math.random) {
    const speed = minStartingSpeed + Math.floor(random() * (maxStartingSpeed - minStartingSpeed + 1));
    return { speed, tracks: newTracks(random) };
}

function turningPoint(point, upperHeight) {
    const divisions = 200;
    for (let i = 1; i <= divisions; i++) {
        let upper = i / divisions;
        if (point(upper)[1] >= upperHeight) continue;

        let lower = (i - 1) / divisions;
        for (let step = 0; step < 32; step++) {
            const middle = (lower + upper) / 2;
            if (point(middle)[1] < upperHeight) upper = middle;
            else lower = middle;
        }
        return lower;
    }
    return 1;
}

export function createRound(tracks, speed) {
    const upperHeight = heightLimit(speed);
    const balls = tracks.map(({ point }, index) => {
        const end = turningPoint(point, upperHeight);
        const trapped = end < 1;
        const travel = raceTrack((u) => {
            const [x, y] = point(u * end);
            return [x, trapped && u === 1 ? upperHeight : y];
        }, gravity, "", "", [], speed);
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
