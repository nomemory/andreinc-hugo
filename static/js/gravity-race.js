import { ballPosition, course, createRound, maxStartingSpeed, newChallenge } from "./gravity-race-model.js";

const previewWidth = 216;
const previewHeight = 86;
const previewScale = (previewHeight - 8) / course.height;
const selectedBallColor = "#c62828";
const start = [course.startX, course.startY];
const roundCount = 10;
const winPoints = 5;
const playbackRate = 1.35;

function makePath(points) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
    return path;
}

function drawBall(ctx, [x, y], radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#f5f5f5";
    ctx.lineWidth = 0.9;
    ctx.stroke();
}

function drawPreview(ctx, path, position, selected) {
    ctx.resetTransform();
    ctx.clearRect(0, 0, previewWidth, previewHeight);
    const center = (previewWidth - course.width * previewScale) / 2;
    ctx.setTransform(previewScale, 0, 0, previewScale, center, 4);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#777";
    ctx.stroke(path);
    drawBall(ctx, position, 15, selected ? selectedBallColor : "#222");
}

function setupGravityRace(figure) {
    const canvas = figure.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const speedDisplay = figure.querySelector("[data-speed-display]");
    const speedMeter = figure.querySelector("[data-speed-meter]");
    speedMeter.max = String(maxStartingSpeed);
    const roundDisplay = figure.querySelector("[data-round]");
    const scoreDisplay = figure.querySelector("[data-score]");
    const finalScore = figure.querySelector("[data-final-score]");
    const run = figure.querySelector("[data-run]");
    const status = figure.querySelector("[data-race-status]");
    const legend = figure.querySelector("[data-race-tracks]");
    let { tracks, speed } = newChallenge();
    let paths = tracks.map((track) => makePath(track.outline));
    let round;
    let elapsed = 0;
    let previousFrame;
    let highlighted = -1;
    let roundNumber = 1;
    let score = 0;
    let phase = "betting";

    const cards = tracks.map((_, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-pressed", "false");
        const preview = document.createElement("canvas");
        preview.width = previewWidth;
        preview.height = previewHeight;
        preview.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        const time = document.createElement("span");
        time.className = "gravity-race-time";
        button.append(preview, label, time);
        legend.append(button);
        button.addEventListener("click", () => {
            if (phase !== "betting") return;
            highlighted = i;
            status.textContent = "Your pick: " + tracks[i].name + ".";
            syncControls();
            draw();
        });
        return { button, ctx: preview.getContext("2d"), label, time };
    });

    function drawGuides() {
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
        ctx.fillStyle = "#f5f5f5";
        ctx.fillRect(0, 0, course.width, course.height);
        ctx.fillStyle = "#444";
        ctx.font = "bold 32px monospace";
        ctx.fillText("α", course.startX - 25, course.startY - 6);
        ctx.fillText("Ω", course.finishX + 12, course.finishY + 10);
        ctx.strokeStyle = "#777";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(course.finishX, course.finishY - 12);
        ctx.lineTo(course.finishX, course.finishY + 12);
        ctx.stroke();
    }

    function draw() {
        drawGuides();
        const first = round?.order[0];
        const winner = first && elapsed >= first.finishTime ? first.index : -1;
        const positions = tracks.map((_, i) => round ? ballPosition(round.balls[i], elapsed) : start);
        const drawOrder = tracks.map((_, i) => i).filter((i) => i !== highlighted);
        if (highlighted >= 0) drawOrder.push(highlighted);

        for (const i of drawOrder) {
            ctx.globalAlpha = highlighted < 0 || highlighted === i ? 1 : 0.32;
            ctx.strokeStyle = i === highlighted ? "#222" : "#767676";
            ctx.lineWidth = i === highlighted ? 2.8 : 1.4;
            ctx.stroke(paths[i]);
            ctx.setLineDash([]);
        }
        ctx.globalAlpha = 1;

        for (const i of drawOrder) {
            const slot = round?.finishSlots.get(i);
            const parked = slot && elapsed >= round.balls[i].finishTime;
            const point = parked ? slot : positions[i];
            const selected = i === highlighted;
            const emphasized = selected || i === winner;
            const color = selected ? selectedBallColor : (emphasized ? "#171717" : "#5c5c5c");
            drawBall(ctx, point, emphasized ? 6.1 : 4.7, color);
        }

        for (const [i, card] of cards.entries()) {
            drawPreview(card.ctx, paths[i], positions[i], i === highlighted);
            card.button.toggleAttribute("data-winner", i === winner);
            const ball = round?.balls[i];
            let outcome = "";
            if (ball && elapsed >= ball.finishTime) {
                outcome = ball.trapped ? "Turned back" : ball.finishTime.toFixed(2) + " s";
            }
            if (i === winner) outcome = "1st · " + outcome;
            if (card.time.textContent !== outcome) card.time.textContent = outcome;
        }
    }

    function syncControls() {
        roundDisplay.textContent = roundNumber + " / " + roundCount;
        scoreDisplay.textContent = String(score);
        speedDisplay.textContent = speed + " / " + maxStartingSpeed;
        speedMeter.value = String(speed);
        const gray = Math.round(222 * (1 - speed / maxStartingSpeed));
        speedMeter.style.setProperty("--speed-tone", `rgb(${gray} ${gray} ${gray})`);
        for (const [i, card] of cards.entries()) {
            card.label.textContent = tracks[i].name;
            card.button.disabled = phase !== "betting";
            card.button.setAttribute("aria-pressed", String(highlighted === i));
        }
        run.disabled = phase === "racing" || (phase === "betting" && highlighted < 0);
        const labels = {
            betting: "Place bet and run",
            racing: "Race in progress",
            result: "Next round",
            finished: "Play again",
        };
        run.textContent = labels[phase];
    }

    function prepareRound() {
        ({ tracks, speed } = newChallenge());
        paths = tracks.map((track) => makePath(track.outline));
        round = undefined;
        elapsed = 0;
        highlighted = -1;
        previousFrame = undefined;
        phase = "betting";
        finalScore.hidden = true;
        finalScore.textContent = "";
        status.textContent = "Pick a winner.";
        syncControls();
        draw();
    }

    function finishRound() {
        const winner = round.order[0];
        const correct = winner.index === highlighted;
        if (correct) score += winPoints;
        phase = roundNumber === roundCount ? "finished" : "result";
        status.textContent = tracks[winner.index].name + " reached Ω first in " + winner.finishTime.toFixed(2) + " s. "
            + (correct ? "Correct bet. +" + winPoints + " points." : "Bet missed.");
        if (phase === "finished") {
            finalScore.textContent = "Final score: " + score + " / " + (roundCount * winPoints);
            finalScore.hidden = false;
        }
        syncControls();
    }

    function animate(now) {
        elapsed += Math.min(0.1, (now - (previousFrame ?? now)) / 1000) * playbackRate;
        previousFrame = now;
        draw();
        if (elapsed < round.duration) {
            requestAnimationFrame(animate);
        } else {
            finishRound();
        }
    }

    run.addEventListener("click", () => {
        if (phase === "result") {
            roundNumber++;
            prepareRound();
            return;
        }
        if (phase === "finished") {
            roundNumber = 1;
            score = 0;
            prepareRound();
            return;
        }
        if (phase !== "betting" || highlighted < 0) return;

        round = createRound(tracks, speed);
        round.duration = round.order.at(-1).finishTime + 0.6;
        round.finishSlots = new Map(round.order.map((ball, i) => [
            ball.index,
            [course.finishX + 18 + (i % 4) * 15, course.finishY + 23 + Math.floor(i / 4) * 15],
        ]));
        phase = "racing";
        status.textContent = "Bet locked on " + tracks[highlighted].name + ".";
        syncControls();
        requestAnimationFrame(animate);
    });

    function resize() {
        const scale = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.round(canvas.clientWidth * scale);
        const height = Math.round(canvas.clientHeight * scale);
        if (!width || !height) return;
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        ctx.setTransform(width / course.width, 0, 0, height / course.height, 0, 0);
        draw();
    }

    syncControls();
    resize();
    new ResizeObserver(resize).observe(canvas);
}

for (const figure of document.querySelectorAll("[data-gravity-race]")) setupGravityRace(figure);
