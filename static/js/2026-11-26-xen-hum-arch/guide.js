(function () {
    "use strict";
    const game = window.XhaChess, view = window.XhaBoardView;
    if (!game || !view) return;
    const guide = view.pieceGuide;

    const movement = {
        K: { north: { f6: "P" }, note: "The royal on d4 can step to d5. The pawn on f6 guards e5, so e5 is off limits." },
        Q: { south: { d6: "P" }, north: { f6: "P" }, note: "From d4, the queen can slide along the fourth rank or capture on f6. The friendly pawn on d6 stops it going farther up the file." },
        R: { south: { d6: "P" }, north: { g4: "P" }, note: "Slide from d4 to d5 or capture on g4. The pieces on d6 and g4 stop the slide along those lines." },
        B: { south: { b2: "P" }, north: { f6: "P" }, note: "The bishop can capture on f6. In the other direction it can go to c3, with its own pawn blocking the rest of the diagonal." },
        N: { south: { d5: "P", e4: "P" }, north: { f5: "P" }, note: "The pawns next to the knight stay put. Jump to e6 or capture on f5." },
        P: { from: "d2", north: { c3: "P" }, note: "Try d3 or d4 to advance, or c3 to capture. The other diagonal, e3, is empty." },
        S: { south: { d5: "P" }, north: { d6: "P" }, note: "The Springtail can step from d4 to e4, or leap right over its own Grub on d5 to capture on d6." },
        T: { south: { c3: "P" }, north: { f6: "P" }, note: "Slide from d4 to capture on f6, or step straight to d5. The friendly Grub blocks the diagonal through c3." },
        M: { south: { c3: "P" }, north: { f6: "P" }, note: "The Mantis can slide to f6 to capture, or jump straight to e6 with a knight move." },
        A: { south: { d5: "P" }, north: { f6: "P" }, note: "From d4 the Apex can jump to e6, capture along the diagonal on f6, or slide to g4. The Link on d5 blocks the slide to d6." },
        E: { south: { d6: "P" }, north: { f6: "P" }, note: "Assembled Engines slide like queens. Try a slide to g4 or a capture on f6." }
    };

    const castle = { label: "Castling", kind: "castle", from: "e1" };
    const promotion = {
        label: "Promotion", kind: "promotion", from: "c7",
        note: "Pick a piece, then advance to c8 to promote."
    };
    const extraExamples = {
        hum: {
            K: [{
                ...castle,
                development: [
                    ["d2", "d4"], ["d7", "d5"], ["c1", "f4"], ["g8", "f6"],
                    ["d1", "d2"], ["e7", "e6"], ["b1", "c3"], ["f8", "e7"],
                    ["g1", "f3"], ["b8", "c6"], ["e2", "e3"], ["h7", "h6"],
                    ["f1", "d3"], ["a7", "a6"]
                ],
                note: "The pieces have moved out of the way on both sides of the King. Try c1 or g1 and watch where the Rook ends up."
            }],
            P: [{
                label: "En passant", kind: "en passant", from: "d5", north: { c7: "P" }, previous: ["c7", "c5"],
                note: "North just moved from c7 to c5. Capture on c6 and watch the pawn on c5 disappear."
            }, promotion]
        },
        xen: {
            K: [{
                ...castle,
                note: "From the starting position, choose c1 or f1 to swap with either Thorn. The Mantis can stay on d1."
            }],
            P: [{
                label: "Without support", from: "d2", north: { c3: "P" },
                note: "With no friendly Grub next to it, this Grub can go to d3 or capture on c3. Look at what happens to d4."
            }, promotion]
        },
        arch: {
            K: [{
                ...castle,
                development: [
                    ["d1", "c3"], ["a7", "a6"], ["b2", "b3"], ["e7", "e6"],
                    ["c1", "b2"], ["d7", "d6"], ["g2", "g3"], ["h7", "h6"],
                    ["f1", "g2"], ["b8", "c6"]
                ],
                note: "The Braces and Apex have cleared both paths. Try c1 or g1 and watch where the Rail ends up."
            }],
            R: [{
                label: "Assembly", kind: "assembly", from: "c3", south: { f3: "B" },
                note: "The Rail can reach the Brace along a clear rank. Select f3 to assemble an Engine there."
            }],
            B: [{
                label: "Assembly", kind: "assembly", from: "d4", south: { g7: "R" }, northRoyal: "h8",
                note: "The Brace can reach the Rail along a clear diagonal. Select g7 to assemble an Engine there."
            }],
            E: [{
                label: "Disassembly", kind: "disassembly", from: "d4", south: { d5: "P" },
                note: "Pick the component that stays on d4. Then choose an empty adjacent square for the other one."
            }],
            P: [{
                label: "Advanced Link", from: "d3", north: { c4: "P" },
                note: "This Link starts on d3. From there it can advance to d4 or capture on c4."
            }, promotion]
        }
    };

    function examplesFor(race, type) {
        let first = { label: "Movement", from: "d4", ...movement[type] };
        if (type === "K") {
            first.note = first.note.replace("royal", view.pieceName({ race, type }));
        }
        if (race === "arch" && type === "B") {
            first.note = first.note.replace("bishop", "Brace").replace("its own pawn", "its own Link");
        }
        if (race === "xen" && type === "P") {
            first = {
                ...first, label: "With support", south: { e2: "P" },
                note: "The friendly Grub on e2 lets the Grub on d2 advance to d4. It can still advance one square or capture on c3."
            };
        }
        return [first, ...(extraExamples[race]?.[type] ?? [])];
    }

    function createPosition(race, type, example) {
        const state = game.create({ southRace: race, northRace: "hum", first: example.previous ? "north" : "south" });
        if (example.kind === "castle") {
            let position = state;
            for (const [from, to] of example.development ?? []) {
                position = game.apply(position, game.index(from), game.index(to));
            }
            return { ...position, lastMove: null };
        }
        state.board.fill(null);
        state.castling = null;
        const south = { ...(type === "K" ? {} : { a1: "K" }), [example.from]: type, ...example.south };
        for (const [square, piece] of Object.entries(south)) {
            state.board[game.index(square)] = { side: "south", race, type: piece };
        }
        for (const [square, piece] of Object.entries({ [example.northRoyal ?? "h7"]: "K", ...example.north })) {
            state.board[game.index(square)] = { side: "north", race: "hum", type: piece };
        }
        return example.previous ? game.apply(state, ...example.previous.map(game.index)) : state;
    }

    function moveKind(state, action) {
        if (action.disassemble) return "disassembly";
        if (game.isAssembly(state, action)) return "assembly";
        if (game.isXenCastle(state, action) ||
            (state.board[action.from].type === "K" && Math.abs(action.from - action.to) === 2)) return "castle";
        const capture = game.captureSquare(state, action);
        if (capture !== action.to) return "en passant";
        if (action.promotion) return "promotion";
        return state.board[capture] ? "capture" : "move";
    }

    function moveDescription(move) {
        const { piece } = move;
        const from = game.coordinate(move.from), to = game.coordinate(move.to);
        const name = type => view.pieceName({ ...piece, type });
        if (move.assembly) return `The ${name(piece.type)} and ${view.pieceName(move.assembly.partner)} form an Engine on ${to}.`;
        if (move.disassembly) {
            const stays = move.disassembly.stays, leaves = stays === "R" ? "B" : "R";
            return `The ${name(stays)} stays and the ${name(leaves)} goes to ${to}.`;
        }
        if (move.xenCastle) return `The Hiveheart swaps to ${to} and the Thorn goes to ${from}.`;
        if (move.rookMove) return `The ${name("K")} castles to ${to} and the ${name("R")} goes to ${game.coordinate(move.rookMove.to)}.`;
        if (move.promotion) {
            const promoted = name(move.promotion);
            return `The ${name(piece.type)} promotes to ${/^[AE]/.test(promoted) ? "an" : "a"} ${promoted} on ${to}.`;
        }
        if (move.captured && move.captureSquare !== move.to) return `The Pawn goes to ${to} and captures the ${view.pieceName(move.captured)} on ${game.coordinate(move.captureSquare)} en passant.`;
        return `The ${view.pieceName(piece)} ${move.captured ? "captures on" : "moves to"} ${to}.`;
    }

    function mount(root) {
        const find = name => root.querySelector(`[data-guide-${name}]`);
        const canvas = root.querySelector("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) { find("error").hidden = false; return; }
        const race = find("race"), piece = find("piece"), examplePicker = find("example");
        const choice = find("choice"), targets = find("targets"), reset = find("reset"), status = find("status");
        targets.style.setProperty("--xha-square-inset", view.squareInset);
        let examples, from, initial, state, actions, choiceKey;

        function draw() {
            view.drawPosition({ canvas, ctx, state, selected: state === initial ? from : null });
        }

        function renderTargets() {
            targets.replaceChildren();
            if (state !== initial) return;
            for (const { action, kind } of actions) {
                if (choiceKey && action[choiceKey] !== choice.value) continue;
                const { to } = action, coordinate = game.coordinate(to);
                const button = document.createElement("button");
                button.type = "button";
                button.dataset.target = kind;
                button.setAttribute("aria-label", `Try ${coordinate}${kind === "move" ? "" : ` (${kind})`}`);
                button.style.gridColumn = (to % 8) + 1;
                button.style.gridRow = 8 - Math.floor(to / 8);
                button.addEventListener("click", () => {
                    state = game.advance(initial, action);
                    status.textContent = moveDescription(state.lastMove);
                    canvas.setAttribute("aria-label", status.textContent);
                    reset.disabled = false;
                    reset.focus({ preventScroll: true });
                    renderTargets();
                    draw();
                });
                targets.append(button);
            }
        }

        function showStart() {
            state = initial;
            const name = view.pieceName(state.board[from]);
            canvas.setAttribute("aria-label", `Example board with the selected ${name} on ${game.coordinate(from)}`);
            status.textContent = "Choose a marked square. Rings show captures or special moves.";
            reset.disabled = true;
            renderTargets();
            draw();
        }

        function showExample() {
            const example = examples[Number(examplePicker.value)];
            from = game.index(example.from);
            initial = createPosition(race.value, piece.value, example);
            actions = game.legalActions(initial).filter(action => action.from === from)
                .map(action => ({ action, kind: moveKind(initial, action) }))
                .filter(({ kind }) => example.kind ? kind === example.kind : kind !== "disassembly")
                .sort((a, b) => (b.action.to >> 3) - (a.action.to >> 3) || a.action.to - b.action.to);
            find("note").textContent = example.note;
            choiceKey = { promotion: "promotion", disassembly: "disassemble" }[example.kind];
            find("choice-field").hidden = !choiceKey;
            if (choiceKey) {
                find("choice-label").textContent = choiceKey === "promotion" ? "Promote to" : "Piece that stays";
                const types = new Set(actions.map(({ action }) => action[choiceKey]));
                choice.replaceChildren(...Array.from(types, type => new Option(view.pieceName({ race: race.value, type }), type)));
            }
            showStart();
        }

        function showPiece() {
            const selected = { race: race.value, type: piece.value };
            const rules = guide.rules(selected);
            find("rules").textContent = selected.type === "P" ? `${rules} ${guide.promotion[selected.race]}` : rules;
            examples = examplesFor(selected.race, selected.type);
            examplePicker.replaceChildren(...examples.map(({ label }, index) => new Option(label, index)));
            find("example-field").hidden = examples.length === 1;
            showExample();
        }

        function showRace() {
            piece.replaceChildren(...guide.pieces[race.value].map(type =>
                new Option(view.pieceName({ race: race.value, type }), type)));
            showPiece();
        }

        race.addEventListener("change", showRace);
        piece.addEventListener("change", showPiece);
        examplePicker.addEventListener("change", showExample);
        choice.addEventListener("change", showStart);
        reset.addEventListener("click", () => {
            showStart();
            targets.querySelector("button")?.focus({ preventScroll: true });
        });
        find("content").hidden = false;
        showRace();
        new ResizeObserver(draw).observe(canvas);
    }

    const boot = () => document.querySelectorAll("[data-xha-guide]").forEach(mount);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
    else boot();
})();
