(function (root, factory) {
    "use strict";
    const engine = factory();
    if (typeof module === "object" && module.exports) module.exports = engine;
    else root.XhaChess = engine;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";
    const RACES = ["hum", "xen", "arch"];
    const NO_PROGRESS_PLIES = 100;
    const DIAGONAL = [[1,1],[1,-1],[-1,1],[-1,-1]];
    const STRAIGHT = [[1,0],[-1,0],[0,1],[0,-1]];
    const KNIGHT = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
    const QUEEN = [...DIAGONAL,...STRAIGHT];
    const MOVEMENT = {
        K: { jumps: QUEEN }, N: { jumps: KNIGHT },
        S: { jumps: [...STRAIGHT,...STRAIGHT.map(([x,y]) => [2*x,2*y])] },
        T: { jumps: STRAIGHT, rays: DIAGONAL },
        M: { jumps: KNIGHT, rays: DIAGONAL },
        A: { jumps: KNIGHT, rays: QUEEN },
        B: { rays: DIAGONAL }, R: { rays: STRAIGHT },
        Q: { rays: QUEEN }, E: { rays: QUEEN }
    };
    const other = side => side === "south" ? "north" : "south";
    const inside = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
    const square = (x, y) => y * 8 + x;
    const file = i => i % 8;
    const rank = i => Math.floor(i / 8);
    // Geometry is independent of occupancy. Reuse it for every search position.
    const geometry = Object.fromEntries(Object.entries(MOVEMENT).map(([type, movement]) => [type,
        Array.from({length: 64}, (_, from) => {
            const jumps = [], rays = [];
            for (const [dx, dy] of movement.jumps || []) {
                const x = file(from) + dx, y = rank(from) + dy;
                if (inside(x,y)) jumps.push(square(x,y));
            }
            for (const [dx, dy] of movement.rays || []) {
                const ray = [];
                for (let x = file(from)+dx, y = rank(from)+dy; inside(x,y); x += dx, y += dy) ray.push(square(x,y));
                rays.push(ray);
            }
            return { jumps, rays };
        })
    ]));
    const leaperSources = Array.from({length:64}, () => new Map());
    for (const [type, routes] of Object.entries(geometry)) {
        for (let from = 0; from < routes.length; from++) for (const to of routes[from].jumps) {
            const sources = leaperSources[to];
            sources.set(from,(sources.get(from) || "") + type);
        }
    }
    const leapersTo = leaperSources.map(sources => [...sources]);
    const coordinate = i => "abcdefgh"[file(i)] + (rank(i) + 1);
    const index = name => "abcdefgh".indexOf(name[0]) + (Number(name[1]) - 1) * 8;
    const NO_CASTLING = Object.freeze({
        south: Object.freeze({ kingSide: false, queenSide: false }),
        north: Object.freeze({ kingSide: false, queenSide: false })
    });

    function create(options = {}) {
        const board = Array(64).fill(null);
        const castling = {};
        for (const side of ["south", "north"]) {
            const race = RACES.includes(options[side + "Race"]) ? options[side + "Race"] : (side === "south" ? "hum" : "xen");
            castling[side] = { kingSide: true, queenSide: true };
            const back = race === "hum" ? "RNBQKBNR" : race === "xen" ? "SSTMKTSS" : "R.BAKB.R";
            const place = (x, y, type) => { board[square(x, side === "south" ? y : 7 - y)] = { side, race, type }; };
            [...back].forEach((type, x) => { if (type !== ".") place(x, 0, type); });
            for (let x = 0; x < 8; x++) place(x, 1, "P");
            if (race === "xen" || race === "arch") for (const x of [3, 4]) place(x, 2, "P");
        }
        return { board, turn: options.first === "north" ? "north" : "south", ply: 0, halfmoveClock: 0, captured: [], lastMove: null, castling, enPassant: null };
    }

    function pathClear(board, from, to) {
        const dx = Math.sign(file(to) - file(from));
        const dy = Math.sign(rank(to) - rank(from));
        let x = file(from) + dx, y = rank(from) + dy;
        while (square(x, y) !== to) {
            if (board[square(x, y)]) return false;
            x += dx;
            y += dy;
        }
        return true;
    }

    function attacks(board, from, to) {
        const piece = board[from];
        if (!piece || from === to) return false;
        const dx = file(to) - file(from), dy = rank(to) - rank(from);
        if (piece.type === "P") return Math.abs(dx) === 1 && dy === (piece.side === "south" ? 1 : -1);
        const movement = MOVEMENT[piece.type];
        if (!movement) return false;
        if (movement.jumps && geometry[piece.type][from].jumps.includes(to)) return true;
        if (!movement.rays) return false;
        const diagonal = Math.abs(dx) === Math.abs(dy);
        const straight = dx === 0 || dy === 0;
        const direction = movement.rays === DIAGONAL ? diagonal : movement.rays === STRAIGHT ? straight : diagonal || straight;
        return direction && pathClear(board, from, to);
    }

    function inCheck(board, side) {
        const royal = board.findIndex(piece => piece && piece.side === side && piece.type === "K");
        if (royal < 0) return true;
        // Work backwards from the royal. A sliding attacker must be the first
        // occupant on one of its rays, regardless of the other pieces in play.
        const pawnRank = rank(royal) + (side === "south" ? 1 : -1);
        for (const dx of [-1,1]) {
            const x = file(royal) + dx;
            if (!inside(x,pawnRank)) continue;
            const piece = board[square(x,pawnRank)];
            if (piece?.type === "P" && piece.side !== side) return true;
        }
        for (const [from, types] of leapersTo[royal]) {
            const piece = board[from];
            if (piece && piece.side !== side && types.includes(piece.type)) return true;
        }
        const rays = geometry.Q[royal].rays;
        for (let index = 0; index < rays.length; index++) {
            for (const from of rays[index]) {
                const piece = board[from];
                if (!piece) continue;
                const movement = MOVEMENT[piece.type]?.rays;
                const wrongDirection = index < DIAGONAL.length ? STRAIGHT : DIAGONAL;
                if (piece.side !== side && movement && movement !== wrongDirection) return true;
                break;
            }
        }
        return false;
    }

    function supported(board, from) {
        const piece = board[from];
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
            if (!(dx || dy) || !inside(file(from) + dx, rank(from) + dy)) continue;
            const neighbor = board[square(file(from) + dx, rank(from) + dy)];
            if (neighbor && neighbor.side === piece.side && neighbor.race === "xen" && neighbor.type === "P") return true;
        }
        return false;
    }

    function pseudoMoves(board, from, controlOnly = false) {
        const piece = board[from];
        if (!piece) return [];
        const moves = [];
        if (piece.type === "P") {
            const step = piece.side === "south" ? 1 : -1;
            const x = file(from), y = rank(from);
            if (controlOnly) {
                for (const dx of [-1,1]) if (inside(x+dx,y+step)) moves.push(square(x+dx,y+step));
                return moves;
            }
            if (inside(x, y + step) && !board[square(x, y + step)]) {
                moves.push(square(x, y + step));
                const double = piece.race === "xen" ? supported(board, from) && y === (piece.side === "south" ? 1 : 6) : y === (piece.side === "south" ? 1 : 6);
                if (double && inside(x, y + 2 * step) && !board[square(x, y + 2 * step)]) moves.push(square(x, y + 2 * step));
            }
            for (const dx of [-1, 1]) if (inside(x + dx, y + step)) {
                const to = square(x + dx, y + step), target = board[to];
                if (target && target.side !== piece.side && target.type !== "K") moves.push(to);
            }
        } else {
            const routes = geometry[piece.type]?.[from];
            if (!routes) return [];
            for (const to of routes.jumps) {
                const target = board[to];
                if (controlOnly || !target || (target.side !== piece.side && target.type !== "K")) moves.push(to);
            }
            for (const ray of routes.rays) {
                for (const to of ray) {
                    const target = board[to];
                    if (controlOnly || !target || (target.side !== piece.side && target.type !== "K")) moves.push(to);
                    if (target) break;
                }
            }
        }
        return moves;
    }

    function promotionChoices(piece, to, board = []) {
        if (!piece || piece.type !== "P" || rank(to) !== (piece.side === "south" ? 7 : 0)) return [];
        const living = type => board.some(other => other && other.side === piece.side && other.race === piece.race && other.type === type);
        if (piece.race === "arch") return ["A", "E"].filter(type => !living(type));
        if (piece.race === "xen") return living("M") ? ["T", "S"] : ["M", "T", "S"];
        return ["Q", "R", "B", "N"];
    }

    // Moving one component onto the other assembles at the destination. Selecting
    // the components in the opposite order chooses the other assembly square.
    function isAssembly(state, { from, to }) {
        const piece = state.board[from], partner = state.board[to];
        return !!(piece && partner && piece.side === state.turn && partner.side === piece.side &&
            piece.race === "arch" && partner.race === "arch" &&
            ((piece.type === "R" && partner.type === "B") || (piece.type === "B" && partner.type === "R")) &&
            attacks(state.board,from,to) && !state.board.some(other => other && other.side === piece.side && other.race === "arch" && other.type === "E"));
    }

    // disassemble names the component that stays on from; the other appears on
    // the empty neighbouring square to. Both placements use a single turn.
    function isDisassembly(state, { from, to, disassemble }) {
        const piece = state.board[from];
        return !!(["R","B"].includes(disassemble) && Number.isInteger(to) && to >= 0 && to < 64 &&
            piece && piece.side === state.turn && piece.race === "arch" && piece.type === "E" &&
            !state.board[to] && Math.max(Math.abs(file(to)-file(from)),Math.abs(rank(to)-rank(from))) === 1);
    }

    function disassembledBoard(state, { from, to, disassemble }) {
        const result = state.board.slice(), piece = state.board[from];
        result[from] = { ...piece, type: disassemble };
        result[to] = { ...piece, type: disassemble === "R" ? "B" : "R" };
        return result;
    }

    function disassemblyActions(state, from) {
        const piece = state.board[from];
        if (!piece || piece.side !== state.turn || piece.race !== "arch" || piece.type !== "E") return [];
        const actions = [];
        for (const [dx,dy] of QUEEN) {
            const x = file(from)+dx, y = rank(from)+dy;
            if (!inside(x,y)) continue;
            for (const disassemble of ["R","B"]) {
                const action = {from,to:square(x,y),disassemble};
                if (isDisassembly(state,action) && !inCheck(disassembledBoard(state,action),piece.side)) actions.push(action);
            }
        }
        return actions;
    }

    // Ordinary moves return their destination; en passant returns the adjacent
    // victim. Assembly has no capture square, even though its destination is occupied.
    function captureSquare(state, { from, to, disassemble }) {
        if (isDisassembly(state,{from,to,disassemble}) || isAssembly(state,{from,to}) || isXenCastle(state,{from,to})) return null;
        const board = state.board, ep = state.enPassant;
        if (board[to] || !ep || ep.target !== to || ep.side !== state.turn) return to;
        const piece = board[from];
        if (!piece || piece.type !== "P" || piece.race !== "hum" || piece.side !== state.turn) return to;
        const step = piece.side === "south" ? 1 : -1;
        if (rank(from) !== (piece.side === "south" ? 4 : 3) || rank(to)-rank(from) !== step || Math.abs(file(to)-file(from)) !== 1) return to;
        const victimAt = square(file(to),rank(from)), victim = board[victimAt];
        return ep.captureSquare === victimAt && victim && victim.side !== piece.side && victim.type === "P" ? victimAt : to;
    }

    // The two rights track the original f-file and c-file Thorns. A moved or
    // captured Thorn can never regain its right, including through promotion.
    function isXenCastle(state, {from,to}) {
        const royal=state.board[from],thorn=state.board[to];
        if (!royal || royal.side!==state.turn || royal.race!=="xen" || royal.type!=="K") return false;
        const home=royal.side==="south"?0:7,wing=file(to)===5?"kingSide":file(to)===2?"queenSide":null;
        return !!(from===square(4,home) && rank(to)===home && wing && state.castling?.[royal.side]?.[wing] &&
            thorn && thorn.side===royal.side && thorn.race==="xen" && thorn.type==="T");
    }

    function xenCastlingMoves(state,from) {
        if (inCheck(state.board,state.turn)) return [];
        const home=state.turn==="south"?0:7;
        return [square(2,home),square(5,home)].filter(to=>isXenCastle(state,{from,to}) && !inCheck(movedBoard(state,from,to),state.turn));
    }

    function castlingRookMove(state, from, to) {
        const piece = state.board[from];
        if (!piece || piece.type !== "K" || !["hum","arch"].includes(piece.race)) return null;
        const home = piece.side === "south" ? 0 : 7, toFile = file(to);
        if (from !== square(4,home) || rank(to) !== home || (toFile !== 2 && toFile !== 6)) return null;
        const wing = toFile === 6 ? "kingSide" : "queenSide";
        if (!state.castling?.[piece.side]?.[wing]) return null;
        const rookFrom = square(toFile === 6 ? 7 : 0,home), rook = state.board[rookFrom];
        if (!rook || rook.side !== piece.side || rook.race !== piece.race || rook.type !== "R") return null;
        return { from: rookFrom, to: square(toFile === 6 ? 5 : 3,home) };
    }

    function movedBoard(state, from, to, promotion) {
        const board = state.board;
        const result = board.slice();
        if (isXenCastle(state,{from,to})) {
            result[from]={...board[to]};result[to]={...board[from]};
            return result;
        }
        const choices = promotionChoices(board[from], to, board);
        const victimAt = captureSquare(state,{from,to});
        if (victimAt !== null && victimAt !== to) result[victimAt] = null;
        result[to] = { ...board[from], type: isAssembly(state,{from,to}) ? "E" : choices.length ? (promotion || choices[0]) : board[from].type };
        result[from] = null;
        const rookMove = castlingRookMove(state,from,to);
        if (rookMove) {
            result[rookMove.to] = { ...board[rookMove.from] };
            result[rookMove.from] = null;
        }
        return result;
    }

    function castlingMoves(state, from) {
        const piece = state.board[from];
        if (piece.type !== "K" || !["hum","arch"].includes(piece.race)) return [];
        const home = piece.side === "south" ? 0 : 7;
        if (from !== square(4,home)) return [];
        const candidates = [];
        for (const toFile of [6,2]) {
            const to = square(toFile,home), rookMove = castlingRookMove(state,from,to);
            if (!rookMove) continue;
            let clear = true;
            for (let x = Math.min(4,file(rookMove.from))+1; x < Math.max(4,file(rookMove.from)); x++) {
                if (state.board[square(x,home)]) { clear = false; break; }
            }
            if (clear) candidates.push({to,transit:square(toFile === 6 ? 5 : 3,home)});
        }
        if (!candidates.length || inCheck(state.board,piece.side)) return [];
        return candidates.filter(move => !inCheck(movedBoard(state,from,move.transit),piece.side)).map(move => move.to);
    }

    function nextCastling(state, from, victimAt, to) {
        const previous = state.castling || NO_CASTLING;
        const piece = state.board[from], victim = state.board[victimAt === null ? to : victimAt];
        if (!["K","R","T"].includes(piece.type) && !["R","T"].includes(victim?.type)) return previous;
        const rights = {
            south: { kingSide: !!previous.south?.kingSide, queenSide: !!previous.south?.queenSide },
            north: { kingSide: !!previous.north?.kingSide, queenSide: !!previous.north?.queenSide }
        };
        if (piece.type === "K") rights[piece.side] = { kingSide: false, queenSide: false };
        for (const [occupant,at] of [[piece,from],[victim,victimAt === null ? to : victimAt]]) {
            if (occupant?.type === "T" && occupant.race === "xen") {
                const home=occupant.side==="south"?0:7;
                if(at===square(2,home))rights[occupant.side].queenSide=false;
                if(at===square(5,home))rights[occupant.side].kingSide=false;
            }
            if (!occupant || occupant.type !== "R" || !["hum","arch"].includes(occupant.race)) continue;
            const home = occupant.side === "south" ? 0 : 7;
            if (at === square(0,home)) rights[occupant.side].queenSide = false;
            if (at === square(7,home)) rights[occupant.side].kingSide = false;
        }
        return rights;
    }

    function legalMoves(state, from, firstOnly = false) {
        const piece = state.board[from];
        if (!piece || piece.side !== state.turn) return [];
        const moves = pseudoMoves(state.board, from);
        if (piece.race === "arch" && (piece.type === "R" || piece.type === "B")) {
            for (let to = 0; to < 64; to++) if (isAssembly(state,{from,to})) moves.push(to);
        }
        const ep = state.enPassant;
        if (ep && captureSquare(state,{from,to:ep.target}) !== ep.target) moves.push(ep.target);
        if (piece.type === "K" && ["hum","arch"].includes(piece.race)) moves.push(...castlingMoves(state,from));
        if (piece.type === "K" && piece.race === "xen") moves.push(...xenCastlingMoves(state,from));
        const legal = [];
        for (const to of moves) {
            if (piece.type === "P" && rank(to) === (piece.side === "south" ? 7 : 0) &&
                !promotionChoices(piece,to,state.board).length) continue;
            if (inCheck(movedBoard(state, from, to), piece.side)) continue;
            legal.push(to);
            if (firstOnly) break;
        }
        return legal;
    }

    function hasLegalAction(state) {
        return state.board.some((piece, from) => piece?.side === state.turn &&
            (legalMoves(state, from, true).length || disassemblyActions(state,from).length));
    }

    function advance(state, { from, to, promotion, disassemble }) {
        const quietClock = (state.halfmoveClock ?? 0) + 1;
        if (!disassemble && isXenCastle(state,{from,to})) {
            return {
                board:movedBoard(state,from,to),turn:other(state.turn),ply:state.ply+1,
                halfmoveClock:quietClock,
                captured:state.captured.slice(),castling:nextCastling(state,from,null,to),enPassant:null,
                lastMove:{from,to,piece:state.board[from],captured:null,captureSquare:null,promotion:null,xenCastle:{from:to,to:from}}
            };
        }
        if (disassemble) {
            const piece = state.board[from];
            return {
                board: disassembledBoard(state,{from,to,disassemble}), turn: other(state.turn), ply: state.ply+1,
                halfmoveClock:quietClock,
                captured: state.captured.slice(), castling: state.castling || NO_CASTLING, enPassant: null,
                lastMove: {from,to,piece,captured:null,captureSquare:null,promotion:null,disassembly:{stays:disassemble}}
            };
        }
        const choices = promotionChoices(state.board[from], to, state.board);
        const piece = state.board[from], victimAt = captureSquare(state,{from,to}), captured = victimAt === null ? null : state.board[victimAt];
        const rookMove = castlingRookMove(state,from,to);
        const doubled = piece.type === "P" && file(from) === file(to) && rank(from) === (piece.side === "south" ? 1 : 6) && to-from === (piece.side === "south" ? 16 : -16);
        return {
            board: movedBoard(state, from, to, promotion),
            turn: other(state.turn),
            ply: state.ply + 1,
            halfmoveClock: piece.type === "P" || captured ? 0 : quietClock,
            captured: captured ? [...state.captured, { ...captured }] : state.captured.slice(),
            castling: nextCastling(state,from,victimAt,to),
            enPassant: doubled ? { target: (from+to)/2, captureSquare: to, side: other(piece.side) } : null,
            lastMove: { from, to, piece, captured, captureSquare: victimAt, promotion: choices.length ? (promotion || choices[0]) : null, ...(rookMove ? {rookMove} : {}), ...(victimAt === null ? {assembly: { partner: state.board[to] }} : {}) }
        };
    }

    function apply(state, from, to, promotion, disassemble) {
        if (disassemble !== undefined) {
            const action = {from,to,disassemble};
            if (promotion || !isDisassembly(state,action) || inCheck(disassembledBoard(state,action),state.turn)) return null;
            return advance(state,action);
        }
        if (!legalMoves(state, from).includes(to)) return null;
        if (promotion && !promotionChoices(state.board[from],to,state.board).includes(promotion)) return null;
        return advance(state,{ from, to, promotion });
    }

    function legalActions(state) {
        const actions = [];
        state.board.forEach((piece,from) => {
            if (!piece || piece.side !== state.turn) return;
            actions.push(...disassemblyActions(state,from));
            for (const to of legalMoves(state,from)) {
                const choices = promotionChoices(piece,to,state.board);
                if (choices.length) for (const promotion of choices) actions.push({ from, to, promotion });
                else actions.push({ from, to });
            }
        });
        return actions;
    }

    function positionKey(state) {
        const rights = state.castling || NO_CASTLING;
        const castle = ["south","north"].map(side => (rights[side]?.kingSide ? "1" : "0")+(rights[side]?.queenSide ? "1" : "0")).join("");
        let epKey = "-";
        const ep = state.enPassant;
        if (ep && ep.side === state.turn && Number.isInteger(ep.target) && ep.target >= 0 && ep.target < 64) {
            const step = state.turn === "south" ? 1 : -1;
            for (const dx of [-1,1]) {
                const x = file(ep.target)+dx, y = rank(ep.target)-step;
                if (!inside(x,y)) continue;
                const from = square(x,y);
                if (captureSquare(state,{from,to:ep.target}) !== ep.target && !inCheck(movedBoard(state,from,ep.target),state.turn)) {
                    epKey = coordinate(ep.target);
                    break;
                }
            }
        }
        return state.turn[0] + state.board.map(piece => piece ? piece.side[0] + piece.race[0] + piece.type : "...").join("") + ":" + castle + ":" + epKey;
    }

    function status(state, occurrences = 1) {
        const check = inCheck(state.board, state.turn);
        const movable = hasLegalAction(state);
        if (!movable) return { check, outcome: check ? "checkmate" : "stalemate", winner: check ? other(state.turn) : null };
        if (state.halfmoveClock >= NO_PROGRESS_PLIES) return { check, outcome: "fifty-move draw", winner: null };
        return { check, outcome: occurrences >= 3 ? "repetition adjudication" : null, winner: null };
    }

    // advance is the search fast path: its action must come from legalActions.
    const controlledSquares = (board,from) => pseudoMoves(board,from,true);
    return { create, apply, advance, legalMoves, legalActions, hasLegalAction, pseudoMoves, controlledSquares, promotionChoices, status, inCheck, attacks, supported, isAssembly, isDisassembly, isXenCastle, disassemblyActions, captureSquare, positionKey, coordinate, index, other, NO_PROGRESS_PLIES };
});
