(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) module.exports = factory();
    else root.XhaPieces = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    // Board and replay labels are independent of the stored types and UCI letters.
    const names = {
        hum: { K: "King", Q: "Queen", R: "Rook", B: "Bishop", N: "Knight", P: "Pawn" },
        xen: { K: "Hiveheart", M: "Mantis", T: "Thorn", S: "Springtail", P: "Grub" },
        arch: { K: "Core", A: "Apex", E: "Engine", R: "Rail", B: "Brace", P: "Link" }
    };
    const symbols = { xen: { K: "H", P: "G" }, arch: { K: "C", P: "L" } };
    const pieceName = ({ race, type }) => names[race]?.[type] ?? names.hum[type];
    const pieceSymbol = ({ race, type }) => symbols[race]?.[type] ?? type;

    function moveNotation(move, coordinate) {
        const { piece } = move;
        const from = coordinate(move.from), to = coordinate(move.to);
        const symbol = type => pieceSymbol({ race: piece.race, type });
        const mover = symbol(piece.type);
        if (move.assembly) return `${mover}${from}+${pieceSymbol(move.assembly.partner)}${to}=${symbol("E")}`;
        if (move.disassembly) {
            const stays = move.disassembly.stays, leaves = stays === "R" ? "B" : "R";
            return `${mover}${from}→${symbol(stays)}${from}+${symbol(leaves)}${to}`;
        }
        if (move.xenCastle) return `${mover}${from}↔${symbol("T")}${to}`;
        if (move.rookMove) return move.from < move.to ? "O-O" : "O-O-O";
        const promotion = move.promotion ? "=" + symbol(move.promotion) : "";
        return `${mover}${from}${move.captured ? "×" : "–"}${to}${promotion}`;
    }

    return { pieceName, pieceSymbol, moveNotation };
});
