/* Xen, Hum, Arch extensions for Fairy-Stockfish. GPL-3.0-or-later.
 * Engineer=CUSTOM_PIECE_1; race IDs: Hum=1, Xen=2, Arch=3.
 * This file is included after position.cpp, so it shares its internal helpers.
 */
namespace Stockfish {

namespace {
// Exact K+Skitter versus K attractor. No fifty-move rule applies in XHA.
// Encode a win as optimal DTM+1; zero is a draw (or an illegal state).
// The independently verified retrograde audit lives in scripts/.
std::vector<uint16_t> xha_skitter_table() {
    constexpr int size = 64 * 64 * 64 * 2;
    auto adjacent = [](int a, int b) {
        return std::max(std::abs(a % 8 - b % 8), std::abs(a / 8 - b / 8)) <= 1;
    };
    auto attacks = [](int a, int b) {
        int dx = std::abs(a % 8 - b % 8), dy = std::abs(a / 8 - b / 8);
        return (dx == 0 || dy == 0) && dx + dy > 0 && dx + dy <= 2;
    };
    auto index = [](int k, int w, int s, int turn) { return (((k * 64 + w) * 64 + s) * 2 + turn); };
    auto legal = [&](int k, int w, int s, int turn) {
        return k != s && w != s && !adjacent(k, w) && (turn || !attacks(s, w));
    };
    auto neighbours = [](int at, auto action) {
        for (int y = -1; y <= 1; ++y)
            for (int x = -1; x <= 1; ++x)
                if ((x || y) && at % 8 + x >= 0 && at % 8 + x < 8
                    && at / 8 + y >= 0 && at / 8 + y < 8)
                    action(at + x + 8 * y);
    };
    std::vector<uint16_t> distance(size);
    std::vector<uint8_t> remaining(size);
    std::vector<int> queue;
    queue.reserve(size);
    for (int k = 0; k < 64; ++k)
        for (int w = 0; w < 64; ++w)
            for (int s = 0; s < 64; ++s)
                for (int turn = 0; turn < 2; ++turn)
                {
                    if (!legal(k, w, s, turn)) continue;
                    int id = index(k, w, s, turn), degree = 0;
                    if (!turn)
                    {
                        neighbours(k, [&](int to) { degree += to != s && !adjacent(to, w); });
                        for (int to = 0; to < 64; ++to)
                            degree += to != k && to != w && attacks(s, to);
                    }
                    else neighbours(w, [&](int to) {
                        // Capturing the Skitter is a legal escape to K versus K.
                        degree += !adjacent(to, k) && (to == s || !attacks(s, to));
                    });
                    remaining[id] = uint8_t(degree);
                    if (turn && !degree && attacks(s, w))
                    {
                        distance[id] = 1;
                        queue.push_back(id);
                    }
                }
    for (size_t at = 0; at < queue.size(); ++at)
    {
        int id = queue[at], turn = id % 2, s = (id >> 1) % 64;
        int w = (id >> 7) % 64, k = id >> 13;
        auto predecessor = [&](int pk, int pw, int ps, int pt) {
            int previous = index(pk, pw, ps, pt);
            if (!legal(pk, pw, ps, pt) || distance[previous]) return;
            if (!pt || --remaining[previous] == 0)
            {
                distance[previous] = distance[id] + 1;
                queue.push_back(previous);
            }
        };
        if (turn)
        {
            neighbours(k, [&](int old) { predecessor(old, w, s, 0); });
            for (int old = 0; old < 64; ++old)
                if (attacks(s, old)) predecessor(k, w, old, 0);
        }
        else neighbours(w, [&](int old) { predecessor(k, old, s, 1); });
    }
    return distance;
}
const std::vector<uint16_t>& xha_skitter_distances() {
    static const std::vector<uint16_t> distance = xha_skitter_table();
    return distance;
}
} // namespace

Value Position::xha_skitter_value(Color strongSide) const {
    const auto& distance = xha_skitter_distances();
    int k = int(square<KING>(strongSide)), w = int(square<KING>(~strongSide));
    int s = int(lsb(pieces(strongSide, CUSTOM_PIECE_2)));
    int encoded = distance[(((k * 64 + w) * 64 + s) * 2 + int(side_to_move() != strongSide))];
    if (!encoded) return VALUE_DRAW;
    Value value = VALUE_KNOWN_WIN + PieceValue[MG][make_piece(strongSide, CUSTOM_PIECE_2)]
                  + Value((60 - encoded) * 8);
    return strongSide == side_to_move() ? value : -value;
}

std::string Position::xha_skitter_audit() const {
    const auto& distance = xha_skitter_distances();
    uint64_t checksum = 14695981039346656037ULL;
    int won = 0, maxDtm = 0;
    for (uint16_t encoded : distance)
    {
        checksum ^= encoded & 255;
        checksum *= 1099511628211ULL;
        checksum ^= encoded >> 8;
        checksum *= 1099511628211ULL;
        if (encoded) { ++won; maxDtm = std::max(maxDtm, int(encoded) - 1); }
    }
    return "xha-skitter-audit entries=" + std::to_string(distance.size())
           + " won=" + std::to_string(won) + " maxDTM=" + std::to_string(maxDtm)
           + " checksum=" + std::to_string(checksum);
}

bool Position::xha_pseudo_legal(Move m) const {
    if (!xha_rules() || !is_xha_move(m)) return false;
    Square from = from_sq(m), to = to_sq(m);
    if (!is_ok(from) || !is_ok(to) || from == to) return false;
    Piece pc = piece_on(from), target = piece_on(to);
    if (!pc || color_of(pc) != sideToMove) return false;
    if (type_of(m) == XHA_XEN_CASTLE) {
        if (!xha_xen(sideToMove) || type_of(pc) != KING || checkers()) return false;
        Square home = make_square(FILE_E, castling_rank(sideToMove));
        if (from != home || rank_of(to) != castling_rank(sideToMove)) return false;
        if (file_of(to) != FILE_C && file_of(to) != FILE_F) return false;
        CastlingRights right = sideToMove & (file_of(to) == FILE_F ? KING_SIDE : QUEEN_SIDE);
        return can_castle(right) && target == make_piece(sideToMove, CUSTOM_PIECE_3);
    }
    if (var->xhaRace[sideToMove] != 3) return false;
    if (type_of(m) == XHA_ASSEMBLE) {
        if (!target || color_of(target) != sideToMove || count(sideToMove, CUSTOM_PIECE_1)) return false;
        if (!((type_of(pc) == ROOK && type_of(target) == BISHOP) ||
              (type_of(pc) == BISHOP && type_of(target) == ROOK))) return false;
        return attacks_from(sideToMove, type_of(pc), from) & to;
    }
    return type_of(pc) == CUSTOM_PIECE_1 && !target && (attacks_bb<KING>(from) & to);
}

bool Position::xha_attacked_after(Move m, Color royalColor) const {
    Square from = from_sq(m), to = to_sq(m), king = square<KING>(royalColor);
    Color us = sideToMove;
    bool swap = type_of(m) == XHA_XEN_CASTLE;
    if (swap && royalColor == us) king = to;
    bool assemble = type_of(m) == XHA_ASSEMBLE;
    PieceType stays = type_of(m) == XHA_SPLIT_ROOK ? ROOK : BISHOP;
    Bitboard occupied = swap ? pieces() : assemble ? ((pieces() ^ from) | to) : (pieces() | to);
    for (Square s = SQ_A1; s <= SQ_H8; ++s) {
        Piece pc = swap ? (s == from ? piece_on(to) : s == to ? piece_on(from) : piece_on(s))
                 : s == from ? (assemble ? NO_PIECE : make_piece(us, stays))
                 : s == to ? make_piece(us, assemble ? CUSTOM_PIECE_1 : stays == ROOK ? BISHOP : ROOK)
                           : piece_on(s);
        if (pc && color_of(pc) != royalColor && (attacks_bb(color_of(pc), type_of(pc), s, occupied) & king)) return true;
    }
    return false;
}

ExtMove* Position::xha_moves(ExtMove* list, GenType type) const {
    if (!xha_rules()) return list;
    auto add = [&](Move m) {
        if (!xha_pseudo_legal(m)) return;
        if (type == QUIET_CHECKS && !xha_attacked_after(m, ~sideToMove)) return;
        *list++ = m;
    };
    if (xha_xen(sideToMove)) {
        if (type != CAPTURES && type != EVASIONS && !checkers()) {
            Square from = make_square(FILE_E, castling_rank(sideToMove));
            for (File file : { FILE_C, FILE_F })
                add(make<XHA_XEN_CASTLE>(from, make_square(file, castling_rank(sideToMove))));
        }
        return list;
    }
    if (var->xhaRace[sideToMove] != 3) return list;
    // Treat assembly as a material-changing tactical action, not a capture.
    // Generate it once with CAPTURES, never again in QUIET_CHECKS.
    if (type != QUIETS && type != QUIET_CHECKS && !count(sideToMove, CUSTOM_PIECE_1)) {
        for (Bitboard b = pieces(sideToMove, ROOK, BISHOP); b;) {
            Square from = pop_lsb(b);
            PieceType partner = type_of(piece_on(from)) == ROOK ? BISHOP : ROOK;
            Bitboard targets = attacks_from(sideToMove, type_of(piece_on(from)), from) & pieces(sideToMove, partner);
            while (targets) add(make<XHA_ASSEMBLE>(from, pop_lsb(targets)));
        }
    }
    if (type != CAPTURES) {
        for (Bitboard b = pieces(sideToMove, CUSTOM_PIECE_1); b;) {
            Square from = pop_lsb(b);
            for (Bitboard targets = attacks_bb<KING>(from) & ~pieces(); targets;) {
                Square to = pop_lsb(targets);
                add(make<XHA_SPLIT_ROOK>(from, to));
                add(make<XHA_SPLIT_BISHOP>(from, to));
            }
        }
    }
    return list;
}

void Position::xha_do_move(Move m, StateInfo& next) {
    assert(xha_pseudo_legal(m));
#ifndef NO_THREADS
    if (thisThread) thisThread->nodes.fetch_add(1, std::memory_order_relaxed);
#endif
    Square from = from_sq(m), to = to_sq(m);
    // Copy only the initialized history prefix; rebuild derived state below.
    std::memset(static_cast<void*>(&next), 0, sizeof(StateInfo));
    std::memcpy(static_cast<void*>(&next), static_cast<void*>(st), offsetof(StateInfo, key));
    next.previous = st;
    next.xhaFrom = piece_on(from); next.xhaTo = piece_on(to);
    next.xhaPromotedFrom = is_promoted(from); next.xhaPromotedTo = is_promoted(to);
    next.xhaUnpromotedFrom = unpromoted_piece_on(from); next.xhaUnpromotedTo = unpromoted_piece_on(to);
    st = &next;
    ++gamePly; ++st->rule50; ++st->pliesFromNull;
    st->epSquares = 0;
    st->capturedPiece = st->unpromotedCapturedPiece = NO_PIECE;
    st->promotionPawn = NO_PIECE; st->capturedpromoted = false; st->pass = false;
    st->flippedPieces = 0; st->chased = 0; st->shak = st->bikjang = false;
    st->accumulator.computed[WHITE] = st->accumulator.computed[BLACK] = false;
    st->dirtyPiece.dirty_num = 0; // XHA builds use handcrafted evaluation.
    remove_piece(from);
    if (type_of(m) == XHA_XEN_CASTLE) {
        remove_piece(to);
        put_piece(st->xhaTo, from, st->xhaPromotedTo, st->xhaUnpromotedTo);
        put_piece(st->xhaFrom, to, st->xhaPromotedFrom, st->xhaUnpromotedFrom);
        st->castlingRights &= ~(sideToMove & ANY_CASTLING);
    } else if (type_of(m) == XHA_ASSEMBLE) {
        remove_piece(to);
        put_piece(make_piece(sideToMove, CUSTOM_PIECE_1), to);
        st->castlingRights &= ~(castlingRightsMask[from] | castlingRightsMask[to]);
    } else {
        PieceType stays = type_of(m) == XHA_SPLIT_ROOK ? ROOK : BISHOP;
        put_piece(make_piece(sideToMove, stays), from);
        put_piece(make_piece(sideToMove, stays == ROOK ? BISHOP : ROOK), to);
        // Restoring a component never restores castling rights.
    }
    sideToMove = ~sideToMove;
    set_state(st); st->move = m;
    st->repetition = 0;
    int end = std::min(st->rule50, st->pliesFromNull);
    if (end >= 4) {
        StateInfo* previous = st->previous->previous;
        for (int i = 4; i <= end; i += 2) {
            previous = previous->previous->previous;
            if (previous->key == st->key) { st->repetition = previous->repetition ? -i : i; break; }
        }
    }
    assert(pos_is_ok());
}

void Position::xha_undo_move(Move m) {
    Square from = from_sq(m), to = to_sq(m);
    if (!empty(from)) remove_piece(from);
    remove_piece(to);
    put_piece(st->xhaFrom, from, st->xhaPromotedFrom, st->xhaUnpromotedFrom);
    if (st->xhaTo) put_piece(st->xhaTo, to, st->xhaPromotedTo, st->xhaUnpromotedTo);
    sideToMove = ~sideToMove;
    st = st->previous;
    --gamePly;
    assert(pos_is_ok());
}
} // namespace Stockfish
