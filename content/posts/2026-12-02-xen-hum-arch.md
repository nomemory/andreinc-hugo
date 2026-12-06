+++
date = '2026-12-02'
draft = false
title = 'Alien Chess: XEN, HUM, ARCH'
slug = 'xen-hum-arch'
aliases = ['/2026/11/26/xen-hum-arch/']
categories = ['programming']
tags = ['chess', 'game-design']
usekatex = false
+++

This is chess with aliens. I've called it **XHA** (Xen-Hum-Arch). Have a go.

{{< xen_hum_arch >}}

Now that I've got your attention, what's different? For a start, there are three *races* you can play (**Xen**, **Hum**, and **Arch**).

**Hum** is the human side. If you know how to play ordinary chess, you already know how all its pieces move.

**Xen** gets two extra pieces to start with, and its *Grubs* (pawns) can help each other advance. It has its own pieces in place of the usual rooks, bishops, knights, and queens. On their own, they're about *average*. They work better together.

**Arch** gets fewer pieces and makes up for it with stronger ones. Some can *assemble* into even stronger pieces, and you can take them apart again.

# But why?! {#but-why-}

I've wanted to make something like this since I was seven or eight. Basically, chess with three StarCraft-like races. I remember trying different chess "variants" with friends. I colored bits of cardboard or used plastic figurines. Those were the days.

There are other asymmetrical chess variants, of course. This one is *mine*.

# How the new pieces actually move

{{< xha_piece_guide >}}

## Is the game balanced? {#is-the-game-balanced-}

I don't know.

I've spent weeks and tokens to make sure there's at least some form of balance.

First, I was using the "primitive" AI that comes with the browser game for balance. It was a terrible idea because that AI had a few blind spots.

Then I found [Fairy-Stockfish](https://fairy-stockfish.github.io/), which was built specifically for those types of projects.

I've added my customisations:

- Added [`src/xha.inc`](/downloads/xen-hum-arch/fairy-stockfish/src/xha.inc) for XHA's special moves and the Hiveheart-and-Springtail endgame table.
- Changed [`src/variant.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/variant.cpp), [`src/variant.h`](/downloads/xen-hum-arch/fairy-stockfish/src/variant.h), and [`src/parser.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/parser.cpp) to read the race settings and classify the new pieces by how they move.
- Changed [`src/types.h`](/downloads/xen-hum-arch/fairy-stockfish/src/types.h), [`src/movegen.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/movegen.cpp), [`src/position.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/position.cpp), and [`src/position.h`](/downloads/xen-hum-arch/fairy-stockfish/src/position.h) so the engine can represent, generate, validate, play, and undo XHA moves.
- Changed [`src/evaluate.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/evaluate.cpp) and [`src/evaluate.h`](/downloads/xen-hum-arch/fairy-stockfish/src/evaluate.h) to account for the new pieces in mobility and royal safety.
- Changed [`src/material.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/material.cpp) and [`src/material.h`](/downloads/xen-hum-arch/fairy-stockfish/src/material.h) to score the new pieces and skip the standard chess material-imbalance formula for XHA.
- Changed [`src/pawns.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/pawns.cpp) to evaluate Xen's kingside castling destination and [`src/psqt.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/psqt.cpp) to account for each side's promotion choices.
- Changed [`src/endgame.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/endgame.cpp) to account for XHA mating material and use the new endgame table where applicable.
- Changed [`src/uci.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/uci.cpp) and [`src/ucioption.cpp`](/downloads/xen-hum-arch/fairy-stockfish/src/ucioption.cpp) to handle the new move notation and expose XHA diagnostics and evaluation settings.

I also added a separate [`variants.ini`](/downloads/xen-hum-arch/fairy-stockfish/variants.ini) with the starting positions and promotion rules for all nine ordered pairings.

> I kept the patch, GPL licence, and Fairy-Stockfish contributor list in the full engine archive.

Then I let the engine play by itself. I was looking for positions that were balanced at depth=16 and at depth=4 or 8 as well. And I found some.

{{< xha_balanced_openings >}}

There are many other openings that had balanced scores, and others that were in the 40%–60% range. So my superficial conclusion is that there is some sort of balance.

# Three annotated games {#three-games-from-self-play}

I wanted games where both sides get to try something for a while, so I asked Codex to pick the most interesting games that stayed close, one for each pairing.

The depth-14 evaluation stayed within a pawn of even for 32 to 85 plies in a row (one ply is one side's move).

{{< xha_replay game="hum-xen-two-rooks-pursuit" >}}

{{< xha_replay game="hum-arch-queen-for-apex" >}}

{{< xha_replay game="xen-arch-engine-changes-partners" >}}

# Membranes

The following are some animations I call "membranes" to show how the races are "controlling" the board. To be honest, I was curious to see if the computer would play XEN the way I'd imagined it (some sort of "mold"/"bug colony" that grows in control). The results were just a little underwhelming, but here are the "membrane" animations.

{{< xha_membranes >}}

The animations don't prove anything...

# Some Puzzles

And lastly, I invited ChatGPT to scan existing games that had already been played (60k++ games were played by the engine) to see if it could find interesting puzzles and tactics. The results were again a little underwhelming (with a few notable exceptions), so here are some tactics from *alien chess*.

{{< xha_replay game="xen-skitter-fork" mode="tactic" >}}

{{< xha_replay game="arch-engineer-split-tactic" mode="tactic" >}}

{{< xha_replay game="hum-knight-fork" mode="tactic" >}}

{{< xha_replay game="hum-en-passant-check" mode="tactic" >}}

{{< xha_replay game="arch-assembly-check" mode="tactic" >}}

{{< xha_replay game="hum-knight-promotion-check" mode="tactic" >}}

## Mate in two

Find South's first move. North gets a reply, and then you get to give mate. There's only one first move that forces it in each position. **Reveal solution** shows all three moves, including North's defense.

{{< xha_replay game="mate-two-xen-drones" mode="puzzle" >}}

{{< xha_replay game="mate-two-xen-castling" mode="puzzle" >}}

{{< xha_replay game="mate-two-arch-assembly" mode="puzzle" >}}

{{< xha_replay game="mate-two-arch-disassembly" mode="puzzle" >}}

## Mate in three

{{< xha_replay game="mate-three-xen-skitter" mode="tactic" >}}

{{< xha_replay game="mate-three-xen-spitter" mode="tactic" >}}

{{< xha_replay game="mate-three-arch-assembly" mode="tactic" >}}

{{< xha_replay game="mate-three-arch-disassembly" mode="tactic" >}}

# Final thoughts

It wasn't the *programming* experience I imagined it to be, but I tried to do my best and learn something during this process, and I had some **random** realisations.

1. I understand more about the internals of Stockfish. For example, I didn't know about the heuristic component of piece evaluation or how it measures king safety and assesses mobility and dynamism.

2. After I finished the project and brought it to a decent MVP state, the taste was bittersweet. Maybe because all my life I've trained myself to put effort into things I want to derive pleasure from. This was more of an exercise in vibe coding.

3. I don't expect that anyone will actually play this, but personally, I am going to play until I'm able to beat the first level of difficulty, which should blunder 25% of the time.

4. I forget what pieces are worth, so not all the exchanges I make are advantageous.

5. I might vibe-code a multiplayer server for it, someday.
