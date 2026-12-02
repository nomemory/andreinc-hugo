(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) module.exports = factory(require("./engine.js"));
    else root.XhaAI = factory(root.XhaChess);
})(typeof globalThis !== "undefined" ? globalThis : this, function (game) {
    "use strict";
    // Hybrid prices are the design's initial estimates, in hundredths of a pawn.
    const VALUE = { P: 100, N: 300, B: 300, R: 500, Q: 900, E: 900, S: 250, T: 450, M: 850, A: 1300, K: 0 };
    const VERSION = 13;
    const POLICY_VERSIONS=Object.freeze({hum:6,xen:6,arch:7});
    const MATE = 100000;
    const LEVELS = {
        beginner: { maxDepth: 1, maxNodes: 600, timeMs: 120, mistakes: { rate: 0.30, minLoss: 45, maxLoss: 625 } },
        easy: { maxDepth: 2, maxNodes: 2500, timeMs: 250, mistakes: { rate: 0.22, minLoss: 45, maxLoss: 400 } },
        normal: { maxDepth: 5, maxNodes: 36000, timeMs: 900, mistakes: { rate: 0.15, minLoss: 45, maxLoss: 220 } },
        advanced: { maxDepth: 6, maxNodes: 65000, timeMs: 1700, selective: true, mistakes: { rate: 0.12, minLoss: 15, maxLoss: 80, quietOnly: true } },
        hard: { maxDepth: 10, maxNodes: 190000, timeMs: 5500, selective: true, mistakes: { rate: 0.04, minLoss: 10, maxLoss: 45, quietOnly: true } },
        expert: { maxDepth: 10, maxNodes: 460000, timeMs: 7500, selective: true }
    };

    // One tactical search serves every army. These weights describe their actual
    // formations and exposure; they never grant a race a flat score advantage.
    const STYLE = Object.freeze({
        hum: Object.freeze({ development: 10, pawnSupport: 6, kingDanger: 8 }),
        xen: Object.freeze({ development: 6, pawnSupport: 10, kingDanger: 8 }),
        arch: Object.freeze({ development: 8, pawnSupport: 6, kingDanger: 10 })
    });
    // Each army has a policy for each opponent. These are positional incentives,
    // not handicaps: there is no bonus for simply belonging to a race. Both
    // sides stay in one zero-sum search. A fixed opponent model keeps tuning one
    // personality from silently changing the other eight personalities too.
    const OPPONENT_MODELS = Object.freeze(Object.fromEntries(Object.entries({
        "hum-vs-hum":  { king:0, shelter:0, develop:0, diagonal:0, screen:0, raid:0, checks:false },
        "hum-vs-xen":  { king:8, shelter:8, develop:6, diagonal:0, screen:10, raid:2, checks:true },
        "hum-vs-arch": { king:16,shelter:16,develop:8, diagonal:0, screen:18, raid:4, checks:true },
        "xen-vs-hum":  { king:8, shelter:8, develop:10,diagonal:12,screen:12, raid:3, checks:true },
        "xen-vs-xen":  { king:8, shelter:8, develop:8, diagonal:8, screen:10, raid:2, checks:true },
        "xen-vs-arch": { king:20,shelter:18,develop:14,diagonal:18,screen:24, raid:5, checks:true },
        "arch-vs-hum": { king:10,shelter:10,develop:8, diagonal:0, screen:12, raid:3, checks:true },
        "arch-vs-xen": { king:8, shelter:12,develop:8, diagonal:0, screen:16, raid:3, checks:true },
        "arch-vs-arch":{ king:16,shelter:16,develop:8, diagonal:0, screen:18, raid:4, checks:true }
    }).map(([name,policy])=>[name,Object.freeze({loose:0,exchange:0,openFile:0,architect:0,leaps:0,shield:2,...policy})])));
    const POLICY_TUNING = {
        "hum-vs-xen": { develop:14,raid:8,checks:false,loose:.25,exchange:.18,openFile:12 },
        "hum-vs-arch": { develop:14,raid:8,loose:.125,exchange:.09,openFile:8 },
        "arch-vs-hum": { king:16,shelter:16,develop:32,raid:24,loose:.25,exchange:.18,architect:16,leaps:4,shield:3,openFile:8 },
        "arch-vs-xen": { king:14,shelter:16,develop:32,raid:24,loose:.25,exchange:.18,architect:16,leaps:4,shield:3,openFile:6 }
    };
    const MATCHUP_POLICIES=Object.freeze(Object.fromEntries(Object.entries(OPPONENT_MODELS)
        .map(([name,policy])=>[name,Object.freeze({...policy,...POLICY_TUNING[name]})])));
    // The same opening objective serves every army: influence d4/e4/d5/e5,
    // develop toward them, and support central pawns. No opening book is forced.
    const CENTER = Array.from({length:64},(_,square) => {
        const x=square%8,y=Math.floor(square/8);
        return x>=3 && x<=4 && y>=3 && y<=4 ? 3 : x>=2 && x<=5 && y>=2 && y<=5 ? 1 : 0;
    });

    // Choose once at the root, then keep the same zero-sum evaluator throughout
    // negamax. Switching strategies at every ply would invalidate its scores.
    function strategyFor(state) {
        const own=state.board.find(p=>p && p.side===state.turn && p.type==="K");
        const enemy=state.board.find(p=>p && p.side!==state.turn && p.type==="K");
        return (own ? own.race : "hum")+"-vs-"+(enemy ? enemy.race : "hum");
    }

    function evaluatePosition(state, perspective, detailed, strategy) {
        const board = state.board, sides = ["south","north"];
        const matchup=!!MATCHUP_POLICIES[strategy];
        const ownRace=matchup ? strategy.split("-vs-")[0] : null;
        const useXen=strategy==="xen" || strategy==="arch" || matchup && strategy!=="hum-vs-hum";
        const useArch=strategy==="arch" || matchup && strategy!=="hum-vs-hum";
        const material = { south: 0, north: 0 }, pawns = { south: Array(8).fill(0), north: Array(8).fill(0) };
        const control = { south: new Uint8Array(64), north: new Uint8Array(64) };
        const pawnControl = { south: new Uint8Array(64), north: new Uint8Array(64) };
        const centerControl = { south: new Uint8Array(64), north: new Uint8Array(64) };
        const leastAttacker = { south: Array(64).fill(Infinity), north: Array(64).fill(Infinity) };
        const entries = [], bishops = { south: 0, north: 0 };
        const reserves = {south:0,north:0}, heavy = {south:0,north:0};
        const homeBishops={south:0,north:0},engines={south:0,north:0};
        const undeveloped={south:0,north:0};
        const kings={south:null,north:null},shelter={south:0,north:0},races={south:"hum",north:"hum"};
        for (let from = 0; from < 64; from++) {
            const piece = board[from];
            if (!piece) continue;
            material[piece.side] += VALUE[piece.type];
            if (piece.type==="K") { kings[piece.side]=from;races[piece.side]=piece.race; }
            if (["N","B","S","T"].includes(piece.type) && Math.floor(from/8)===(piece.side==="south" ? 0 : 7)) undeveloped[piece.side]++;
            if (["Q","E","A"].includes(piece.type)) heavy[piece.side]++;
            if (piece.race==="arch") {
                if (piece.type==="E") engines[piece.side]++;
                if (piece.type==="B" && Math.floor(from/8)===(piece.side==="south" ? 0 : 7)) homeBishops[piece.side]++;
            }
            if (piece.race==="xen" && Math.floor(from/8)===(piece.side==="south" ? 0 : 7)) {
                if (piece.type==="T") reserves[piece.side]+=2;
                if (piece.type==="S") reserves[piece.side]++;
            }
            if (piece.type === "P") pawns[piece.side][from%8]++;
            // Only actual bishops are colour-bound; Thorns can change colour.
            if (piece.type === "B") bishops[piece.side] |= 1 << ((from%8+Math.floor(from/8))%2);
            const squares = game.controlledSquares(board,from);
            entries.push({piece,from,squares});
            for (const to of squares) {
                control[piece.side][to]++;
                if (piece.type !== "K" && CENTER[to]) centerControl[piece.side][to]++;
                leastAttacker[piece.side][to] = Math.min(leastAttacker[piece.side][to],piece.type === "K" ? 20000 : VALUE[piece.type]);
                if (piece.type === "P") pawnControl[piece.side][to]++;
            }
        }
        // Sum each army in its own orientation as well as ordering search moves
        // that way. Floating-point accumulation must not depend on board colour.
        entries.sort((a,b) => (a.piece.side === "north")-(b.piece.side === "north") ||
            (a.from^(a.piece.side === "north" ? 56 : 0))-(b.from^(b.piece.side === "north" ? 56 : 0)));
        const endgame = material.south+material.north < 2600;
        for (const side of sides) if (kings[side]!==null) {
            const x=kings[side]%8,y=Math.floor(kings[side]/8)+(side==="south" ? 1 : -1);
            if (y>=0 && y<8) for (let dx=-1;dx<=1;dx++) if (x+dx>=0 && x+dx<8) {
                const p=board[y*8+x+dx];if(p && p.side===side && p.type==="P") shelter[side]++;
            }
        }
        const pawnCount = pawns.south.reduce((a,b)=>a+b,0)+pawns.north.reduce((a,b)=>a+b,0);
        // Board-derived phase is compatible with transpositions. Move number is
        // deliberately absent: exchanges, rather than a clock, fade development.
        const openingPhase = Math.max(0,Math.min(1,(material.south+material.north-pawnCount*VALUE.P-1200)/4000));
        const opening = detailed ? {phase:openingPhase,south:{control:0,occupation:0,development:0,flank:0},north:{control:0,occupation:0,development:0,flank:0}} : null;
        const coordination = detailed ? {south:{thorns:0,mantis:0,grubs:0,king:0,assembly:0,majors:0,matchup:0},north:{thorns:0,mantis:0,grubs:0,king:0,assembly:0,majors:0,matchup:0}} : null;
        const totals = { south: 0, north: 0 }, details = detailed ? [] : null;
        for (const {piece,from,squares} of entries) {
            const side = piece.side, enemy = game.other(side), style = STYLE[piece.race];
            const x = from%8, y = Math.floor(from/8), progress = side === "south" ? y : 7-y;
            const center = 7-Math.abs(x-3.5)-Math.abs(y-3.5);
            const value = VALUE[piece.type];
            let position = 0, safeMobility = 0, centralReach = 0, occupation = 0, development = 0, flank = 0, strategyScore = 0;
            let safeDiagonals = 0, safeLeaps = 0;
            for (const to of squares) {
                const target = board[to];
                if (target && target.side === side) continue;
                if (!pawnControl[enemy][to] || value <= VALUE.P) {
                    safeMobility++;
                    centralReach += CENTER[to];
                    if (Math.abs(to%8-x)===Math.abs(Math.floor(to/8)-y)) safeDiagonals++;
                    if (piece.type==="A" && Math.abs(to%8-x)*Math.abs(Math.floor(to/8)-y)===2) safeLeaps++;
                }
            }
            if (piece.type === "P") {
                position += progress*5 + progress*progress*1.5 + (3.5-Math.abs(x-3.5))*4;
                if (pawnControl[side][from]) position += style.pawnSupport;
                if (piece.race === "xen" && game.supported(board,from)) position += 8;
                const step = side === "south" ? 8 : -8;
                if (board[from+step]) position -= 8;
                occupation = openingPhase*(CENTER[from]===3 ? 24+(pawnControl[side][from] ? 8 : 0) : CENTER[from] ? 8 : 0);
                flank = -openingPhase*Math.max(0,progress-1)*(x===0 || x===7 ? 4 : x===1 || x===6 ? 2 : 0);
                position += occupation+flank;
                let passed = true;
                for (const other of entries) {
                    if (other.piece.side !== enemy || other.piece.type !== "P" || Math.abs(other.from%8-x)>1) continue;
                    const otherRank = Math.floor(other.from/8);
                    if (side === "south" ? otherRank > y : otherRank < y) { passed = false; break; }
                }
                if (passed) {
                    const choices = game.promotionChoices(piece,(side === "south" ? 56 : 0)+x,board);
                    const promotionValue = Math.max(...choices.map(type => VALUE[type]),VALUE.P);
                    position += progress*progress*2 * promotionValue/900;
                }
            } else if (piece.type === "K") {
                if (endgame) position += center*8;
                else {
                    position -= progress*12;
                    const ahead = y+(side === "south" ? 1 : -1);
                    for (let dx=-1;dx<=1;dx++) if (x+dx>=0 && x+dx<8 && ahead>=0 && ahead<8) {
                        const cover=board[ahead*8+x+dx];
                        if (cover && cover.side===side && cover.type==="P") position+=10;
                    }
                    let danger = control[enemy][from]*2;
                    for (const to of squares) danger += control[enemy][to] ? (control[side][to] ? 1 : 2) : 0;
                    position -= Math.min(12,danger)*style.kingDanger;
                    // A sheltered Hum king on c/g is a useful result of castling.
                    if (["hum","arch"].includes(piece.race) && progress===0 && (x===2 || x===6)) position+=14;
                }
            } else {
                position += center*(["N","S"].includes(piece.type) ? 9 : ["B","T","M"].includes(piece.type) ? 5 : 2);
                position += safeMobility*(["Q","E","A"].includes(piece.type) ? 2 : 2.5);
                if (["N","B","S","T","M"].includes(piece.type)) {
                    development = openingPhase*(progress>0 ? Math.min(style.development,centralReach*2) : -style.development);
                    position += development;
                }
                if (["R","Q","E"].includes(piece.type) && !pawns[side][x]) position += pawns[enemy][x] ? 10 : 18;
                // Attacks by cheaper pieces matter even when the square is defended.
                const attacker = leastAttacker[enemy][from];
                if (attacker < Infinity) {
                    if (!control[side][from]) position -= Math.min(value*0.2,18+value*0.08);
                    else if (attacker < value) position -= Math.min(45,(value-attacker)*0.06);
                }
            }
            // Arch must recognize the same Xen formations its opponent values.
            if (useXen && piece.race==="xen") {
                let term;
                if (piece.type==="T") {
                    term="thorns";
                    strategyScore=openingPhase*(Math.min(10,safeDiagonals)*2+(progress>0 ? 12 : -12));
                } else if (piece.type==="M") {
                    term="mantis";
                    // A central leap is useful; repeated queen-like raids while
                    // the Thorns and Springtails remain home consume scarce tempi.
                    strategyScore=-openingPhase*reserves[side]*Math.max(0,progress-2)*2;
                    if (CENTER[from] && pawnControl[side][from]) strategyScore+=openingPhase*10;
                } else if (piece.type==="P") {
                    term="grubs";
                    if (progress>1 && !game.supported(board,from) && !pawnControl[side][from]) strategyScore=-openingPhase*12;
                } else if (piece.type==="K") {
                    term="king";
                    let pressure=0,escapes=0;
                    for (const to of squares) {
                        if (control[enemy][to]) pressure++;
                        if ((!board[to] || board[to].side!==side) && !control[enemy][to]) escapes++;
                    }
                    strategyScore=-Math.min(100,pressure*(4+Math.max(0,2-escapes)*3));
                    // Sparse material does not make a surviving Apex or
                    // queen harmless. Keep pressure penalties in every phase.
                    if (endgame && heavy[enemy]) strategyScore-=center*6;
                }
                position+=strategyScore;
                if (detailed && term) coordination[side][term]+=strategyScore;
            }
            if (useArch && piece.race==="arch") {
                if (piece.type==="A" || piece.type==="E") {
                    const flank=x===0 || x===7 ? 2 : x===1 || x===6 ? 1 : 0;
                    const guardDebt=homeBishops[side]+(shelter[side]<2 ? 1 : 0);
                    strategyScore=-openingPhase*guardDebt*8*(Math.max(0,progress-2)+flank);
                    if (detailed) coordination[side].majors+=strategyScore;
                } else if (piece.type==="K") {
                    let pressure=0,escapes=0;
                    for (const to of squares) {
                        if (control[enemy][to]) pressure++;
                        if ((!board[to] || board[to].side!==side) && !control[enemy][to]) escapes++;
                    }
                    strategyScore=-Math.min(140,pressure*(6+Math.max(0,2-escapes)*4));
                    strategyScore-=openingPhase*Math.max(0,3-shelter[side])*12;
                    if (endgame && heavy[enemy]) strategyScore-=center*6;
                    if (detailed) coordination[side].king+=strategyScore;
                }
                position+=strategyScore;
            }
            let matchupScore=0;
            if (matchup) {
                const policy=races[side]===ownRace ? MATCHUP_POLICIES[strategy] : OPPONENT_MODELS[races[side]+"-vs-"+races[enemy]];
                if (piece.type==="K") {
                    // Count distinct attackers as well as attacked escape squares.
                    // Apex knight checks and a long-range partner are much
                    // more dangerous together than the same raw ring control.
                    let attackers=0,pressure=0,escapes=0;
                    for (const to of squares) {
                        if (control[enemy][to]) pressure++;
                        if ((!board[to] || board[to].side!==side) && !control[enemy][to]) escapes++;
                    }
                    if (policy.king) for (const entry of entries) {
                        if (entry.piece.side===enemy && entry.piece.type!=="P" && entry.piece.type!=="K" &&
                            entry.squares.some(to=>Math.max(Math.abs(to%8-x),Math.abs(Math.floor(to/8)-y))<=1)) attackers++;
                    }
                    const danger=pressure*(1+Math.min(3,attackers)*0.5)+Math.max(0,2-escapes)*attackers;
                    matchupScore-=Math.min(400,danger*policy.king);
                    // Shelter is valuable while enemy heavy pieces survive,
                    // even when total material happens to cross the phase cutoff.
                    if (!endgame || heavy[enemy]) matchupScore-=Math.max(0,policy.shield-shelter[side])*policy.shelter;
                } else if (piece.type==="P") {
                    if (openingPhase && progress>2 && !pawnControl[side][from] &&
                        !(piece.race==="xen" && game.supported(board,from))) matchupScore-=openingPhase*policy.screen;
                } else {
                    // Hum and Arch cannot afford to treat a loose bishop as a
                    // small positional inconvenience against a swarm of leaps.
                    // Keep the extra caution local to those losing matchups.
                    const attacker=leastAttacker[enemy][from];
                    if (attacker<Infinity) matchupScore-=!control[side][from] ? value*policy.loose : Math.min(90,Math.max(0,value-attacker)*policy.exchange);
                    if (piece.type==="R" && !pawns[side][x]) matchupScore+=policy.openFile*(pawns[enemy][x] ? 1 : 2);
                    // The Apex's knight component needs an outpost, not
                    // just a queen's open rays. Its supported central squares
                    // survive pawn chases and keep both movement modes useful.
                    if (piece.type==="A") {
                        matchupScore+=openingPhase*(policy.architect*CENTER[from]+policy.leaps*safeLeaps);
                        if (CENTER[from] && pawnControl[side][from]) matchupScore+=openingPhase*policy.architect;
                    }
                    if (["N","B","S","T"].includes(piece.type)) {
                        matchupScore+=openingPhase*policy.develop*(progress>0 ? Math.min(1,centralReach/4) : -1);
                    }
                    if (piece.type==="T") matchupScore+=openingPhase*policy.diagonal*Math.min(1,safeDiagonals/6);
                    if (["Q","M","A","E"].includes(piece.type)) {
                        matchupScore-=openingPhase*policy.raid*undeveloped[side]*Math.max(0,progress-2);
                    }
                }
                position+=matchupScore;
                if (detailed) coordination[side].matchup+=matchupScore;
            }
            const contribution = value+position;
            totals[side] += contribution;
            if (detailed) {
                details.push({square:game.coordinate(from),side,race:piece.race,type:piece.type,material:value,controlled:squares.length,safeMobility,safeLeaps,centralReach,strategyScore,matchupScore,position,contribution});
                opening[side].occupation+=occupation;opening[side].development+=development;opening[side].flank+=flank;
            }
        }
        for (const side of sides) {
            for (const count of pawns[side]) if (count>1) totals[side]-=(count-1)*12;
            if (bishops[side]===3) totals[side]+=20;
            let influence=0;
            for (let square=0;square<64;square++) if (CENTER[square]) {
                // Diminishing returns prevent stacked attacks on one square from
                // outweighing material or broad, supported control of the centre.
                influence += Math.min(2,centerControl[side][square])*(CENTER[square]===3 ? 6 : 1.5);
                if (CENTER[square]===3 && pawnControl[side][square]) influence+=10;
            }
            const bonus=influence*openingPhase;
            totals[side]+=bonus;
            if (detailed) opening[side].control=bonus;
            if (useArch && !engines[side]) {
                // A ready fusion is an option even before spending its tempo.
                // Credit it once, matching the one-living-Engine rule.
                const components=entries.filter(e=>e.piece.side===side && e.piece.race==="arch" && ["R","B"].includes(e.piece.type));
                const ready=components.some(a=>components.some(b=>{
                    if (a.piece.type===b.piece.type || !game.isAssembly({...state,turn:side},{from:a.from,to:b.from})) return false;
                    const after=board.slice();after[a.from]=null;after[b.from]={...b.piece,type:"E"};
                    return !game.inCheck(after,side);
                }));
                const option=ready ? openingPhase*60 : 0;
                totals[side]+=option;
                if (detailed) coordination[side].assembly=option;
            }
        }
        // Integer scores make bounded searches and tie handling reproducible.
        const difference = totals.south-totals.north, rounded = Math.round(Math.abs(difference));
        const southScore = rounded ? Math.sign(difference)*rounded : 0;
        const score = perspective === "south" || !southScore ? southScore : -southScore;
        return detailed ? {score,pieces:details,totals,control,opening,strategy,coordination} : score;
    }

    function evaluate(state, perspective = state.turn, options = {}) {
        return evaluatePosition(state,perspective,false,options.strategy || strategyFor(state));
    }

    function inspect(state, perspective = state.turn, options = {}) {
        return evaluatePosition(state,perspective,true,options.strategy || strategyFor(state));
    }

    // Validate only continuations quiescence will actually search. Quiet king
    // moves still use the engine's complete generator so castling stays legal.
    function tacticalActions(state, includeChecks = false) {
        const actions=[],board=state.board,side=state.turn;
        const enemyKing=includeChecks ? board.findIndex(p=>p && p.side!==side && p.type==="K") : -1;
        for(let from=0;from<64;from++) {
            const piece=board[from];if(!piece || piece.side!==side)continue;
            const destinations=piece.type==="K" ? game.legalMoves(state,from) : game.pseudoMoves(board,from);
            if(piece.race==="arch" && (piece.type==="R" || piece.type==="B")) {
                const partnerType=piece.type==="R" ? "B" : "R";
                for(let to=0;to<64;to++) {
                    const partner=board[to];
                    if(partner && partner.side===side && partner.race==="arch" && partner.type===partnerType && game.isAssembly(state,{from,to}))destinations.push(to);
                }
            }
            const ep=state.enPassant;
            if(ep && game.captureSquare(state,{from,to:ep.target})!==ep.target && !destinations.includes(ep.target))destinations.push(ep.target);
            for(const to of destinations) {
                const move={from,to},fusion=game.isAssembly(state,move),victim=board[game.captureSquare(state,move)];
                const promotions=game.promotionChoices(piece,to,board),quiet=!victim && !fusion && !promotions.length;
                // No unpromoted pawn may enter the last rank when every slot is occupied.
                if(piece.type==="P" && Math.floor(to/8)===(side==="south"?7:0) && !promotions.length)continue;
                if(quiet && (enemyKing<0 || (!game.isXenCastle(state,move) && Math.max(Math.abs(to%8-enemyKing%8),Math.abs(Math.floor(to/8)-Math.floor(enemyKing/8)))>3)))continue;
                for(const promotion of (promotions.length ? promotions : [null])) {
                    const action=promotion ? {from,to,promotion} : move;
                    const next=game.advance(state,action);
                    if(game.inCheck(next.board,side))continue;
                    if(quiet && !game.inCheck(next.board,next.turn))continue;
                    actions.push(action);
                }
            }
        }
        if (includeChecks) {
            for (let from=0;from<64;from++) for (const action of game.disassemblyActions(state,from)) {
                const next=game.advance(state,action);
                if (game.inCheck(next.board,next.turn)) actions.push(action);
            }
        }
        return actions;
    }

    function randomFraction(seed) {
        let value = Math.imul(seed ^ (seed >>> 16),0x21f0aaad);
        value = Math.imul(value ^ (value >>> 15),0x735a2d97);
        return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
    }

    function search(state, options = {}) {
        const settings = { ...LEVELS.normal, ...options };
        const strategy=settings.strategy || strategyFor(state);
        if (!["baseline","xen","arch"].includes(strategy) && !MATCHUP_POLICIES[strategy]) throw new Error("Unknown AI strategy");
        const seed = Number(settings.seed) || 1;
        // The play presets opt in. Raw searches used for analysis keep choosing the best move.
        const mistakeSeed = options.mistakeSeed ?? seed;
        const mistake = options.mistakes && randomFraction(mistakeSeed ^ 0x9e3779b9) < options.mistakes.rate ? options.mistakes : null;
        const targetLoss = mistake ? mistake.minLoss + randomFraction(mistakeSeed ^ 0x85ebca6b) * (mistake.maxLoss-mistake.minLoss) : 0;
        const now = () => typeof performance !== "undefined" ? performance.now() : Date.now();
        const started = now(), deadline = settings.timeMs > 0 ? started + settings.timeMs-Math.min(50,settings.timeMs*0.02) : Infinity;
        const maxNodes = Math.max(1,settings.maxNodes), maxDepth = Math.max(1,Math.min(10,settings.maxDepth));
        const table = new Map(), counts = new Map(), aborted = {};
        const evaluations = settings.selective ? new Map() : null;
        const killers = [], history = { south:new Int32Array(4096), north:new Int32Array(4096) };
        for (const key of (settings.history || [])) counts.set(key,(counts.get(key) || 0)+1);
        const rootKey = game.positionKey(state);
        if (!counts.has(rootKey)) counts.set(rootKey,1);
        let nodes = 0;
        const atDrawLimit = position => position.halfmoveClock >= game.NO_PROGRESS_PLIES;
        const same = (a,b) => a && b && a.from === b.from && a.to === b.to && a.promotion === b.promotion && a.disassemble === b.disassemble;
        function staticScore(position, key) {
            const cached = evaluations?.get(key);
            if (cached !== undefined) return cached;
            const score = evaluatePosition(position,position.turn,false,strategy);
            if (evaluations && evaluations.size < 24000) evaluations.set(key,score);
            return score;
        }
        function visit() {
            if (nodes >= maxNodes || now() >= deadline) throw aborted;
            nodes++;
        }
        const moveKey = (move,side) => ((move.from ^ (side === "north" ? 56 : 0))*64 + (move.to ^ (side === "north" ? 56 : 0)));
        function order(position, moves, preferred, ply = 0) {
            return moves.map(move => {
                const victim = position.board[game.captureSquare(position,move)], piece = position.board[move.from];
                const key = moveKey(move,position.turn), killer = killers[ply] || [];
                const assembly = game.isAssembly(position,move);
                const quiet = !victim && !move.promotion && !assembly;
                return { move, key, score: (same(move,preferred) ? 1000000 : 0) +
                    (victim ? 100000 + VALUE[victim.type]*16 - VALUE[piece.type] : 0) +
                    (assembly ? 1000+VALUE.E-VALUE.R-VALUE.B : 0) +
                    (move.promotion ? 80000+VALUE[move.promotion]-100 : 0) +
                    (quiet ? (same(move,killer[0]) ? 50000 : same(move,killer[1]) ? 49000 : history[position.turn][key]) : 0) +
                    (quiet && piece.type!=="K" ? CENTER[move.to]*2 : 0) +
                    (position === state ? tie(move) : 0) };
            }).sort((a,b) => b.score-a.score || a.key-b.key || (a.move.disassemble || a.move.promotion || "").localeCompare(b.move.disassemble || b.move.promotion || "")).map(entry => entry.move);
        }
        function remember(position,move,depth,ply) {
            if (position.board[game.captureSquare(position,move)] || move.promotion || game.isAssembly(position,move)) return;
            const previous = killers[ply] || [];
            if (!same(move,previous[0])) killers[ply] = [move,previous[0]];
            const key=moveKey(move,position.turn),scores=history[position.turn];
            scores[key] = Math.min(4000,scores[key]+depth*depth);
        }

        function descend(position, move, fn) {
            const next = game.advance(position,move), key = game.positionKey(next);
            const previous = counts.get(key) || 0;
            counts.set(key,previous+1);
            try { return previous >= 2 ? 0 : fn(next,key); }
            finally { if (previous) counts.set(key,previous); else counts.delete(key); }
        }
        function quiet(position, alpha, beta, ply, remaining, key) {
            visit();
            if (atDrawLimit(position)) return game.status(position).winner ? -MATE+ply : 0;
            const checked=game.inCheck(position.board,position.turn);
            let moves;
            if(checked) {
                moves=game.legalActions(position);
                if(!moves.length)return -MATE+ply;
            } else {
                // Stand pat must never hide stalemate. One legal action is
                // enough to establish mobility; no need to generate all of them.
                if(!game.hasLegalAction(position))return 0;
                const stand=staticScore(position,key);
                if(stand>=beta)return stand;
                alpha=Math.max(alpha,stand);
                if(remaining<=0)return alpha;
                moves=tacticalActions(position,(strategy==="arch" || MATCHUP_POLICIES[strategy]?.checks) && remaining===3);
            }
            for(const move of order(position,moves,null,ply)) {
                const score=-descend(position,move,(next,nextKey)=>quiet(next,-beta,-alpha,ply+1,remaining-1,nextKey));
                if(score>=beta)return score;
                alpha=Math.max(alpha,score);
            }
            return alpha;
        }
        function negamax(position, depth, alpha, beta, ply, key) {
            if (depth <= 0) return quiet(position,alpha,beta,ply,3,key);
            visit();
            if (atDrawLimit(position)) return game.status(position).winner ? -MATE+ply : 0;
            const cacheKey = key + ":" + (counts.get(key) || 0) + ":" + (position.halfmoveClock ?? 0);
            const cached = table.get(cacheKey), originalAlpha = alpha, originalBeta = beta;
            if (cached && cached.depth >= depth) {
                const cachedScore = cached.score > MATE-1000 ? cached.score-ply : cached.score < -MATE+1000 ? cached.score+ply : cached.score;
                if (cached.flag === "exact") return cachedScore;
                if (cached.flag === "lower") alpha = Math.max(alpha,cachedScore);
                if (cached.flag === "upper") beta = Math.min(beta,cachedScore);
                if (alpha >= beta) return cachedScore;
            }
            const moves = game.legalActions(position);
            if (!moves.length) return game.inCheck(position.board,position.turn) ? -MATE+ply : 0;
            const canReduce = settings.selective && depth >= 3 && !game.inCheck(position.board,position.turn);
            let best = -Infinity, bestMove = null;
            const ordered = order(position,moves,cached && cached.move,ply);
            for (let index = 0; index < ordered.length; index++) {
                const move = ordered[index];
                // Only late quiet moves can get a shallower first probe.
                // Checks, evasions, royal moves and Arch transformations keep full depth.
                const lateQuiet = canReduce && index >= 6 && position.board[move.from].type !== "K" &&
                    !move.promotion && !move.disassemble && !position.board[game.captureSquare(position,move)] &&
                    !game.isAssembly(position,move) && !killers[ply]?.some(killer=>same(move,killer));
                const score = -descend(position,move,(next,nextKey) => {
                    const childDepth = depth-1;
                    if (!settings.selective || index === 0) return negamax(next,childDepth,-beta,-alpha,ply+1,nextKey);
                    const reduced = lateQuiet && !game.inCheck(next.board,next.turn);
                    let value = negamax(next,childDepth-(reduced ? 1 : 0),-alpha-1,-alpha,ply+1,nextKey);
                    if (reduced && value < -alpha) value = negamax(next,childDepth,-alpha-1,-alpha,ply+1,nextKey);
                    if (value < -alpha && value > -beta && beta > alpha+1) {
                        value = negamax(next,childDepth,-beta,-alpha,ply+1,nextKey);
                    }
                    return value;
                });
                if (score > best) { best = score; bestMove = move; }
                alpha = Math.max(alpha,score);
                if (alpha >= beta) { remember(position,move,depth,ply); break; }
            }
            const storedScore = best > MATE-1000 ? best+ply : best < -MATE+1000 ? best-ply : best;
            table.set(cacheKey,{ depth, score: storedScore, move: bestMove, flag: best <= originalAlpha ? "upper" : best >= originalBeta ? "lower" : "exact" });
            return best;
        }
        if (atDrawLimit(state) || counts.get(rootKey) >= 3) {
            return { move: null, score: game.status(state).winner ? -MATE : 0, depth: 0, nodes: 0, elapsedMs: now()-started };
        }
        const rootMoves = order(state,game.legalActions(state));
        if (!rootMoves.length) return { move: null, score: game.inCheck(state.board,state.turn) ? -MATE : 0, depth: 0, nodes: 0, elapsedMs: now()-started };
        let move = rootMoves[0], score = staticScore(state,rootKey), completedDepth = 0, alternative = null;
        // Seeded move ordering varies equivalent openings without using bound scores as exact ties.
        function tie(action) {
            const mask = state.turn === "north" ? 56 : 0;
            let value = (seed ^ ((action.from^mask)*67+(action.to^mask)*131+(action.disassemble || action.promotion || " ").charCodeAt(0))) >>> 0;
            value = Math.imul(value ^ (value >>> 16),0x45d9f3b);
            return ((value ^ (value >>> 16)) >>> 0) / 4294967296 * 0.1;
        }
        for (let depth = 1; depth <= maxDepth; depth++) {
            try {
                let candidate = null, best = -Infinity;
                const scored = mistake ? [] : null;
                for (const action of order(state,rootMoves,move)) {
                    // Widen the root window on a mistake turn. Only moves strictly
                    // inside it have scores we can safely compare with the best move.
                    const floor = mistake ? best-mistake.maxLoss-1 : best;
                    const result = -descend(state,action,(next,key) => negamax(next,depth-1,-Infinity,-floor,1,key));
                    if (scored && result > floor) scored.push({ move: action, score: result });
                    if (result > best) { best = result; candidate = action; }
                }
                move = candidate; score = best; completedDepth = depth;
                alternative = null;
                if (Math.abs(score) > MATE-100) break;
                if (!scored) continue;
                let closest = Infinity;
                for (const entry of scored) {
                    const loss = best-entry.score;
                    if (loss < mistake.minLoss || loss > mistake.maxLoss || Math.abs(entry.score) > MATE-100) continue;
                    if (mistake.quietOnly && (entry.move.promotion || state.board[game.captureSquare(state,entry.move)])) continue;
                    const distance = Math.abs(loss-targetLoss);
                    if (distance < closest) { closest = distance; alternative = entry; }
                }
            } catch (error) {
                if (error !== aborted) throw error;
                break;
            }
        }
        if (alternative) { move = alternative.move; score = alternative.score; }
        return { move, score: score === 0 ? 0 : score, depth: completedDepth, nodes, elapsedMs: now()-started, strategy };
    }

    return { tacticalActions, search, evaluate, inspect, strategyFor, LEVELS, VALUE, MATE, VERSION, POLICY_VERSIONS, MATCHUP_POLICIES, OPPONENT_MODELS, STYLE };
});
