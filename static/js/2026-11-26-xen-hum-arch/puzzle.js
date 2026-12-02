(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) module.exports = factory(require("./engine.js"));
    else root.XhaPuzzle = factory(root.XhaChess);
})(typeof globalThis !== "undefined" ? globalThis : this, function (game) {
    "use strict";

    function sameAction(a, b) {
        return a && b && a.from === b.from && a.to === b.to &&
            (a.promotion ?? null) === (b.promotion ?? null) &&
            (a.disassemble ?? null) === (b.disassemble ?? b.disassembly?.stays ?? null);
    }

    function grade({ state, history, startPly, goal, action, preferredReply }) {
        const attacker = state.turn;
        const endPly = startPly + 2 * (goal.mate ?? goal.turns ?? goal.checks.length) - 1;
        const visits = new Map(history);

        function qualifies(position) {
            const step = Math.floor((position.ply - startPly - 1) / 2);
            const requirement = goal.checks?.[step] ?? (goal.firstCheck && step === 0 ? "check" : null);
            return !requirement || ((requirement === "check" || position.lastMove[requirement]) &&
                game.inCheck(position.board, position.turn));
        }

        function achieved(position) {
            if (position.turn === attacker) return false;
            if (goal.mate) return game.inCheck(position.board, position.turn) && !game.hasLegalAction(position);
            if (goal.capture) return position.lastMove.captured?.type === goal.capture;
            return position.ply === endPly;
        }

        function withVisit(position, visit) {
            // The search shares the game history and removes each speculative visit on return.
            const key = game.positionKey(position);
            const count = visits.get(key) ?? 0;
            if (count >= 2 || position.halfmoveClock >= game.NO_PROGRESS_PLIES) return false;
            visits.set(key, count + 1);
            const answer = visit();
            if (count) visits.set(key, count);
            else visits.delete(key);
            return answer;
        }

        function winsWithin(position, plies) {
            if (achieved(position)) return true;
            if (!plies) return false;
            return withVisit(position, () => {
                const attacking = position.turn === attacker;
                const children = game.legalActions(position).map(move => game.advance(position, move));
                if (!children.length) return false;
                if (!attacking) return children.every(child => winsWithin(child, plies - 1));
                if (goal.mate) {
                    children.sort((a, b) => Number(game.inCheck(b.board, b.turn)) - Number(game.inCheck(a.board, a.turn)));
                }
                return children.some(child => qualifies(child) && winsWithin(child, plies - 1));
            });
        }

        if (state.ply >= endPly || (visits.get(game.positionKey(state)) ?? 0) >= 3 ||
            state.halfmoveClock >= game.NO_PROGRESS_PLIES) return null;
        const legal = game.legalActions(state).find(candidate => sameAction(candidate, action));
        if (!legal) return null;
        const move = game.advance(state, legal);
        if (!qualifies(move)) return null;
        if (achieved(move)) return { move, solved: true };

        const limit = endPly - move.ply - 1;
        if (limit < 1) return null;
        return withVisit(move, () => {
            const responses = game.legalActions(move);
            if (!responses.length) return null;
            const preferred = responses.findIndex(candidate => sameAction(candidate, preferredReply));
            if (preferred > 0) responses.unshift(...responses.splice(preferred, 1));
            let reply = null, longest = 0;
            for (const response of responses) {
                const position = game.advance(move, response);
                if (!winsWithin(position, limit)) return null;
                // Pick the defense with the latest mate under optimal play.
                let distance = 1;
                while (distance < limit && !winsWithin(position, distance)) distance += 2;
                if (distance > longest) {
                    longest = distance;
                    reply = position;
                }
            }
            return { move, reply, solved: false };
        }) || null;
    }

    return { grade, sameAction };
});
