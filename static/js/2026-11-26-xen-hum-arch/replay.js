(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) {
        module.exports = factory(require("./engine.js"), require("./puzzle.js"), require("./pieces.js"));
    } else if (root.XhaChess && root.XhaBoardView && root.XhaPuzzle && root.XhaPieces) {
        const replay = factory(root.XhaChess, root.XhaPuzzle, root.XhaPieces);
        root.XhaReplay = { buildTimeline: replay.buildTimeline };
        const script = new URL(document.currentScript.src);
        const workerUrl = new URL("puzzle-worker.js" + script.search, script);
        const boot = () => document.querySelectorAll("[data-xha-replay]").forEach(node => replay.mount(node, workerUrl));
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
        else boot();
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function (game, puzzle, pieces) {
    "use strict";
    const title = value => value[0].toUpperCase() + value.slice(1);
    const moveNumber = ply => Math.ceil(ply / 2) + (ply % 2 ? "." : "…");

    function recordVisit(history, state) {
        const key = game.positionKey(state);
        const count = (history.get(key) ?? 0) + 1;
        history.set(key, count);
        return count;
    }

    function appendFrame(history, state) {
        const status = game.status(state, recordVisit(history, state));
        return { state, status, label: notation(state, status) };
    }

    function notation(state, status) {
        const suffix = status.outcome === "checkmate" ? "#" : status.check ? "+" : "";
        return pieces.moveNotation(state.lastMove, game.coordinate) + suffix;
    }

    function createStart(start) {
        const state = game.create(start);
        if (!start.position) return state;

        state.board.fill(null);
        state.castling = start.castling ?? null;
        for (const side of ["south", "north"]) {
            const race = start[side + "Race"];
            const types = { hum: "KQRBNP", xen: "KSMTP", arch: "KAREBP" }[race];
            let royals = 0;
            for (const [coordinate, type] of Object.entries(start.position[side] ?? {})) {
                if (!/^[a-h][1-8]$/.test(coordinate) || typeof type !== "string" || type.length !== 1 || !types?.includes(type)) {
                    throw new Error("Invalid piece in the replay starting position");
                }
                const square = game.index(coordinate);
                if (state.board[square]) throw new Error("Two pieces share a replay starting square");
                state.board[square] = { side, race, type };
                if (type === "K") royals++;
            }
            if (royals !== 1) throw new Error("Each side must start with one royal");
        }
        if (game.inCheck(state.board, game.other(state.turn))) {
            throw new Error("The side waiting to move starts in check");
        }
        return state;
    }

    function buildTimeline(start, score) {
        const initial = createStart(start);
        const visits = new Map([[game.positionKey(initial), 1]]);
        const frames = [{ state: initial, status: game.status(initial) }];
        for (const token of score.trim().split(/\s+/).filter(Boolean)) {
            const { state, status } = frames.at(-1);
            if (status.outcome) throw new Error("Moves continue after " + status.outcome);
            const parts = /^([a-h][1-8])([a-h][1-8])(?:(\+)|~([rb])|([qnrbmtsae]))?$/.exec(token);
            if (!parts) throw new Error("Invalid move token " + token);
            const [, from, to, assembly, split, promotion] = parts;
            const next = game.apply(state, game.index(from), game.index(to), promotion?.toUpperCase(), split?.toUpperCase());
            if (!next || Boolean(next.lastMove.assembly) !== Boolean(assembly) ||
                next.lastMove.promotion !== (promotion?.toUpperCase() ?? null)) {
                throw new Error(`Illegal move at ply ${state.ply + 1}: ${token}`);
            }
            frames.push(appendFrame(visits, next));
        }
        return frames;
    }

    function createAttempt(lines) {
        let active = lines, step = 0;
        return {
            get frame() { return active[0][step]; },
            get solved() { return step === active[0].length - 1; },
            play(action) {
                const matching = active.filter(line => puzzle.sameAction(action, line[step + 1]?.state.lastMove));
                if (!matching.length) return null;
                const line = matching[0], move = line[++step];
                const reply = line[step + 1];
                if (reply) step++;
                active = matching.filter(candidate => candidate[step]?.label === line[step].label);
                return { move, reply, solved: this.solved };
            }
        };
    }

    function createObjectiveAttempt(prefix, goal, recorded, evaluate = puzzle.grade) {
        const start = prefix.at(-1), startPly = start.state.ply;
        const history = new Map();
        for (const item of prefix) recordVisit(history, item.state);
        let frame = start, solved = false;
        return {
            get frame() { return frame; },
            get solved() { return solved; },
            async play(action) {
                if (solved) return null;
                const { state } = frame, step = state.ply - startPly;
                const onRecordedLine = recorded[step] &&
                    game.positionKey(state) === game.positionKey(recorded[step].state) &&
                    puzzle.sameAction(action, recorded[step + 1]?.state.lastMove);
                const preferredReply = onRecordedLine ? recorded[step + 2]?.state.lastMove : undefined;
                const answer = await evaluate({ state, history, startPly, goal, action, preferredReply });
                if (!answer) return null;
                const move = appendFrame(history, answer.move);
                const reply = answer.reply ? appendFrame(history, answer.reply) : undefined;
                frame = reply ?? move;
                solved = answer.solved;
                return { move, reply, solved };
            }
        };
    }

    function mount(root, workerUrl) {
        const get = selector => root.querySelector(selector);
        const canvas = get("canvas"), ctx = canvas.getContext("2d");
        let record, frames, tacticFrames, tacticLines, goal, gameNotes;
        try {
            if (!ctx) throw new Error("Canvas is unavailable");
            record = JSON.parse(root.dataset.record);
            frames = buildTimeline(record.start, record.moves);
            gameNotes = { ...record.notes };
            if (record.tactic) {
                const { after, line, plies, notes, alternatives = [] } = record.tactic;
                if (!Number.isInteger(after) || after < 0 || after >= frames.length || frames[after].status.outcome) {
                    throw new Error("Invalid tactic position");
                }
                const variation = score => {
                    const prefix = record.moves.trim().split(/\s+/).slice(0, after).join(" ");
                    return buildTimeline(record.start, prefix + " " + score).slice(after);
                };
                if (line) tacticFrames = variation(line);
                else {
                    if (plies !== undefined && (!Number.isInteger(plies) || plies < 1 || after + plies >= frames.length)) {
                        throw new Error("Invalid tactic length");
                    }
                    const end = plies === undefined ? frames.length : after + plies + 1;
                    tacticFrames = frames.slice(after, end);
                    for (const [step, comment] of Object.entries(notes ?? {})) {
                        if (after === 0 || Number(step) > 0) gameNotes[after + Number(step)] ??= comment;
                    }
                }
                goal = record.tactic.mate ? { mate: record.tactic.mate } : record.tactic.goal;
                if (!goal) tacticLines = [tacticFrames, ...alternatives.map(variation)];
            }
        } catch (error) {
            console.error("Xen, Hum, Arch replay:", error);
            const message = get("[data-replay-error]");
            message.textContent = "This game could not be loaded.";
            message.hidden = false;
            return;
        }

        const view = window.XhaBoardView;
        const list = get("[data-replay-moves]");
        const steps = get("[data-steps]");
        const buttons = Object.fromEntries([...steps.querySelectorAll("button")].map(button => [button.dataset.step, button]));
        const toggle = get("[data-tactic]");
        const reveal = get("[data-reveal]");
        const statusLabel = get("[data-replay-status]");
        const note = get("[data-note]");
        const feedback = get("[data-feedback]");
        const restart = get("[data-restart]");
        const attempts = get("[data-attempt]");
        const split = get("[data-attempt-split]");
        const promote = get("[data-attempt-promotion]");
        const choices = get("[data-attempt-choices]");
        const standalonePuzzle = root.dataset.mode === "puzzle";
        const startsAtTactic = standalonePuzzle || root.dataset.mode === "tactic";
        const singleMovePuzzle = standalonePuzzle && goal?.mate === 1;
        const mateLabel = record.tactic?.mate ? `Mate in ${record.tactic.mate}` : "";
        let tactic = startsAtTactic;
        let revealed = false, index = 0, gameIndex = startsAtTactic ? record.tactic.after : 0, flipped = false;
        let currentButton = null;
        let attempt, selected = null, splitType, promotions = [], focusSquare = 0, message = "", result = "";
        let checking = false, cancelProof;
        const sequence = () => tactic ? tacticFrames : frames;
        const concealed = () => tactic && !revealed;
        const shownFrame = () => concealed() ? attempt.frame : sequence()[index];

        function draw() {
            const { state, status } = shownFrame();
            view.drawPosition({ canvas, ctx, state, check: status.check, flipped, selected });
        }

        function clearSelection() {
            selected = null;
            splitType = undefined;
            promotions = [];
        }

        function resetAttempt() {
            cancelProof?.();
            checking = false;
            attempt = goal ? createObjectiveAttempt(frames.slice(0, record.tactic.after + 1), goal, tacticFrames, evaluate) :
                tacticLines ? createAttempt(tacticLines) : null;
            message = result = "";
            clearSelection();
            if (attempt) {
                const { state } = attempt.frame;
                focusSquare = state.board.findIndex(piece => piece?.side === state.turn && piece.type === "K");
            }
        }

        function evaluate(request) {
            if (!workerUrl || !request.goal.mate) return puzzle.grade(request);
            return new Promise((resolve, reject) => {
                let worker;
                function finish() {
                    if (worker) {
                        worker.onmessage = worker.onerror = null;
                        worker.terminate();
                    }
                    cancelProof = undefined;
                }
                function fallback() {
                    finish();
                    try { resolve(puzzle.grade(request)); }
                    catch (error) { reject(error); }
                }
                try {
                    worker = new Worker(workerUrl);
                    worker.onmessage = ({ data }) => {
                        finish();
                        if (data.error) reject(new Error(data.error));
                        else resolve(data.result);
                    };
                    worker.onerror = event => {
                        event.preventDefault();
                        fallback();
                    };
                    cancelProof = () => {
                        finish();
                        resolve(null);
                    };
                    worker.postMessage(request);
                } catch {
                    fallback();
                }
            });
        }

        function boardIndex(cell) {
            const file = cell % 8, row = Math.floor(cell / 8);
            return flipped ? row * 8 + 7 - file : (7 - row) * 8 + file;
        }

        const squares = Array.from({ length: 64 }, (_, cell) => {
            const button = document.createElement("button");
            button.type = "button";
            button.tabIndex = -1;
            button.addEventListener("click", () => chooseSquare(boardIndex(cell)));
            button.addEventListener("keydown", event => {
                const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[event.key];
                if (event.key === "Escape") {
                    clearSelection();
                    update();
                }
                if (delta === undefined) return;
                event.preventDefault();
                const next = cell + delta;
                const wraps = Math.abs(delta) === 1 && Math.floor(next / 8) !== Math.floor(cell / 8);
                if (next < 0 || next >= 64 || wraps) return;
                focusSquare = boardIndex(next);
                updateAttemptBoard(shownFrame().state);
                squares[next].focus({ preventScroll: true });
            });
            attempts.append(button);
            return button;
        });
        attempts.style.setProperty("--xha-square-inset", view.squareInset);
        const splitButtons = [...split.querySelectorAll("button")];

        function selectedActions(state) {
            if (selected === null || !concealed() || attempt.solved) return [];
            return game.legalActions(state).filter(action => action.from === selected);
        }

        function chooseSquare(square) {
            if (!concealed() || attempt.solved || checking) return;
            const { state } = attempt.frame;
            focusSquare = square;
            const options = selectedActions(state).filter(action => action.to === square && action.disassemble === splitType);
            promotions = [];
            if (options.length > 1) {
                promotions = options;
                update();
                choices.firstElementChild.focus({ preventScroll: true });
                return;
            }
            if (options.length === 1) {
                tryAction(options[0]);
                return;
            }
            if (state.board[square]?.side === state.turn) {
                const previous = selected;
                clearSelection();
                selected = previous === square ? null : square;
                message = result = "";
            } else if (selected !== null) {
                message = "That move is illegal.";
                result = "retry";
            }
            update();
        }

        async function tryAction(action) {
            if (checking) return;
            const playing = attempt;
            clearSelection();
            checking = true;
            message = goal?.mate ? "Checking for forced mate…" : "";
            result = "";
            update();
            let played, failed;
            try {
                played = await playing.play(action);
            } catch (error) {
                console.error("Xen, Hum, Arch puzzle:", error);
                failed = true;
            }
            if (attempt !== playing || !concealed() || !checking) return;
            checking = false;
            if (played) {
                const { move, reply, solved } = played;
                const response = reply ? ` ${title(reply.state.lastMove.piece.side)} replies ${reply.label}.` : "";
                message = solved ? `Solved. ${move.label} completes the tactic.${response}` :
                    `Correct. ${move.label}.${response}`;
                result = "correct";
            } else {
                message = failed ? "The move could not be checked. Try again." :
                    goal?.mate ? "Try another move that forces mate in the remaining turns." :
                    goal ? "Try another move that meets the puzzle goal." : "Try another move for this line.";
                result = "retry";
            }
            update();
            if (attempt.solved) restart.focus({ preventScroll: true });
            else squares.find((_, cell) => boardIndex(cell) === focusSquare)?.focus({ preventScroll: true });
        }

        function updateAttemptBoard(state) {
            const enabled = concealed() && !attempt.solved;
            attempts.hidden = !enabled;
            attempts.setAttribute("aria-busy", String(checking));
            canvas.setAttribute("aria-hidden", String(enabled));
            const actions = selectedActions(state);
            const targets = new Set(actions.filter(action => action.disassemble === splitType).map(action => action.to));
            if (enabled) squares.forEach((button, cell) => {
                const square = boardIndex(cell), piece = state.board[square];
                button.tabIndex = square === focusSquare ? 0 : -1;
                button.setAttribute("aria-label", `${game.coordinate(square)}${piece ? ` ${title(piece.side)} ${view.pieceName(piece)}` : ""}${targets.has(square) ? ", legal destination" : ""}`);
                button.setAttribute("aria-pressed", String(square === selected));
                button.toggleAttribute("data-target", targets.has(square));
            });
            split.hidden = !actions.some(action => action.disassemble);
            splitButtons.forEach(button => {
                button.disabled = !actions.some(action => action.disassemble === button.dataset.stays);
                button.setAttribute("aria-pressed", String(splitType === button.dataset.stays));
            });
            promote.hidden = !promotions.length;
            choices.replaceChildren();
            for (const action of promotions) {
                const button = document.createElement("button");
                button.type = "button";
                button.textContent = view.pieceName({ ...state.board[action.from], type: action.promotion });
                button.addEventListener("click", () => tryAction(action));
                choices.append(button);
            }
        }

        function update() {
            const { state, status, label } = shownFrame();
            statusLabel.dataset.side = state.turn;
            statusLabel.dataset.ended = String(Boolean(status.outcome));
            const endings = {
                checkmate: `${title(status.winner || game.other(state.turn))} wins by checkmate.`,
                stalemate: "Draw by stalemate.",
                "fifty-move draw": "Draw by the 50-move rule.",
                "repetition adjudication": "Draw by threefold repetition."
            };
            const played = label && (!tactic || index > 0) ? `${moveNumber(state.ply)} ${label} · ` : "";
            const remaining = concealed() && goal?.mate
                ? goal.mate - Math.floor((state.ply - tacticFrames[0].state.ply) / 2) : 0;
            const detail = remaining > 0 ? `Mate in ${remaining}` : (status.check ? "Check" : "");
            statusLabel.textContent = played + (endings[status.outcome] ||
                `${title(state.turn)} to move${detail ? " · " + detail : ""}`);
            const notes = tactic ? record.tactic.notes : gameNotes;
            let comment = notes?.[index] ?? "";
            if (concealed() && attempt.frame !== tacticFrames[0]) {
                comment = singleMovePuzzle && attempt.solved ? (notes?.[1] ?? "") : "";
            }
            note.textContent = comment;
            note.hidden = !comment;
            feedback.textContent = message;
            feedback.dataset.result = result;
            feedback.hidden = !message || !concealed();
            restart.hidden = !tactic;
            reveal.textContent = concealed() && attempt.solved ? "Review solution" : "Reveal solution";
            updateAttemptBoard(state);
            canvas.setAttribute("aria-label", ["north", "south"].map(side => {
                const pieces = state.board.flatMap((piece, square) =>
                    piece?.side === side ? `${view.pieceName(piece)} ${game.coordinate(square)}` : []);
                return `${title(side)} ${title(record.start[side + "Race"])}: ${pieces.join(", ")}.`;
            }).join(" "));
            const atStart = String(index === 0), atEnd = String(index === sequence().length - 1);
            buttons.start.setAttribute("aria-disabled", atStart);
            buttons.previous.setAttribute("aria-disabled", atStart);
            buttons.next.setAttribute("aria-disabled", atEnd);
            buttons.end.setAttribute("aria-disabled", atEnd);
            if (currentButton) {
                currentButton.removeAttribute("aria-current");
                currentButton.tabIndex = -1;
            }
            currentButton = list.children[Math.max(0, index - 1)]?.firstElementChild ?? null;
            if (currentButton) {
                currentButton.tabIndex = 0;
                if (index > 0) currentButton.setAttribute("aria-current", "step");
                const item = currentButton.getBoundingClientRect(), region = list.getBoundingClientRect();
                if (item.top < region.top) list.scrollTop -= region.top - item.top;
                if (item.bottom > region.bottom) list.scrollTop += item.bottom - region.bottom;
            }
            draw();
        }

        function go(position) {
            index = Math.max(0, Math.min(position, sequence().length - 1));
            update();
        }

        function refresh() {
            const hidden = concealed();
            steps.hidden = hidden;
            reveal.hidden = !hidden;
            list.hidden = hidden;
            if (toggle) {
                const back = startsAtTactic ? "Full game" : record.start.position ? "Back to tutorial" : "Back to game";
                toggle.textContent = tactic ? back : (mateLabel || "Find the tactic");
            }
            list.replaceChildren();
            if (!hidden) {
                const notes = tactic ? record.tactic.notes : gameNotes;
                for (const [i, { state, label }] of sequence().slice(1).entries()) {
                    const row = document.createElement("li");
                    const button = document.createElement("button");
                    button.type = "button";
                    button.tabIndex = -1;
                    button.textContent = `${moveNumber(state.ply)} ${label}`;
                    button.setAttribute("aria-label", `${moveNumber(state.ply)} ${title(state.lastMove.piece.side)} ${label}${notes?.[i + 1] ? ", annotated" : ""}`);
                    if (notes?.[i + 1]) button.dataset.annotated = "";
                    button.addEventListener("click", () => go(i + 1));
                    row.append(button);
                    list.append(row);
                }
            }
            list.scrollTop = 0;
            update();
        }

        buttons.start.addEventListener("click", () => go(0));
        buttons.previous.addEventListener("click", () => go(index - 1));
        buttons.next.addEventListener("click", () => go(index + 1));
        buttons.end.addEventListener("click", () => go(sequence().length - 1));
        steps.addEventListener("keydown", event => {
            const step = { Home: "start", End: "end", ArrowLeft: "previous", ArrowRight: "next" }[event.key];
            if (!step) return;
            event.preventDefault();
            buttons[step].click();
        });
        list.addEventListener("keydown", event => {
            const current = Math.max(1, index);
            const target = {
                Home: 1, End: sequence().length - 1,
                ArrowLeft: current - 1, ArrowRight: current + 1,
                ArrowUp: current - 2, ArrowDown: current + 2
            }[event.key];
            if (target === undefined) return;
            event.preventDefault();
            go(Math.max(1, target));
            currentButton?.focus({ preventScroll: true });
        });
        get("[data-flip]").addEventListener("click", () => { flipped = !flipped; update(); });
        for (const button of splitButtons) button.addEventListener("click", () => {
            splitType = splitType === button.dataset.stays ? undefined : button.dataset.stays;
            update();
        });
        get("[data-attempt-cancel]").addEventListener("click", () => {
            promotions = [];
            update();
            squares.find((_, cell) => boardIndex(cell) === focusSquare)?.focus({ preventScroll: true });
        });
        restart.addEventListener("click", () => {
            revealed = false;
            index = 0;
            resetAttempt();
            refresh();
        });
        toggle?.addEventListener("click", () => {
            if (!tactic) gameIndex = index;
            tactic = !tactic;
            revealed = false;
            index = tactic ? 0 : gameIndex;
            resetAttempt();
            refresh();
        });
        reveal.addEventListener("click", () => {
            cancelProof?.();
            checking = false;
            revealed = true;
            if (singleMovePuzzle) index = 1;
            clearSelection();
            refresh();
            const focus = singleMovePuzzle ? (currentButton ?? restart) : buttons.next;
            focus.focus({ preventScroll: true });
        });
        get("[data-replay-content]").hidden = false;
        if (toggle) toggle.hidden = false;
        resetAttempt();
        refresh();
        new ResizeObserver(draw).observe(canvas);
    }

    return { buildTimeline, createAttempt, createObjectiveAttempt, mount };
});
