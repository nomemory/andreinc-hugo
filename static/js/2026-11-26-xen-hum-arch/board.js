(function () {
    "use strict";
    const game = window.XhaChess;
    if (!game || !window.XhaPieces) return;
    const { pieceName, pieceSymbol, moveNotation } = window.XhaPieces;
    const CLASSIC_COLORS = {
        north: { fill: "#fffdf7", shade: "#d2cbbd", outline: "#27241f", detail: "#6c6355", archInlay: "#275f66" },
        south: { fill: "#4f5054", shade: "#121315", outline: "#141517", detail: "#c3c1ba", rim: "#d4d0c7", archInlay: "#9cddd8" }
    };
    const BOARD_STYLES = {
        classic: {
            frame: "#0c0c0b", coordinates: "#a49d91", squareLight: "#cfc9bc", squareDark: "#6b665d",
            selection: "#f2efe733", lastMove: "#f2efe71f", shadow: "#00000055"
        },
        walnut: {
            frame: "#332218", coordinates: "#f2d9b5", squareLight: "#e3bd8e", squareDark: "#966749",
            trim: "#b48155", engraving: "#4b271b26",
            tileMarks: [
                new Path2D("M0 17 Q28 14 56 21 T92 23 M0 52 Q22 58 53 51 T92 52 M0 74 Q36 69 58 76 T92 74"),
                new Path2D("M0 11 Q24 10 48 15 T92 13 M0 35 Q28 45 48 40 T92 39 M0 69 Q29 65 56 68 T92 73")
            ],
            selection: "#ffdd764f", lastMove: "#ffdd7632", shadow: "#29130c66",
            pieces: {
                north: { fill: "#fff8e8", shade: "#d8c5a3", outline: "#38241b", detail: "#6c5036", archInlay: "#306165" },
                south: { fill: "#53453d", shade: "#151110", outline: "#211711", detail: "#ebcb9f", rim: "#f4d9b2", archInlay: "#b3e4d1" }
            }
        },
        blueprint: {
            frame: "#0c253b", coordinates: "#c0e9f5", squareLight: "#83afc7", squareDark: "#365c78",
            trim: "#75c7e3", grid: "#162f4780", coordinateFont: "20px ui-monospace, monospace",
            selection: "#9bedff66", lastMove: "#9bedff40",
            pieces: {
                north: { fill: "#f2fcff", outline: "#102c44", detail: "#315a76", archInlay: "#147480" },
                south: { fill: "#101b2a", outline: "#0b1524", detail: "#c1e2ee", rim: "#c5e8f3", archInlay: "#82efde" }
            }
        },
        astral: {
            frame: "#162e31", coordinates: "#f9e4aa", squareLight: "#c5ad79", squareDark: "#417b80",
            trim: "#deba6d", engraving: "#fff3c949", grid: "#1c363b70",
            selection: "#fbe6a96b", lastMove: "#fbe6a93d", shadow: "#102a3059",
            tileMarks: [
                new Path2D("M46 5 L86 46 L46 87 L6 46 Z M46 0 V15 M92 46 H77 M46 92 V77 M0 46 H15"),
                new Path2D("M8 8 H28 L46 26 L64 8 H84 V28 L66 46 L84 64 V84 H64 L46 66 L28 84 H8 V64 L26 46 L8 28 Z")
            ]
        },
        brood: {
            frame: "#271829", coordinates: "#f3cdd2", squareLight: "#c4a0a9", squareDark: "#744c6c",
            trim: "#b77b99", engraving: "#3517374d",
            selection: "#ffc5e26b", lastMove: "#ffc5e240", shadow: "#2312236b",
            tileMarks: [
                new Path2D("M2 14 C24 17 12 42 32 53 S53 57 72 90 M19 37 Q33 37 44 29 M32 53 Q27 67 15 75 M51 64 Q70 64 83 76 M56 1 Q55 19 80 26 L91 28"),
                new Path2D("M91 5 Q60 10 63 35 T48 66 Q30 80 24 92 M61 34 Q44 16 34 17 M51 63 Q73 58 82 70 M2 6 Q16 13 18 33")
            ]
        },
        bastion: {
            frame: "#302a2a", coordinates: "#f6dfc4", squareLight: "#bbaca0", squareDark: "#784c4d",
            trim: "#d0a587", engraving: "#4c252959", grid: "#22212465",
            selection: "#ffcb8463", lastMove: "#ffcb843b", shadow: "#25171a66",
            tileMarks: [
                new Path2D("M6 23 V11 L11 6 H23 M69 6 H81 L86 11 V23 M86 69 V81 L81 86 H69 M23 86 H11 L6 81 V69 M13 13 h3 m60 0 h3 M13 79 h3 m60 0 h3")
            ]
        },
        derelict: {
            frame: "#172622", coordinates: "#c8e3ca", squareLight: "#aebeb0", squareDark: "#4e6d63",
            trim: "#91b19e", engraving: "#223e3978",
            selection: "#d7efab65", lastMove: "#d7efab3d", shadow: "#11272266",
            tileMarks: [
                new Path2D("M11 0 V26 L17 32 V60 L11 66 V92 M81 0 V26 L75 32 V60 L81 66 V92 M0 12 H5 M87 12 H92 M0 80 H5 M87 80 H92"),
                new Path2D("M0 11 H26 L32 17 H60 L66 11 H92 M0 81 H26 L32 75 H60 L66 81 H92 M12 0 V5 M12 87 V92 M80 0 V5 M80 87 V92")
            ]
        },
        neon: {
            frame: "#211638", coordinates: "#fac5f3", squareLight: "#a995bd", squareDark: "#4c406e",
            trim: "#f889da", engraving: "#e7a8ff4d", grid: "#23194060",
            selection: "#ff9be774", lastMove: "#ff9be748",
            tileMarks: [
                new Path2D("M3 20 L20 3 M3 36 L36 3 M56 89 L89 56 M72 89 L89 72"),
                new Path2D("M72 3 L89 20 M56 3 L89 36 M3 56 L36 89 M3 72 L20 89")
            ]
        },
        pixel: {
            frame: "#1d2648", coordinates: "#bdebf0", squareLight: "#a9b9cf", squareDark: "#52688a",
            trim: "#8addde", engraving: "#202d555a",
            coordinateFont: "20px ui-monospace, monospace",
            selection: "#9ff2eb74", lastMove: "#9ff2eb44", shadow: "#121a305a",
            tileMarks: [
                new Path2D("M4 21 V4 H21 M9 16 V9 H16 M71 88 H88 V71 M76 83 H83 V76"),
                new Path2D("M71 4 H88 V21 M76 9 H83 V16 M4 71 V88 H21 M9 76 V83 H16")
            ]
        },
        runehold: {
            frame: "#292f25", coordinates: "#f3e2bb", squareLight: "#cbc09b", squareDark: "#697855",
            trim: "#afb383", engraving: "#37412b53",
            selection: "#fce4a674", lastMove: "#fce4a647", shadow: "#21251a66",
            tileMarks: [
                new Path2D("M0 17 L11 23 L18 16 L16 8 L26 0 M0 75 L9 70 L14 77 L8 86 L13 92 M92 10 L80 15 L74 25 M73 92 L79 83 L87 81 L92 72"),
                new Path2D("M4 15 L16 5 H30 M4 15 L16 25 L25 18 L16 12 M88 77 L76 87 H62 M88 77 L76 67 L67 74 L76 80 M92 20 L84 25 L90 31 M0 66 L8 61 L2 55")
            ]
        }
    };
    const MARKER_INK = "#171716";
    const MARKER_LIGHT = "#fff9ec";
    const RACE = { hum: "Hum", xen: "Xen", arch: "Arch" };
    const GUIDE_PIECES = {
        hum: ["K", "Q", "R", "B", "N", "P"],
        xen: ["K", "M", "T", "S", "P"],
        arch: ["K", "A", "E", "R", "B", "P"]
    };
    const PROMOTION_GUIDE = {
        hum: "A pawn reaching the far rank promotes to a Queen, Rook, Bishop or Knight.",
        xen: "A Grub reaching the far rank promotes to a Thorn, Springtail or Mantis. Each side can have one Mantis at a time.",
        arch: "A Link reaching the far rank promotes to an Apex or Engine. Each side can have one of each. If both are on the board, the Link must wait."
    };
    const title = value => value[0].toUpperCase() + value.slice(1);
    const rules = piece => ({
        K: "One square in any direction. Keep it out of check." + (piece.race === "xen"
            ? " To castle, select the unmoved Hiveheart and then an original unmoved Thorn to swap their squares. The Hiveheart must be safe before and after, and pieces in between can stay put."
            : ` To castle, move the unmoved ${pieceName(piece)} two squares toward an unmoved ${pieceName({ ...piece, type: "R" })}. The path between them must be clear, and the ${pieceName(piece)} must start, cross and land on safe squares.`),
        Q: "Slides along ranks, files, and diagonals.",
        R: "Slides along ranks and files." + (piece.race === "arch" ? " Select a friendly Brace along a clear rank or file to assemble an Engine on its square. One Engine per army. Assembly takes the whole turn." : ""),
        B: "Slides along diagonals." + (piece.race === "arch" ? " Select a friendly Rail along a clear diagonal to assemble an Engine on its square. One Engine per army. Assembly takes the whole turn." : ""),
        N: "Jumps two squares in one direction and one across.",
        E: "Slides along ranks, files, and diagonals. Pieces block its path. To disassemble, choose which component stays, then select an empty adjacent square for the other. Disassembly takes the whole turn and frees the Engine slot.",
        S: "One square along a rank or file, or jumps exactly two squares along a rank or file.",
        T: "Slides along diagonals, or steps one square along a rank or file. Pieces block its slides.",
        M: "Slides diagonally like a bishop along a clear path, or jumps like a knight. Choose one pattern per move.",
        A: "Slides like a queen or jumps like a knight. Choose one pattern per move.",
        P: "Advances one square forward into an empty square and captures one square diagonally forward. "
            + (piece.side ? `From rank ${piece.side === "south" ? "2" : "7"}` : "From rank 2 for South or rank 7 for North")
            + ", it can advance two squares if both are empty" + (piece.race === "xen" ? " and a friendly Grub is adjacent in any direction." : ".")
            + (piece.race === "hum" ? " It can capture an adjacent enemy Pawn, Grub, or Link en passant immediately after its double advance." : "")
    })[piece.type];
    const BASE = new Path2D("M-22 24 H22 Q23 29 29 31 V35 H-29 V31 Q-23 29-22 24 Z");
    const PAWN_BASE = new Path2D("M-15 24 H15 Q16 29 22 31 V35 H-22 V31 Q-16 29-15 24 Z");

    // Each design has a single profile and, where needed, one engraved mark.
    const PIECE_SHAPES = {
        hum: {
            P: {
                profile: new Path2D("M-17 26 Q-9 18-8 5 H-12 V0 H-7 A11 11 0 1 1 7 0 H12 V5 H8 Q9 18 17 26 Z")
            },
            R: {
                profile: new Path2D("M-22 26 L-16 16 V-11 L-23-17 V-35 H-13 V-24 H-5 V-35 H5 V-24 H13 V-35 H23 V-17 L16-11 V16 L22 26 Z"),
                detail: new Path2D("M-15-12 H15")
            },
            N: {
                profile: new Path2D("M-21 26 Q-17 11-4-2 L-12 3 L-24-5 L-23-13 L-10-26 L-7-40 L1-32 Q22-32 23-10 L19 15 L24 26 Z"),
                detail: new Path2D("M-10-19 H-7")
            },
            B: {
                profile: new Path2D("M-20 26 Q-9 13-9 5 H-14 V-1 H-8 Q-26-13 0-39 Q26-13 8-1 H14 V5 H9 Q9 13 20 26 Z"),
                detail: new Path2D("M5-27 L-4-16")
            },
            Q: {
                profile: new Path2D("M-22 26 Q-13 17-12 4 L-25-27 Q-29-34-23-36 Q-18-37-16-31 L-10-21 L-3-35 Q-6-43 0-44 Q6-43 3-35 L10-21 L16-31 Q18-37 23-36 Q29-34 25-27 L12 4 Q13 17 22 26 Z"),
                detail: new Path2D("M-13-1 Q0-6 13-1")
            },
            K: {
                profile: new Path2D("M-23 26 Q-14 17-13 4 Q-27-12-19-22 Q-13-28-4-22 V-30 H-13 V-37 H-4 V-45 H4 V-37 H13 V-30 H4 V-22 Q13-28 19-22 Q27-12 13 4 Q14 17 23 26 Z"),
                detail: new Path2D("M-13 4 Q0-2 13 4")
            }
        },
        xen: {
            P: {
                profile: new Path2D("M-17 26 Q-8 17-8 8 L-16 9 L-23 2 L-22-8 Q-17-21 0-23 Q14-23 25-14 L13-9 L21-5 L10-4 L13 3 L7 8 Q8 17 17 26 Z"),
                detail: new Path2D("M-16-4 Q-11-14 0-15")
            },
            S: {
                profile: new Path2D("M-19 26 L-14 17 L-30 23 L-29 11 L-36 6 L-25-8 L-27-19 L-16-14 Q-9-23 0-22 Q9-23 16-14 L27-19 L25-8 L36 6 L29 11 L30 23 L14 17 L19 26 Z"),
                detail: new Path2D("M-7 9 Q-8-6 0-15 Q8-6 7 9")
            },
            T: {
                // A hooked, open jaw above a broad acid sac.
                profile: new Path2D("M-22 26 Q-32 19-27 7 Q-24-3-10-5 L-9-15 Q-11-29 3-34 L18-41 L28-34 L15-31 L25-24 L10-25 L6-18 L9-8 Q24-3 27 8 Q33 20 22 26 Z"),
                detail: new Path2D("M-16 15 Q0 1 16 15")
            },
            M: {
                profile: new Path2D("M-24 26 Q-38 14-22-3 C-33-6-36-20-29-34 Q-27-23-16-19 L-12-26 L-6-17 L0-27 L6-17 L12-26 L16-19 Q27-23 29-34 C36-20 33-6 22-3 Q38 14 24 26 Z"),
                detail: new Path2D("M-19 11 Q0-1 19 11 M-13 18 Q0 9 13 18")
            },
            K: {
                profile: new Path2D("M-23 26 Q-12 14-9 3 L-24-5 Q-34-15-30-40 Q-24-28-15-24 L-13-33 L-8-28 Q-6-40 0-47 Q6-40 8-28 L13-33 L15-24 Q24-28 30-40 Q34-15 24-5 L9 3 Q12 14 23 26 Z"),
                detail: new Path2D("M-10-17 L0-8 L10-17 M0-8 V1")
            }
        },
        arch: {
            P: {
                profile: new Path2D("M-16 26 L-10 16 Q-19 7-19-4 L-10 2 L-6 7 L-8-8 L0-23 L8-8 L6 7 L10 2 L19-4 Q19 7 10 16 L16 26 Z"),
                detail: new Path2D("M0-12 V2")
            },
            R: {
                profile: new Path2D("M-24 26 L-19 12 L-17 1 Q-27-6-27-17 L-24-35 L-15-29 L-11-16 Q0-10 11-16 L15-29 L24-35 L27-17 Q27-6 17 1 L19 12 L24 26 Z"),
                detail: new Path2D("M-13-2 Q0 4 13-2")
            },
            B: {
                profile: new Path2D("M-20 26 L-12 15 L-10 3 L-21-10 L-10-24 L0-38 L17-23 L21-10 L10 3 L12 15 L20 26 Z"),
                detail: new Path2D("M9-25 L-6-6")
            },
            A: {
                profile: new Path2D("M-23 26 L-17 13 Q-31 8-34-7 Q-22-3-11-13 L0-44 L11-13 Q22-3 34-7 Q31 8 17 13 L23 26 Z"),
                detail: new Path2D("M-18 2 Q-7-1 0-12 Q7-1 18 2")
            },
            E: {
                profile: new Path2D("M-23 26 L-17 13 Q-27 8-26-5 L-22-23 L-14-29 L-14-15 L-7-8 L-9-22 L0-34 L9-22 L7-8 L14-15 V-29 L22-23 L26-5 Q27 8 17 13 L23 26 Z"),
                detail: new Path2D("M0-19 L6-10 L0-2 L-6-10 Z")
            },
            K: {
                profile: new Path2D("M-23 26 L-15 14 L-13 5 Q-29-2-30-16 Q-19-8-12-7 Q0-2 12-7 Q19-8 30-16 Q29-2 13 5 L15 14 L23 26 Z M0-46 L14-31 L0-15 L-14-31 Z"),
                detail: new Path2D("M0-38 L6-31 L0-24 L-6-31 Z")
            }
        }
    };

    const XEN_INLAY = { north: "#713855", south: "#f2b1d5" };
    const FACTION_TOKENS = {
        hum: {
            profile: new Path2D("M0-34 A34 34 0 1 1 0 34 A34 34 0 1 1 0-34 Z"),
            border: new Path2D("M0-26 A26 26 0 1 1 0 26 A26 26 0 1 1 0-26 Z")
        },
        xen: {
            profile: new Path2D("M0-35 L11-27 L26-31 L24-19 L34-14 L28-4 L35 9 L26 14 L28 27 L15 25 L0 35 L-15 25 L-28 27 L-26 14 L-35 9 L-28-4 L-34-14 L-24-19 L-26-31 L-11-27 Z"),
            border: new Path2D("M-19-14 Q0-33 19-14 L22-3 L19 13 L0 25 L-19 13 L-22-3 Z")
        },
        arch: {
            profile: new Path2D("M0-35 L29-18 V18 L0 35 L-29 18 V-18 Z"),
            border: new Path2D("M0-26 L22-13 V13 L0 26 L-22 13 V-13 Z")
        }
    };
    const LETTER_TILE = new Path2D("M-24-32 H24 L32-24 V24 L24 32 H-24 L-32 24 V-24 Z");
    const EMBLEMS = {
        hum: {
            P: new Path2D("M0-13 A8 8 0 1 1 0 3 A8 8 0 1 1 0-13 Z M-9 12 H9"),
            R: new Path2D("M-14-12 V-3 L-9 2 V13 H9 V2 L14-3 V-12 H7 V-5 H-7 V-12 Z"),
            N: new Path2D("M-14 12 H12 Q15-8 4-11 L-2-16 L-5-9 L-14 0 L-8 4 L-1 1"),
            B: new Path2D("M0-15 Q-21 3 0 9 Q21 3 0-15 Z M-5 0 L4-7 M-10 15 H10"),
            Q: new Path2D("M-16-9 L-10 12 H10 L16-9 L7-3 L0-15 L-7-3 Z"),
            K: new Path2D("M0-17 V-5 M-6-12 H6 M-12-2 Q-18 5-9 12 H9 Q18 5 12-2 L0 2 Z")
        },
        xen: {
            P: new Path2D("M-15 10 Q-19-12-1-15 Q8-16 16-10 L5-6 L12 0 L2 1 L6 8"),
            S: new Path2D("M-8 11 Q-12-4 0-12 Q12-4 8 11 M-9 0 L-16-8 M9 0 L16-8 M-10 6 L-17 10 M10 6 L17 10"),
            T: new Path2D("M13-15 L5-9 L13-5 M5-9 Q-5-8-5 3 Q-16 4-15 12 H12"),
            M: new Path2D("M-9 2 Q-20-3-15-13 L-7-6 M9 2 Q20-3 15-13 L7-6 M-12 13 Q0-2 12 13"),
            K: new Path2D("M-17-13 Q-18 1-6 5 L0 14 L6 5 Q18 1 17-13 L11-7 L6-9 L0-18 L-6-9 L-11-7 Z M-6 0 L0 5 L6 0")
        },
        arch: {
            P: new Path2D("M0-14 L7-3 L0 8 L-7-3 Z M-11 11 L-5 14 H5 L11 11"),
            R: new Path2D("M-14-14 Q-15-2-9 5 H9 Q15-2 14-14 M-11 12 H11"),
            B: new Path2D("M0-16 L12-2 L0 13 L-12-2 Z M-3 3 L5-7"),
            A: new Path2D("M-17 5 Q-5 0 0-15 Q5 0 17 5 L0 12 Z"),
            E: new Path2D("M0-10 L7 0 L0 10 L-7 0 Z M-14-10 V9 L-9 13 M14-10 V9 L9 13"),
            K: new Path2D("M0-17 L7-8 L0 1 L-7-8 Z M-14 6 Q0 17 14 6")
        }
    };

    // The plus pixels mark eyes, facets, and other inlays.
    const PIXEL_PATTERNS = {
        hum: {
            P: "...###.../..#####../..##+##../...###.../...###.../..#####../.#######.",
            R: ".##..#..##./.##..#..##./.#########./..##+++##../...#####.../...#####.../...#####.../..#######../.#########.",
            N: "....##.../...###.../..#####../.###++##./.#######./..##.###./....####./...#####./..######./.#######.",
            B: "....#..../...###.../..###++../..##+##../...###.../...###.../...###.../..#####../.#######.",
            Q: ".#...#...#./.##.###.##./..#######../..##+++##../...#####.../....###..../....###..../...#####.../..#######../.#########.",
            K: ".....#...../...#####.../.....#...../..##.#.##../..#######../...##+##.../....###..../....###..../...#####.../..#######../.#########."
        },
        xen: {
            P: "...#####.../..########./.###+++##../.######..../..#######../....###..../...#####.../..#######..",
            S: "..#..#..#../.####+####./.#########./##.#####.##/.#########./..#######../...#####.../.#########.",
            T: ".......##../.....#####./....###++#./....##.##../...###...../..#######../.###+++###./.#########./..#######../.#########.",
            M: ".##.......##./.#..#...#..#./.###.###.###./..#########../...##+++##.../..#########../.####+++####./..#########../...#######.../..#########..",
            K: "......#....../..#..###..#../.###.###.###./..#########../...#+###+#.../..#########../.###.###.###./..#########../...##+++##.../....#####..../...#######.../..#########.."
        },
        arch: {
            P: "....#..../...#+#.../...#+#.../..#####../.#.###.#./..#####../...###.../..#####..",
            R: ".....#...../....#+#..../.........../.##.....##./.#########./..##+++##../.#########./..#######../.#########.",
            B: "....###../...#+##../..#+##.../..###..../........./..#...#../..#####../...###.../..#####../.#######.",
            A: "......#....../.....#+#...../.....#+#...../..#..###..#../.###########./..###+++###../....#####..../....#####..../...#######.../..#########..",
            E: "..##.....##../..##..#..##../..##.#+#.##../...###+###.../...#######.../...##...##.../...##...##.../..#########..",
            K: "......#....../.....#+#...../.....#+#...../..#..#+#..#../.##...#...##./.###.....###./..###...###../...#######.../....#####..../...#######.../..#########.."
        }
    };
    const PIXEL_ART = Object.fromEntries(Object.entries(PIXEL_PATTERNS).map(([race,pieces]) => [
        race, Object.fromEntries(Object.entries(pieces).map(([type,pattern]) => [type,compilePixelSprite(pattern)]))
    ]));
    const NEON_HUES = { hum: "#65d6ff", xen: "#f59cdb", arch: "#7cf6cc" };

    function compilePixelSprite(pattern) {
        const rows = pattern.split("/");
        const size = 7;
        const left = -rows[0].length * size / 2;
        const top = 35 - rows.length * size;
        const outline = [], body = [], detail = [];
        const block = (x,y,width) => `M${x} ${y} h${width} v${width} h${-width} Z`;
        rows.forEach((row,y) => {
            [...row].forEach((pixel,x) => {
                if (pixel === ".") return;
                const px = left+x*size, py = top+y*size;
                outline.push(block(px-1.35,py-1.35,size+2.7));
                body.push(block(px,py,size));
                if (pixel === "+") detail.push(block(px,py,size));
            });
        });
        return {
            outline: new Path2D(outline.join(" ")),
            body: new Path2D(body.join(" ")),
            detail: new Path2D(detail.join(" "))
        };
    }

    function pieceArt(ctx, style, pieceSet, piece, x, y, size, opacity = 1) {
        const colors = (style.pieces || CLASSIC_COLORS)[piece.side];
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size / 100, size / 100);
        ctx.globalAlpha = opacity;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";

        if (style.shadow) {
            ctx.fillStyle = style.shadow;
            ctx.beginPath();
            ctx.ellipse(1, 35, piece.type === "P" && pieceSet === "sculpted" ? 24 : 31, 5, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        let material = colors.fill;
        if (colors.shade) {
            material = ctx.createLinearGradient(-29, -25, 21, 26);
            material.addColorStop(0, colors.fill);
            material.addColorStop(1, colors.shade);
        }

        ctx.fillStyle = material;
        PIECE_SETS[pieceSet](ctx,colors,piece);
        ctx.restore();
    }

    function paintPiece(ctx, colors, ...paths) {
        if (colors.rim) {
            ctx.strokeStyle = colors.rim;
            ctx.lineWidth = 5.5;
            for (const path of paths) ctx.stroke(path);
        }
        ctx.strokeStyle = colors.outline;
        ctx.lineWidth = 2.6;
        for (const path of paths) {
            ctx.fill(path);
            ctx.stroke(path);
        }
    }

    function factionInlay(piece, colors, humInk = colors.detail) {
        if (piece.race === "xen") return XEN_INLAY[piece.side];
        if (piece.race === "arch") return colors.archInlay;
        return humInk;
    }

    function themedSet({ pedestal, infantryPedestal, ink, pieces }) {
        const base = new Path2D(pedestal);
        const pawnBase = new Path2D(infantryPedestal);
        const art = Object.fromEntries(Object.entries(pieces).map(([symbol,[outline,engraving]]) => [
            symbol, { profile: new Path2D(outline), detail: new Path2D(engraving) }
        ]));
        return (ctx, colors, piece) => {
            const { race, type } = piece;
            const { profile, detail } = art[`${race}${type}`] || art[type];
            paintPiece(ctx,colors,profile,piece.type === "P" ? pawnBase : base);
            ctx.strokeStyle = factionInlay(piece,colors,ink[piece.side]);
            ctx.lineWidth = 3;
            ctx.stroke(detail);
        };
    }

    const PIECE_SETS = {
        sculpted(ctx, colors, piece) {
            const { profile, detail } = PIECE_SHAPES[piece.race][piece.type];
            paintPiece(ctx,colors,profile,piece.type === "P" ? PAWN_BASE : BASE);
            if (detail) {
                ctx.strokeStyle = factionInlay(piece,colors);
                ctx.lineWidth = 3;
                ctx.stroke(detail);
            }
        },
        emblems(ctx, colors, piece) {
            const { profile, border } = FACTION_TOKENS[piece.race];
            paintPiece(ctx,colors,profile);
            ctx.strokeStyle = colors.detail;
            ctx.lineWidth = 1.75;
            ctx.stroke(border);
            ctx.strokeStyle = factionInlay(piece,colors);
            ctx.lineWidth = 4.5;
            ctx.stroke(EMBLEMS[piece.race][piece.type]);
        },
        notation(ctx, colors, piece) {
            paintPiece(ctx,colors,piece.race === "hum" ? LETTER_TILE : FACTION_TOKENS[piece.race].profile);
            ctx.fillStyle = piece.side === "north" ? colors.outline : MARKER_LIGHT;
            ctx.font = "700 44px ui-monospace, monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(pieceSymbol(piece),0,1);
        },
        neon(ctx, colors, piece) {
            const { profile, detail } = PIECE_SHAPES[piece.race][piece.type];
            const paths = [profile,piece.type === "P" ? PAWN_BASE : BASE];
            const glow = NEON_HUES[piece.race];
            ctx.strokeStyle = `${glow}56`;
            ctx.lineWidth = 10;
            for (const path of paths) ctx.stroke(path);
            ctx.fillStyle = piece.side === "north" ? "#f5f5fa" : "#181423";
            ctx.strokeStyle = piece.side === "north" ? "#1c1a2b" : glow;
            ctx.lineWidth = 3;
            for (const path of paths) {
                ctx.fill(path);
                ctx.stroke(path);
            }
            if (detail) {
                ctx.strokeStyle = piece.side === "north" ? factionInlay(piece,colors,"#265681") : glow;
                ctx.stroke(detail);
            }
        },
        pixel(ctx, colors, piece) {
            const { outline, body, detail } = PIXEL_ART[piece.race][piece.type];
            ctx.fillStyle = colors.rim || colors.outline;
            ctx.fill(outline);
            ctx.fillStyle = piece.side === "south" ? colors.shade || colors.fill : colors.fill;
            ctx.fill(body);
            ctx.fillStyle = factionInlay(piece,colors);
            ctx.fill(detail);
        },
        astral: themedSet({
            pedestal: "M-24 25 H24 L31 32 L24 36 H-24 L-31 32 Z",
            infantryPedestal: "M-17 25 H17 L23 32 L17 36 H-17 L-23 32 Z",
            ink: { north: "#275d68", south: "#a5f0ed" },
            pieces: {
                P: ["M0-26 L9-15 L0-4 L-9-15 Z M-16 27 L-8 16 L-16 4 L0 9 L16 4 L8 16 L16 27 Z", "M0-20 V-10"],
                xenP: ["M-17 27 L-9 13 L-21-3 L-13-20 L17-19 L25-10 L9-7 L15 1 L4 4 L6 13 L17 27 Z", "M-13-4 L-7-13 H8"],
                R: ["M-23 27 L-17 14 V-6 L-26-13 V-32 L-17-37 L-10-32 V-20 H10 V-32 L17-37 L26-32 V-13 L17-6 V14 L23 27 Z", "M-13-11 L0-5 L13-11"],
                B: ["M-19 27 L-10 12 L-8 1 L-21-12 L0-40 L21-12 L8 1 L10 12 L19 27 Z", "M8-23 L-6-6"],
                N: ["M-22 27 L-14 12 L-6 2 L-17 5 L-25-5 L-19-17 L-7-25 L-4-42 L4-35 L16-29 L25-14 L19 13 L25 27 Z", "M-12-11 L-4-15"],
                Q: ["M-24 27 L-14 11 L-16-3 L-27-21 L-22-33 L-10-20 L0-41 L10-20 L22-33 L27-21 L16-3 L14 11 L24 27 Z", "M-12-4 L0 2 L12-4"],
                K: ["M0-47 L11-36 L0-25 L-11-36 Z M-23 27 L-13 14 L-11 1 Q-24-5-28-22 Q-15-14 0-15 Q15-14 28-22 Q24-5 11 1 L13 14 L23 27 Z", "M-13-9 L0-4 L13-9 M0-41 V-31"],
                xenK: ["M-24 27 L-16 14 L-28 7 L-39-8 L-34-21 L-24-11 L-24-25 L-31-39 L-19-34 L-10-23 L-8-37 L0-48 L8-37 L10-23 L19-34 L31-39 L24-25 L24-11 L34-21 L39-8 L28 7 L16 14 L24 27 Z", "M-10-13 L-4-7 M10-13 L4-7 M-8 5 L0 12 L8 5"],
                S: ["M-20 27 L-15 15 L-32 17 L-27 4 L-37-2 L-22-7 L-25-18 L-11-13 L0-23 L11-13 L25-18 L22-7 L37-2 L27 4 L32 17 L15 15 L20 27 Z", "M-8 4 L0-10 L8 4"],
                T: ["M-23 27 L-28 14 L-18 4 L-9 0 L-7-15 L-1-26 L12-32 L16-41 L28-34 L20-29 L26-24 L12-25 L7-15 L6-3 L23 3 L29 14 L23 27 Z", "M-17 13 L0 6 L17 13"],
                M: ["M-26 27 L-35 15 L-28 2 L-18-2 L-31-16 L-32-34 L-21-27 L-11-15 L0-24 L11-15 L21-27 L32-34 L31-16 L18-2 L28 2 L35 15 L26 27 Z", "M-16 10 L0 1 L16 10"],
                A: ["M-22 27 L-15 14 Q-31 10-39-10 L-18-5 L-8-12 L0-38 L8-12 L18-5 L39-10 Q31 10 15 14 L22 27 Z", "M-23 1 L0-7 L23 1"],
                E: ["M-24 27 L-17 13 L-24 5 L-28-13 L-20-30 L-12-31 L-12-17 L-6-8 L0-17 L6-8 L12-17 V-31 L20-30 L28-13 L24 5 L17 13 L24 27 Z", "M0-9 L7 1 L0 9 L-7 1 Z"],
                archP: ["M-17 27 L-12 16 L-19 11 L-21 2 L-13 5 L-8 0 L-7-8 L0-25 L7-8 L8 0 L13 5 L21 2 L19 11 L12 16 L17 27 Z", "M0-13 V5"],
                archR: ["M-23 27 L-19 16 L-35 10 L-34-4 L-28-10 L-24-4 L-14 0 L-7-9 H7 L14 0 L24-4 L28-10 L34-4 L35 10 L19 16 L23 27 Z M0-33 L9-24 L0-16 L-9-24 Z", "M-27 6 L-13 10 L0 6 L13 10 L27 6"],
                archB: ["M-18 27 L-10 15 L-20 2 L-9 6 L0 10 L9 6 L20 2 L10 15 L18 27 Z M-16-25 L1-41 L17-20 L5-5 Z", "M-8-23 L3-32 L8-23"],
                archK: ["M-24 27 L-18 13 L-29-2 L-25-22 L-17-38 L-12-34 L-17-13 L-13-2 L0 7 L13-2 L17-13 L12-34 L17-38 L25-22 L29-2 L18 13 L24 27 Z M0-47 L9-29 L0-10 L-9-29 Z", "M0-36 V-19 M-12 10 L0 16 L12 10"]
            }
        }),
        brood: themedSet({
            pedestal: "M-22 25 Q-27 27-31 34 Q-14 38 0 36 Q14 38 31 34 Q27 27 22 25 Z",
            infantryPedestal: "M-16 25 Q-20 28-23 34 Q0 38 23 34 Q20 28 16 25 Z",
            ink: { north: "#762a5a", south: "#ffc1e6" },
            pieces: {
                P: ["M-15 27 Q-9 18-7 6 Q-19 0-16-11 Q-13-23 0-23 Q13-23 16-11 Q19 0 7 6 Q9 18 15 27 Z", "M-8-6 Q0-15 8-6"],
                xenP: ["M-15 27 Q-8 16-8 8 Q-20 12-23-2 Q-24-16-9-22 Q10-29 26-17 L12-12 L23-7 L9-6 L14 1 L5 7 Q7 19 15 27 Z", "M-15-7 Q-11-17 3-17"],
                R: ["M-24 27 L-20 10 L-18-8 L-28-21 L-27-35 L-16-23 L-10-25 L-5-35 L0-23 L5-35 L10-25 L16-23 L27-35 L28-21 L18-8 L20 10 L24 27 Z", "M-14-12 Q0-5 14-12 M-11 4 Q0 8 11 4"],
                B: ["M-19 27 Q-9 16-9 6 L-16 1 L-11-4 Q-25-18-7-32 L0-42 L3-29 Q17-24 18-15 Q20-7 9-3 L15 2 L8 6 Q9 17 19 27 Z", "M5-28 Q3-18-6-12"],
                N: ["M-22 27 Q-17 11-5 1 L-12 3 L-27-3 L-23-13 L-34-20 L-20-21 L-12-29 L-13-42 L-3-34 Q16-36 23-18 L19-9 L26-3 L21 11 L26 27 Z", "M-17-10 L-10-14"],
                Q: ["M-23 27 Q-14 16-13 5 Q-22 0-22-9 Q-36-19-24-36 L-19-24 L-10-17 L-5-29 L0-22 L5-29 L10-17 L19-24 L24-36 Q36-19 22-9 Q22 0 13 5 Q14 16 23 27 Z", "M-12-7 Q0-1 12-7"],
                K: ["M-23 27 Q-12 16-10 7 L-20 2 L-28-10 Q-36-24-31-43 Q-26-28-15-24 L-12-34 L-7-28 L0-48 L7-28 L12-34 L15-24 Q26-28 31-43 Q36-24 28-10 L20 2 L10 7 Q12 16 23 27 Z", "M-9-19 L0-9 L9-19 M0-9 V2"],
                xenK: ["M-24 27 Q-13 19-14 12 Q-30 12-39-5 L-31-17 Q-28-5-20-3 Q-25-24-16-38 L-13-26 Q-9-39 0-48 Q9-39 13-26 L16-38 Q25-24 20-3 Q28-5 31-17 L39-5 Q30 12 14 12 Q13 19 24 27 Z", "M-12-11 L-4-5 M12-11 L4-5 M-8 5 Q0 15 8 5"],
                S: ["M-21 27 L-17 15 L-31 22 L-29 13 L-38 10 L-31 1 L-35-9 L-23-9 L-27-21 L-13-15 Q0-26 13-15 L27-21 L23-9 L35-9 L31 1 L38 10 L29 13 L31 22 L17 15 L21 27 Z", "M-8 7 Q-6-10 0-14 Q6-10 8 7"],
                T: ["M-23 27 Q-34 17-27 6 Q-23-3-11-5 Q-12-23 2-32 L17-33 L24-41 L29-34 L17-24 L24-20 L12-17 L7-9 Q26-4 29 9 Q34 19 22 27 Z", "M-18 15 Q0 0 18 15 M0-24 L7-27"],
                M: ["M-25 27 Q-40 17-31 6 L-22-1 Q-33-8-38-21 Q-39-30-33-39 Q-30-27-19-21 L-12-14 L-7-24 L0-17 L7-24 L12-14 L19-21 Q30-27 33-39 Q39-30 38-21 Q33-8 22-1 L31 6 Q40 17 25 27 Z", "M-20 7 Q0-8 20 7 M-16 17 Q0 5 16 17"],
                A: ["M-23 27 Q-19 18-17 13 Q-37 8-40-12 L-27-6 L-31-19 L-19-13 L-11-20 L-11-31 L0-42 L11-31 L11-20 L19-13 L31-19 L27-6 L40-12 Q37 8 17 13 Q19 18 23 27 Z", "M-24 0 Q-10-2 0-18 Q10-2 24 0"],
                E: ["M-24 27 L-18 14 Q-26 7-29-4 L-34-18 L-24-34 L-18-24 L-20-12 L-10-5 L-7-18 L0-26 L7-18 L10-5 L20-12 L18-24 L24-34 L34-18 L29-4 Q26 7 18 14 L24 27 Z", "M0-13 L6 0 L0 7 L-6 0 Z"],
                archP: ["M-17 27 Q-8 20-7 11 Q-23 6-22-8 L-15-4 L-8-6 Q-9-18 0-23 Q9-18 8-6 L15-4 L22-8 Q23 6 7 11 Q8 20 17 27 Z", "M0-15 Q-6-5 0 3"],
                archR: ["M-24 27 Q-17 20-16 14 L-30 8 Q-39-1-33-17 L-27-26 Q-27-13-18-11 Q-16-24 0-31 Q16-24 18-11 Q27-13 27-26 L33-17 Q39-1 30 8 L16 14 Q17 20 24 27 Z", "M-19 3 Q0-12 19 3 M-12 11 Q0 5 12 11"],
                archB: ["M-17 27 Q-11 17-11 11 L-24 2 L-22-10 Q-14-2-9-2 L0 4 L9-2 Q14-2 22-10 L24 2 L11 11 Q11 17 17 27 Z M-10-22 Q-5-35 0-42 Q5-35 10-22 L0-8 Z", "M3-28 L-2-17"],
                archK: ["M-24 27 Q-14 18-15 12 Q-32 7-32-12 Q-29-29-15-34 Q-26-21-23-8 Q-20 2 0 1 Q20 2 23-8 Q26-21 15-34 Q29-29 32-12 Q32 7 15 12 Q14 18 24 27 Z M0-47 Q10-42 11-27 Q10-15 0-10 Q-10-15-11-27 Q-10-42 0-47 Z", "M-12 10 Q0 15 12 10 M0-36 Q8-28 0-20 Q-8-28 0-36 Z"]
            }
        }),
        bastion: themedSet({
            pedestal: "M-22 24 H22 V28 H30 V35 H-30 V28 H-22 Z",
            infantryPedestal: "M-15 24 H15 V28 H22 V35 H-22 V28 H-15 Z",
            ink: { north: "#783f30", south: "#ffc6a5" },
            pieces: {
                P: ["M-17 27 L-13 13 L-9 8 L-16 3 V-10 L-10-21 H10 L16-10 V3 L9 8 L13 13 L17 27 Z", "M-10-5 H10"],
                xenP: ["M-18 27 L-12 13 L-20 8 L-25-2 L-18-18 L-8-22 H17 L24-13 L18-5 H10 L12 3 L5 10 L9 16 L18 27 Z", "M-16-3 L-8-12 H12"],
                R: ["M-24 27 L-18 16 V-9 L-27-15 V-35 H-17 V-25 H-7 V-35 H7 V-25 H17 V-35 H27 V-15 L18-9 V16 L24 27 Z", "M-17-11 H17 M-1 0 H1 V9 H-1 Z"],
                B: ["M-21 27 L-13 16 L-12 6 L-19 1 V-8 L-13-12 L-14-21 L0-39 L15-21 L17-9 L11 1 L10 12 L21 27 Z", "M7-25 L-5-11 M-10 4 H10"],
                N: ["M-23 27 L-19 14 L-9 3 L-20 3 L-28-5 L-25-15 L-12-26 L-11-39 L-1-31 H9 L22-22 L26-8 L21 14 L27 27 Z", "M-16-13 H-7 M17-15 L13 3"],
                Q: ["M-22 27 L-16 15 L-12 5 L-20-6 L-28-31 L-17-33 L-11-24 L0-41 L11-24 L17-33 L28-31 L20-6 L12 5 L16 15 L22 27 Z", "M-15-9 H15 M0-21 V-15"],
                K: ["M-24 27 L-19 16 V1 L-27-6 L-22-24 H-5 V-30 H-14 V-38 H-5 V-46 H5 V-38 H14 V-30 H5 V-24 H22 L27-6 L19 1 V16 L24 27 Z", "M-16-15 L0-8 L16-15 M-11 11 H11"],
                xenK: ["M-25 27 L-18 17 L-32 13 L-39 1 L-34-13 L-28-18 L-25-8 L-17-4 L-20-22 L-16-35 L-9-32 L0-47 L9-32 L16-35 L20-22 L17-4 L25-8 L28-18 L34-13 L39 1 L32 13 L18 17 L25 27 Z", "M-10-15 L-3-10 M10-15 L3-10 M-9 3 L0 10 L9 3"],
                S: ["M-23 27 L-18 18 L-34 22 L-37 12 L-29 7 L-35-3 L-27-15 L-14-17 L-10-23 H10 L14-17 L27-15 L35-3 L29 7 L37 12 L34 22 L18 18 L23 27 Z", "M-22 3 H22 M-13-10 H13"],
                T: ["M-24 27 L-29 16 L-24 4 L-15-4 L-14-13 L-3-25 L3-26 L19-39 L32-31 L24-20 H18 L9-9 L13-3 L25 4 L30 16 L24 27 Z", "M8-25 L14-18 M-13 13 H13"],
                M: ["M-25 27 L-35 17 L-31 4 L-24 2 L-36-16 L-34-37 L-25-34 L-22-24 L-13-17 L0-27 L13-17 L22-24 L25-34 L34-37 L36-16 L24 2 L31 4 L35 17 L25 27 Z", "M-20 9 L0 0 L20 9 M-13 17 H13"],
                A: ["M-23 27 L-17 16 L-32 11 L-35-10 L-22-6 L-12-13 L0-42 L12-13 L22-6 L35-10 L32 11 L17 16 L23 27 Z", "M-21 4 L0-6 L21 4 M0-22 V-12"],
                E: ["M-24 27 L-19 15 L-29 9 L-31-17 L-20-28 H-12 V-13 L-8-7 L-5-18 H5 L8-7 L12-13 V-28 H20 L31-17 L29 9 L19 15 L24 27 Z", "M-8 2 H8 V11 H-8 Z M-23-7 V2 M23-7 V2"],
                archP: ["M-16 27 L-9 18 L-20 11 V0 L-13 4 L-8-1 V-12 L0-21 L8-12 V-1 L13 4 L20 0 V11 L9 18 L16 27 Z", "M0-10 V5"],
                archR: ["M-25 27 L-17 18 L-36 14 V2 L-31-6 H-23 L-20-19 H-11 V-12 H11 V-19 H20 L23-6 H31 L36 2 V14 L17 18 L25 27 Z", "M-27 8 H27 M-9-3 H9"],
                archB: ["M-19 27 L-13 16 L-23 5 L-22-18 L-18-30 L-11-25 L-12-15 L-8-7 L0-15 L8-7 L12-15 L11-25 L18-30 L22-18 L23 5 L13 16 L19 27 Z M0-43 L8-34 L0-25 L-8-34 Z", "M-10 2 L0 9 L10 2"],
                archK: ["M-25 27 L-17 16 L-31 10 L-32-8 L-24-18 L-16-11 L-14-1 L0 7 L14-1 L16-11 L24-18 L32-8 L31 10 L17 16 L25 27 Z M-11-37 L0-48 L11-37 V-22 L0-12 L-11-22 Z", "M0-37 V-22 M-10 15 H10"]
            }
        }),
        derelict: themedSet({
            pedestal: "M-22 24 H22 Q23 29 29 30 Q34 34 27 36 H-27 Q-34 34-29 30 Q-23 29-22 24 Z",
            infantryPedestal: "M-15 24 H15 Q16 28 21 30 Q26 34 19 36 H-19 Q-26 34-21 30 Q-16 28-15 24 Z",
            ink: { north: "#426454", south: "#b4e9cd" },
            pieces: {
                P: ["M-16 27 Q-8 19-8 12 Q-15 6-15-2 V-11 Q-15-22 0-23 Q15-22 15-11 V-2 Q15 6 8 12 Q8 19 16 27 Z", "M0-15 V4"],
                xenP: ["M-16 27 Q-6 17-8 10 Q-20 9-23-1 Q-25-13-8-20 Q5-26 26-17 Q20-8 8-3 Q2 7 7 16 L16 27 Z", "M-14-4 Q-6-15 13-14"],
                R: ["M-24 27 Q-16 18-16 8 V-8 Q-26-13-26-26 Q-26-35-18-37 Q-10-39-8-28 L-7-21 H7 L8-28 Q10-39 18-37 Q26-35 26-26 Q26-13 16-8 V8 Q16 18 24 27 Z", "M-13-10 Q0-15 13-10 M-8-2 V13 M8-2 V13"],
                B: ["M-21 27 Q-9 15-10 5 Q-20-4-17-17 Q-15-27 0-40 Q15-27 17-17 Q20-4 10 5 Q9 15 21 27 Z", "M4-27 Q4-18-7-10 M-8 6 Q0 2 8 6"],
                N: ["M-23 27 Q-20 15-5 6 L-13 4 Q-25 6-28-5 Q-28-13-16-19 Q-8-23-9-39 Q1-37 5-29 Q23-26 25-9 Q26 7 20 16 L26 27 Z", "M-18-7 Q-12-12-6-12 M12-15 Q16-7 13 3"],
                Q: ["M-23 27 Q-13 17-13 6 Q-27-2-26-18 L-23-31 Q-14-31-11-21 Q-8-16-6-24 Q-4-39 0-41 Q4-39 6-24 Q8-16 11-21 Q14-31 23-31 L26-18 Q27-2 13 6 Q13 17 23 27 Z", "M-15-5 Q0 3 15-5 M-12 1 Q0 10 12 1"],
                K: ["M-24 27 Q-14 18-14 13 Q-30 5-27-9 Q-26-17-19-20 Q-18-41 0-47 Q18-41 19-20 Q26-17 27-9 Q30 5 14 13 Q14 18 24 27 Z", "M0-34 V-19 M-9-13 H9 M-15-4 Q0 6 15-4"],
                xenK: ["M-24 27 Q-16 20-14 13 Q-29 14-36 3 Q-42-9-33-20 Q-32-5-22-4 Q-24-21-18-29 Q-13-35-9-29 Q-8-40 0-47 Q8-40 9-29 Q13-35 18-29 Q24-21 22-4 Q32-5 33-20 Q42-9 36 3 Q29 14 14 13 Q16 20 24 27 Z", "M-12-12 Q-7-8-3-8 M12-12 Q7-8 3-8 M-8 3 Q0 15 8 3"],
                S: ["M-21 27 Q-14 21-17 14 Q-25 20-36 17 L-29 8 L-37 0 Q-34-9-22-10 Q-16-20 0-22 Q16-20 22-10 Q34-9 37 0 L29 8 L36 17 Q25 20 17 14 Q14 21 21 27 Z", "M-18-2 Q0-16 18-2 M-12 5 Q0-3 12 5"],
                T: ["M-23 27 Q-31 20-27 9 Q-23-1-12-5 Q-11-21-3-26 Q3-32 14-34 Q25-42 33-35 L28-26 L13-23 Q7-20 7-12 Q8-5 20-2 Q31 4 29 17 Q27 24 23 27 Z", "M-15 12 Q0 2 15 12 M8-26 L19-30"],
                M: ["M-25 27 Q-38 22-35 10 Q-33-2-23-5 Q-33-11-34-22 Q-35-32-27-37 Q-23-25-13-22 Q-7-28 0-28 Q7-28 13-22 Q23-25 27-37 Q35-32 34-22 Q33-11 23-5 Q33-2 35 10 Q38 22 25 27 Z", "M-18 6 Q0-8 18 6 M-19 15 Q0 5 19 15"],
                A: ["M-23 27 Q-15 18-16 12 Q-36 10-40-5 Q-40-13-30-16 L-11-13 Q-11-33 0-42 Q11-33 11-13 L30-16 Q40-13 40-5 Q36 10 16 12 Q15 18 23 27 Z", "M-24-3 Q0 7 24-3 M0-32 V-17"],
                E: ["M-24 27 Q-17 19-18 14 Q-33 9-32-6 Q-32-24-23-31 Q-12-32-13-20 Q-14-12-9-9 Q-6-17 0-19 Q6-17 9-9 Q14-12 13-20 Q12-32 23-31 Q32-24 32-6 Q33 9 18 14 Q17 19 24 27 Z", "M0-11 Q9-4 0 6 Q-9-4 0-11 Z"],
                archP: ["M-17 27 Q-10 19-9 11 Q-21 7-21-7 Q-13-1-8 0 Q-10-14 0-21 Q10-14 8 0 Q13-1 21-7 Q21 7 9 11 Q10 19 17 27 Z", "M0-11 V1"],
                archR: ["M-24 27 Q-18 21-17 16 Q-35 15-35 3 Q-35-8-25-14 Q-18-20-13-14 L-9-9 Q-8-23 0-25 Q8-23 9-9 L13-14 Q18-20 25-14 Q35-8 35 3 Q35 15 17 16 Q18 21 24 27 Z", "M-26 5 Q0-5 26 5"],
                archB: ["M-19 27 Q-10 17-10 13 Q-22 7-24-1 Q-12 4 0 4 Q12 4 24-1 Q22 7 10 13 Q10 17 19 27 Z M-15-25 Q-9-34 7-38 Q14-40 17-33 Q20-29 15-24 L0-10 Q-7-5-12-12 Q-18-17-15-25 Z", "M-7-21 Q2-24 10-31"],
                archK: ["M-24 27 Q-16 19-16 14 Q-30 10-34-4 Q-37-18-25-29 Q-21-32-16-30 Q-26-20-23-10 Q-21 0-12 2 L0 8 L12 2 Q21 0 23-10 Q26-20 16-30 Q21-32 25-29 Q37-18 34-4 Q30 10 16 14 Q16 19 24 27 Z M-10-35 Q-9-47 0-47 Q9-47 10-35 V-24 Q10-13 0-11 Q-10-13-10-24 Z", "M0-37 V-21 M-11 11 Q0 17 11 11"]
            }
        }),
        runehold: themedSet({
            pedestal: "M-24 24 L23 25 L29 29 L27 32 L32 35 L12 37 L-27 36 L-31 32 Z",
            infantryPedestal: "M-16 24 L16 25 L22 29 L20 32 L24 35 L-20 36 L-24 32 Z",
            ink: { north: "#78511d", south: "#ffe2a5" },
            pieces: {
                P: ["M-16 27 L-9 13 L-9 6 L-16-2 L-13-16 L-6-22 L6-23 L14-17 L17-6 L10 5 L8 13 L15 27 Z", "M-8-13 L-2-16 L4-12"],
                xenP: ["M-17 27 L-10 14 L-21 8 L-24 0 L-19-12 L-9-21 L15-23 L26-15 L18-9 L12-10 L16-3 L8 2 L6 13 L17 27 Z", "M-14-4 L-7-13 L7-14"],
                R: ["M-25 27 L-17 13 L-18 1 L-16-11 L-24-15 L-27-33 L-17-35 L-12-25 L-5-26 L-4-35 L5-36 L8-27 L15-26 L18-34 L27-33 L25-15 L17-9 L18 14 L25 27 Z", "M-15-9 L-5-12 L12-9 M4 2 L0 7 L3 12"],
                B: ["M-18 27 L-12 17 L-8 5 L-18-4 L-15-17 L-6-26 L-3-39 L7-34 L15-22 L12-17 L20-8 L15 1 L10 6 L11 16 L19 27 Z", "M6-24 L-4-14 L0-11 L-6-6"],
                N: ["M-22 27 L-18 16 L-8 4 L-15 5 L-24-2 L-29-4 L-26-14 L-18-18 L-13-30 L-14-41 L-4-35 L1-30 L10-32 L21-20 L25-8 L20 12 L26 27 Z", "M-18-10 L-11-14 M13-12 L10-4"],
                Q: ["M-22 27 L-15 15 L-11 5 L-19-4 L-26-21 L-24-34 L-16-30 L-10-19 L-5-29 L0-41 L8-29 L11-19 L19-31 L26-34 L28-22 L19-4 L12 5 L15 15 L23 27 Z", "M-14-6 L0-10 L14-6 M-6 7 H5"],
                K: ["M-24 27 L-17 16 L-19 5 L-27-2 L-24-17 L-17-24 L-5-25 V-30 L-14-31 L-13-38 H-5 L-4-46 L5-45 L6-38 L15-37 L14-31 L5-30 V-25 L18-23 L24-16 L27-2 L18 6 L19 16 L24 27 Z", "M-15-9 L0-14 L15-9 M0-14 V1"],
                xenK: ["M-24 27 L-16 16 L-27 13 L-37 2 L-38-9 L-32-19 L-27-12 L-24-3 L-17 0 L-21-19 L-19-31 L-12-38 L-9-27 L-6-40 L1-48 L9-37 L12-27 L16-36 L21-30 L21-18 L17 0 L25-4 L28-13 L34-18 L39-7 L36 4 L28 13 L16 16 L24 27 Z", "M-12-12 L-4-7 M12-13 L5-7 M-8 4 L0 12 L9 4"],
                S: ["M-22 27 L-17 17 L-28 21 L-35 13 L-29 6 L-37-3 L-25-8 L-24-19 L-13-13 L-5-22 L10-20 L14-13 L25-18 L29-8 L37-3 L30 6 L34 17 L17 16 L22 27 Z", "M-10 8 L-5-2 L2-7 L10 2"],
                T: ["M-26 27 L-30 15 L-23 3 L-9 0 L-11-10 L-22-13 L-28-21 L-26-32 L-17-30 L-11-40 L-6-30 L4-24 L8-13 L6-4 L20 0 L29 11 L28 20 L21 27 Z", "M-20-21 L-13-23 M-18 15 L-7 8 L7 7 L18 13"],
                M: ["M-25 27 L-34 20 L-38 9 L-29 0 L-21-2 L-30-14 L-38-23 L-36-37 L-26-30 L-21-21 L-12-17 L-5-24 L2-18 L10-25 L15-16 L24-24 L30-36 L38-31 L34-17 L25-8 L22-2 L31 3 L37 14 L29 27 Z", "M-20 10 L0 0 L20 9 M-14 18 L0 13 L13 17"],
                A: ["M-24 27 L-17 15 L-32 12 L-36-1 L-33-20 L-24-26 L-17-21 L-18-9 L-12-7 L-9-24 L-10-35 L0-43 L11-38 L11-25 L13-9 L18-12 L18-24 L27-29 L35-24 L39-6 L33 10 L18 15 L24 27 Z", "M-24 2 L-9 1 L0-16 L9 1 L24 2"],
                E: ["M-25 27 L-23 15 L-26 9 L-33 5 L-31-15 L-20-27 L-9-33 L10-31 L22-23 L33-13 L31 5 L23 12 L24 27 H7 L7 14 L13 6 L11-8 L3-13 L-7-12 L-12-7 L-12 6 L-7 13 L-8 27 Z", "M-18-10 L-9-19 L8-20 L19-9"],
                archP: ["M-17 27 L-10 17 L-20 10 L-18 0 L-12 4 L-8-6 L-8-14 L-1-24 L7-19 L9-7 L13 2 L20-1 L21 10 L11 16 L17 27 Z", "M0-13 L-3-7 L1-1"],
                archR: ["M-24 27 L-17 18 L-33 15 L-37 7 L-31-8 L-21-13 L-13-9 L-8-21 L0-26 L10-20 L14-10 L22-13 L31-9 L36 6 L32 15 L17 18 L24 27 Z", "M-25 6 L-13 1 L0 6 L13 1 L25 6"],
                archB: ["M-19 27 L-11 17 L-21 9 L-23 0 L-11 5 L0 9 L10 5 L22 0 L21 9 L11 17 L19 27 Z M-15-26 L-7-31 L-1-39 L10-35 L17-25 L10-18 L8-12 L1-6 L-9-13 Z", "M-7-24 L2-28 L6-23"],
                archK: ["M-24 27 L-18 15 L-29 7 L-32-3 L-28-16 L-22-24 L-16-19 L-19-9 L-14-2 L0 4 L15-2 L18-9 L16-20 L23-24 L29-15 L33-1 L28 8 L18 15 L24 27 Z M-12-36 L-5-46 L6-47 L13-36 L10-23 L1-12 L-9-21 Z", "M0-37 L5-31 L0-24 L-5-31 Z M-10 12 L0 17 L11 11"]
            }
        })
    };

    function bindAppearance(picker, key, choices, fallback, apply) {
        function select(value) {
            picker.value = Object.hasOwn(choices,value) ? value : fallback;
            apply(picker.value);
        }
        let saved;
        try { saved = window.localStorage.getItem(key); } catch {
            // Appearance choices still work when browser storage is unavailable.
        }
        select(saved);
        picker.addEventListener("change",() => {
            select(picker.value);
            try { window.localStorage.setItem(key,picker.value); } catch {
                // Keep the current choice even when it cannot be saved.
            }
        });
        picker.disabled = false;
    }

    const SIZE = 800, PAD = 32, CELL = (SIZE - PAD * 2) / 8;
    const PREVIEW_PAD = 8, PREVIEW_WIDTH = 4 * CELL + 2 * PREVIEW_PAD, PREVIEW_HEIGHT = 2 * CELL + 2 * PREVIEW_PAD;
    const PREVIEW_PIECES = [
        { race: "hum", type: "K", side: "north" }, { race: "xen", type: "K", side: "north" }, { race: "arch", type: "K", side: "north" },
        { race: "hum", type: "N", side: "south" }, { race: "xen", type: "T", side: "south" }, { race: "arch", type: "A", side: "south" }
    ];

    function drawTile(ctx, style, x, y, file, row) {
        ctx.fillStyle = (file + row) % 2 ? style.squareDark : style.squareLight;
        ctx.fillRect(x,y,CELL,CELL);
        if (style.tileMarks) {
            ctx.save(); ctx.translate(x,y);
            ctx.strokeStyle = style.engraving; ctx.lineWidth = 1.2;
            ctx.stroke(style.tileMarks[(file + Math.floor(row / 2)) % style.tileMarks.length]);
            ctx.restore();
        }
        if (style.grid) {
            ctx.strokeStyle = style.grid; ctx.lineWidth = 1;
            ctx.strokeRect(x+0.5,y+0.5,CELL-1,CELL-1);
        }
    }

    function drawBoardPreview(ctx, name) {
        const style = BOARD_STYLES[name];
        ctx.fillStyle = style.frame;
        ctx.fillRect(0,0,PREVIEW_WIDTH,PREVIEW_HEIGHT);
        if (style.trim) {
            ctx.strokeStyle = style.trim; ctx.lineWidth = 1.5;
            ctx.strokeRect(4,4,PREVIEW_WIDTH-8,PREVIEW_HEIGHT-8);
        }
        for (let row = 0; row < 2; row++) {
            for (let file = 0; file < 4; file++) {
                drawTile(ctx,style,PREVIEW_PAD+file*CELL,PREVIEW_PAD+row*CELL,file,row);
            }
        }
    }

    function drawPiecePreview(ctx, name, style) {
        const width = PREVIEW_WIDTH / 3, height = PREVIEW_HEIGHT / 2;
        PREVIEW_PIECES.forEach((piece,i) => {
            const col = i % 3, row = Math.floor(i / 3);
            ctx.save();
            ctx.scale(width/CELL,height/CELL);
            drawTile(ctx,style,col*CELL,row*CELL,col,row);
            ctx.restore();
            pieceArt(ctx,style,name,piece,(col+0.5)*width,(row+0.53)*height,90);
        });
    }

    function renderPreviewChoices(picker, container, render) {
        const choices = Array.from(picker.options, option => {
            const button = document.createElement("button");
            const thumbnail = document.createElement("canvas");
            const label = document.createElement("span");
            button.type = "button";
            button.className = "xha-preview-choice";
            thumbnail.width = PREVIEW_WIDTH;
            thumbnail.height = PREVIEW_HEIGHT;
            thumbnail.setAttribute("aria-hidden","true");
            const ctx = thumbnail.getContext("2d");
            label.textContent = option.text;
            button.append(thumbnail,label);
            button.addEventListener("click",() => {
                picker.value = option.value;
                picker.dispatchEvent(new Event("change", { bubbles: true }));
            });
            return { button, ctx, value: option.value };
        });
        function redraw() {
            for (const { ctx, value } of choices) {
                if (ctx) render(ctx,value);
            }
        }
        function updateSelected() {
            for (const { button, value } of choices) button.setAttribute("aria-pressed",String(picker.value === value));
        }
        container.replaceChildren(...choices.map(({ button }) => button));
        picker.addEventListener("change",updateSelected);
        updateSelected();
        redraw();
        return redraw;
    }

    function initAppearancePreview(preview, stylePicker, piecePicker) {
        let rendered = false;
        preview.addEventListener("toggle",() => {
            if (!preview.open || rendered) return;
            renderPreviewChoices(stylePicker,preview.querySelector("[data-board-previews]"),drawBoardPreview);
            const redrawPieces = renderPreviewChoices(piecePicker,preview.querySelector("[data-piece-previews]"),
                (ctx,name) => drawPiecePreview(ctx,name,BOARD_STYLES[stylePicker.value]));
            stylePicker.addEventListener("change",redrawPieces);
            rendered = true;
        });
    }

    function renderPieceGuide(container, race, style, pieceSet) {
        container.replaceChildren(...GUIDE_PIECES[race].map(type => {
            const piece = { race, type };
            const row = document.createElement("div");
            const name = document.createElement("dt");
            const description = document.createElement("dd");
            const icon = document.createElement("canvas");
            icon.width = 96;
            icon.height = 96;
            icon.setAttribute("aria-hidden","true");
            const ctx = icon.getContext("2d");
            if (ctx) {
                drawTile(ctx,style,2,2,0,0);
                pieceArt(ctx,style,pieceSet,{ ...piece, side: "south" },48,50,80);
            }
            name.append(icon,document.createTextNode(pieceName(piece)));
            description.textContent = rules(piece);
            row.append(name,description);
            return row;
        }));
    }

    function displayPosition(index, flipped) {
        const file = index % 8, rank = Math.floor(index / 8);
        return { x: flipped ? 7 - file : file, y: flipped ? rank : 7 - rank };
    }

    function drawPosition({ canvas, ctx, state, check, flipped, style = BOARD_STYLES.classic, pieceSet = "sculpted", selected = null, drag = null }) {
        const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
        const resolution = Math.max(1, Math.round(canvas.getBoundingClientRect().width * ratio));
        if (canvas.width !== resolution) { canvas.width = resolution; canvas.height = resolution; }
        ctx.setTransform(resolution / SIZE,0,0,resolution / SIZE,0,0);
        ctx.fillStyle = style.frame; ctx.fillRect(0,0,SIZE,SIZE);
        if (style.trim) {
            ctx.strokeStyle = style.trim; ctx.lineWidth = 1.5;
            ctx.strokeRect(PAD-4,PAD-4,SIZE-2*PAD+8,SIZE-2*PAD+8);
        }
        const last = state.lastMove;
        const highlighted = last ? [last.from,last.to,...(last.rookMove ? [last.rookMove.from,last.rookMove.to] : []),...(last.captured && last.captureSquare !== last.to ? [last.captureSquare] : [])] : [];
        for (let i = 0; i < 64; i++) {
            const p = displayPosition(i, flipped), x = PAD + p.x * CELL, y = PAD + p.y * CELL;
            drawTile(ctx,style,x,y,p.x,p.y);
            if (highlighted.includes(i)) {
                ctx.fillStyle = style.lastMove; ctx.fillRect(x,y,CELL,CELL);
            }
            if (selected === i) { ctx.fillStyle = style.selection; ctx.fillRect(x,y,CELL,CELL); }
            const piece = state.board[i];
            if (piece && piece.type === "K" && piece.side === state.turn && check) {
                ctx.fillStyle = "#e87b6a50"; ctx.fillRect(x,y,CELL,CELL);
                ctx.strokeStyle = MARKER_INK; ctx.lineWidth = 6;
                ctx.strokeRect(x+4,y+4,CELL-8,CELL-8);
                ctx.strokeStyle = "#ffc0b3"; ctx.lineWidth = 3;
                ctx.strokeRect(x+4,y+4,CELL-8,CELL-8);
            }
        }
        ctx.fillStyle = style.coordinates; ctx.font = style.coordinateFont || "20px system-ui";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (let i = 0; i < 8; i++) {
            const letter = "abcdefgh"[flipped ? 7-i : i], number = String(flipped ? i+1 : 8-i);
            ctx.fillText(letter,PAD + (i+0.5)*CELL,17);
            ctx.fillText(letter,PAD + (i+0.5)*CELL,SIZE-15);
            ctx.fillText(number,16,PAD + (i+0.5)*CELL);
            ctx.fillText(number,SIZE-16,PAD + (i+0.5)*CELL);
        }
        for (let i = 0; i < 64; i++) {
            if (!state.board[i] || (drag && selected === i)) continue;
            const p = displayPosition(i, flipped);
            pieceArt(ctx,style,pieceSet,state.board[i],PAD + (p.x+0.5)*CELL,PAD + (p.y+0.51)*CELL,CELL*0.85);
        }
    }

    window.XhaBoardView = {
        drawPosition, pieceName, squareInset: `${100 * PAD / SIZE}%`,
        pieceGuide: { pieces: GUIDE_PIECES, promotion: PROMOTION_GUIDE, rules }
    };

    function init(root) {
        if (root.dataset.xhaReady) return;
        const canvas = root.querySelector("canvas.xha-canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) { root.querySelector("[data-board-error]").hidden = false; return; }
        const setup = root.querySelector("[data-setup]");
        const match = root.querySelector("[data-match]");
        const resume = root.querySelector("[data-resume]");
        const settings = root.querySelector("[data-settings]");
        const help = root.querySelector("[data-help]");
        const helpRace = root.querySelector("[data-help-race]");
        const statusEl = root.querySelector("[data-status]");
        const notice = root.querySelector("[data-match-notice]");
        const selectionEl = root.querySelector("[data-selection]");
        const promotionEl = root.querySelector("[data-promotion]");
        const choicesEl = root.querySelector("[data-promotion-choices]");
        const stylePicker = root.querySelector("[data-board-style]");
        const piecePicker = root.querySelector("[data-piece-set]");
        const undo = root.querySelector("[data-undo]");
        const pauseButton = root.querySelector("[data-ai-pause]");
        const setupButton = root.querySelector("[data-match-setup]");
        const endActions = root.querySelector("[data-end-actions]");
        const review = root.querySelector("[data-review]");
        const reviewPosition = root.querySelector("[data-review-position]");
        const moveList = root.querySelector("[data-moves]");
        moveList.classList.add("xha-move-strip");
        const players = ["top", "bottom"].map(placement => {
            const selector = `[data-player="${placement}"]`;
            return {
                row: root.querySelector(selector),
                name: root.querySelector(`${selector} [data-player-name]`),
                captures: root.querySelector(`${selector} [data-captured]`)
            };
        }).filter(({ row, name, captures }) => row && name && captures);
        const legacyCount = players.length ? null : root.querySelector("[data-count]");
        const legacyCaptures = players.length ? null : root.querySelector("[data-captured]");
        const reviewButtons = {
            first: root.querySelector("[data-review-first]"),
            prev: root.querySelector("[data-review-prev]"),
            next: root.querySelector("[data-review-next]"),
            last: root.querySelector("[data-review-last]")
        };
        let boardStyle, pieceSet;
        let timeline, state, currentStatus, config, gameSeed;
        let reviewIndex = null;
        const moveButtons = [];
        let worker = null, searchId = 0, aiTimer = null, thinking = false, paused = false, stoppedReason = "";
        let splitType = null;
        let selected = null, targets = [], flipped = false, cursor = game.index("e2");
        let press = null, drag = null, pending = null, frame = 0;

        function computerTurn() { return config.mode === "watch" || (config.mode === "computer" && state.turn !== config.humanSide); }
        function humanTurn() { return !match.hidden && !thinking && !computerTurn() && !pending && !currentStatus.outcome; }
        function undoTarget() {
            if (timeline.length < 2) return -1;
            if (config.mode !== "computer") return timeline.length-2;
            for (let i = timeline.length-2; i >= 0; i--) if (timeline[i].turn === config.humanSide) return i;
            return -1;
        }
        function stopComputer() {
            searchId++; clearTimeout(aiTimer); aiTimer = null; thinking = false;
            if (worker) { worker.terminate(); worker = null; }
            canvas.setAttribute("aria-busy","false");
        }
        function updateComputerUI() {
            const racePiece = state.board.find(piece => piece && piece.side === state.turn);
            statusEl.dataset.side = state.turn;
            const endings = { checkmate: currentStatus.winner ? `${title(currentStatus.winner)} wins by checkmate.` : null, stalemate: "Draw by stalemate.", "fifty-move draw": "Draw by the 50-move rule.", "repetition adjudication": "Draw by threefold repetition." };
            statusEl.textContent = endings[currentStatus.outcome] || `${title(state.turn)} to move · ${RACE[racePiece.race]}${currentStatus.check ? " · Check!" : ""}${thinking ? " · Computer thinking…" : stoppedReason ? " · " + stoppedReason : computerTurn() ? paused ? " · Computer paused" : " · Computer" : config.mode === "computer" ? " · Your turn" : ""}`;
            if (notice) {
                notice.textContent = endings[currentStatus.outcome] || stoppedReason;
                notice.hidden = !notice.textContent;
            }
            endActions.hidden = !currentStatus.outcome || reviewIndex !== null;
            setupButton.hidden = !endActions.hidden;
            undo.hidden = reviewIndex !== null;
            undo.disabled = undoTarget() < 0;
            undo.textContent = config.mode === "computer" ? "Undo turn" : "Undo move";
            pauseButton.hidden = config.mode === "local" || Boolean(currentStatus.outcome);
            pauseButton.textContent = paused ? "Resume computer" : "Pause computer";
            canvas.setAttribute("aria-busy",String(thinking));
        }
        function scheduleComputer() {
            if (match.hidden || settings.open || help.open) return;
            if (!computerTurn() || currentStatus.outcome || pending || thinking || paused) { updateComputerUI(); return; }
            const history = timeline.map(game.positionKey);
            const snapshot = state, id = ++searchId;
            const options = { ...window.XhaAI.LEVELS[config.level], history, seed: state.ply+1, mistakeSeed: gameSeed+state.ply };
            thinking = true; setSelection(null); updateComputerUI();
            const current = () => id === searchId && state === snapshot && computerTurn() && !paused;
            function accept(result) {
                if (!current()) return;
                thinking = false;
                if (!result || !result.move || !finishMove(result.move.from,result.move.to,result.move.promotion,result.move.disassemble)) {
                    paused = true; stoppedReason = "Computer paused; retry with Resume"; updateComputerUI();
                }
            }
            function fallback() {
                if (!current()) return;
                if (worker) { worker.terminate(); worker = null; }
                aiTimer = setTimeout(() => {
                    if (!current()) return;
                    try { accept(window.XhaAI.search(snapshot,{ ...options, maxDepth: Math.min(options.maxDepth,3), maxNodes: Math.min(options.maxNodes,4000), timeMs: 150 })); }
                    catch (error) { thinking = false; paused = true; stoppedReason = "Computer unavailable; start a two-player game"; updateComputerUI(); }
                },0);
            }
            aiTimer = setTimeout(() => {
                if (!current()) return;
                try {
                    if (!worker) worker = new Worker(new URL(root.dataset.aiWorker,document.baseURI));
                    worker.onmessage = event => {
                        if (!current() || event.data.id !== id) return;
                        if (event.data.error) fallback(); else accept(event.data.result);
                    };
                    worker.onerror = event => { event.preventDefault(); fallback(); };
                    worker.postMessage({ id, state: snapshot, options });
                } catch (error) { fallback(); }
            },100);
        }

        function screenSquare(x, y) {
            const file = Math.floor((x - PAD) / CELL), row = Math.floor((y - PAD) / CELL);
            return file < 0 || file > 7 || row < 0 || row > 7 ? null : (flipped ? row * 8 + 7 - file : (7 - row) * 8 + file);
        }
        function eventPoint(event) {
            const rect = canvas.getBoundingClientRect();
            return { x: (event.clientX - rect.left) * SIZE / rect.width, y: (event.clientY - rect.top) * SIZE / rect.height };
        }
        function requestDraw() {
            if (!match.hidden && !frame) frame = requestAnimationFrame(() => {
                frame = 0;
                if (!match.hidden) draw();
            });
        }

        function draw() {
            const style = boardStyle;
            if (reviewIndex !== null) {
                const position = timeline[reviewIndex];
                drawPosition({ canvas, ctx, state: position, check: game.inCheck(position.board,position.turn), flipped, style, pieceSet });
                return;
            }
            drawPosition({ canvas, ctx, state, check: currentStatus.check, flipped, style, pieceSet, selected, drag });
            for (const target of targets) {
                const p = displayPosition(target, flipped), x = PAD + (p.x+0.5)*CELL, y = PAD + (p.y+0.5)*CELL;
                const action = { from: selected, to: target };
                const special = game.isAssembly(state,action) || game.isXenCastle(state,action);
                ctx.beginPath();
                if (special || state.board[game.captureSquare(state,action)]) {
                    ctx.arc(x,y,CELL*0.43,0,Math.PI*2);
                    if (special) {
                        ctx.moveTo(x+CELL*0.35,y);
                        ctx.arc(x,y,CELL*0.35,0,Math.PI*2);
                    }
                    ctx.strokeStyle = MARKER_INK; ctx.lineWidth = 6; ctx.stroke();
                    ctx.strokeStyle = special ? "#a5dcff" : "#ffcf66"; ctx.lineWidth = 3; ctx.stroke();
                } else {
                    ctx.fillStyle = MARKER_LIGHT; ctx.arc(x,y,CELL*0.10,0,Math.PI*2); ctx.fill();
                    ctx.strokeStyle = MARKER_INK; ctx.lineWidth = 2; ctx.stroke();
                }
            }
            if (document.activeElement === canvas) {
                const p = displayPosition(cursor, flipped);
                const x = PAD + p.x * CELL + 4, y = PAD + p.y * CELL + 4;
                ctx.save(); ctx.setLineDash([6,4]);
                ctx.strokeStyle = MARKER_INK; ctx.lineWidth = 4; ctx.strokeRect(x,y,CELL-8,CELL-8);
                ctx.strokeStyle = MARKER_LIGHT; ctx.lineWidth = 2; ctx.strokeRect(x,y,CELL-8,CELL-8);
                ctx.restore();
            }
            if (drag && selected !== null) pieceArt(ctx,style,pieceSet,state.board[selected],drag.x,drag.y,CELL*0.92,0.95);
        }

        function setSelection(index, disassemble = null) {
            selected = index; splitType = disassemble;
            targets = index === null ? [] : splitType ? game.disassemblyActions(state,index).filter(move => move.disassemble === splitType).map(move => move.to) : game.legalMoves(state,index);
            const piece = index === null ? null : state.board[index];
            selectionEl.textContent = piece ? `${title(piece.side)} · ${RACE[piece.race]} ${pieceName(piece)} on ${game.coordinate(index)}. ${rules(piece)} ${targets.length ? targets.length + " legal destination" + (targets.length === 1 ? "." : "s.") : "No legal moves."}` : "";
            const canSplit = piece && piece.type === "E" && piece.race === "arch" && humanTurn() && game.disassemblyActions(state,index).length;
            root.querySelector("[data-disassembly]").hidden = !canSplit;
            for (const type of ["R","B"]) {
                const button = root.querySelector(type === "R" ? "[data-split-rook]" : "[data-split-bishop]");
                button.setAttribute("aria-pressed",String(splitType === type));
                button.disabled = !canSplit || !game.disassemblyActions(state,index).some(move => move.disassemble === type);
            }
            if (splitType) {
                const stays = pieceName({ ...piece, type: splitType });
                const leaves = pieceName({ ...piece, type: splitType === "R" ? "B" : "R" });
                selectionEl.textContent = `${stays} stays on ${game.coordinate(index)}. Choose a highlighted empty square for the ${leaves}. Escape cancels disassembly.`;
            }
            requestDraw();
        }
        function renderPlayers(position) {
            // A cached page can still load this script from the previous asset URL.
            if (legacyCount) {
                const north = position.board.filter(piece => piece?.side === "north").length;
                const south = position.board.filter(piece => piece?.side === "south").length;
                legacyCount.textContent = `North ${north} · South ${south}`;
            }
            if (legacyCaptures) {
                legacyCaptures.textContent = position.captured.map(piece =>
                    `${title(piece.side)} ${pieceName(piece)}`).join(", ") || "None yet.";
            }
            const top = flipped ? "south" : "north";
            const finished = position === state && Boolean(currentStatus.outcome);
            for (const [index, { row, name, captures }] of players.entries()) {
                const side = index === 0 ? top : game.other(top);
                const army = position.board.find(piece => piece?.side === side).race;
                row.dataset.side = side;
                row.dataset.active = String(!finished && position.turn === side);
                name.textContent = `${title(side)} · ${RACE[army]}`;
                const groups = new Map();
                for (const piece of position.captured) {
                    if (piece.side === side) continue;
                    const key = piece.race + piece.type;
                    if (!groups.has(key)) groups.set(key,{ piece, count: 0 });
                    groups.get(key).count++;
                }
                const labels = [];
                captures.replaceChildren();
                for (const { piece, count } of groups.values()) {
                    const icon = document.createElement("span");
                    icon.className = "xha-capture";
                    icon.title = pieceName(piece) + (count > 1 ? ` ×${count}` : "");
                    labels.push(icon.title);
                    const drawing = document.createElement("canvas");
                    drawing.width = drawing.height = 64;
                    const context = drawing.getContext("2d");
                    if (context) pieceArt(context,boardStyle,pieceSet,piece,32,33,66);
                    icon.append(drawing);
                    if (count > 1) icon.append(document.createTextNode(`×${count}`));
                    captures.append(icon);
                }
                captures.setAttribute("aria-label",`${title(side)} captured ${labels.join(", ")}`);
                captures.hidden = labels.length === 0;
            }
        }
        function renderMoves() {
            moveList.replaceChildren();
            moveButtons.length = 0;
            moveList.hidden = timeline.length === 1;
            let pair;
            for (const [index, position] of timeline.slice(1).entries()) {
                if (index % 2 === 0) {
                    pair = document.createElement("div");
                    pair.className = "xha-move-pair";
                    pair.setAttribute("role","listitem");
                    const number = document.createElement("span");
                    number.className = "xha-move-number";
                    number.textContent = `${index / 2 + 1}.`;
                    pair.append(number);
                    moveList.append(pair);
                }
                const move = position.lastMove;
                const { piece } = move;
                const from = game.coordinate(move.from), to = game.coordinate(move.to);
                const name = type => pieceName({ ...piece, type });
                let description;
                if (move.disassembly) {
                    const stays = move.disassembly.stays, leaves = stays === "R" ? "B" : "R";
                    description = `Disassemble ${name("E")} ${from}: ${name(stays)} on ${from}, ${name(leaves)} on ${to}`;
                } else if (move.assembly) {
                    description = `Assemble ${name(piece.type)} ${from} + ${pieceName(move.assembly.partner)} ${to} = ${name("E")} on ${to}`;
                } else {
                    description = `${name(piece.type)} ${from}${move.captured ? " × " : "–"}${to}`;
                    if (move.xenCastle) description += ` (Xen castle; ${name("T")} ${to}–${from})`;
                    else if (move.rookMove) description += move.to > move.from ? " (kingside castle)" : " (queenside castle)";
                    else if (move.captured && move.captureSquare !== move.to) description += " (en passant)";
                    if (move.promotion) description += ` = ${name(move.promotion)}`;
                }
                const label = `${title(piece.side)} · ${description}`;
                const entry = document.createElement(reviewIndex === null ? "span" : "button");
                entry.className = "xha-move";
                entry.title = label;
                const check = game.inCheck(position.board,position.turn);
                const suffix = check ? position === state && currentStatus.outcome === "checkmate" ? "#" : "+" : "";
                entry.textContent = moveNotation(move,game.coordinate) + suffix;
                if (reviewIndex !== null) {
                    entry.type = "button";
                    entry.tabIndex = -1;
                    entry.setAttribute("aria-label",label);
                    entry.addEventListener("click",() => goToMove(index+1));
                    moveButtons.push(entry);
                }
                pair.append(entry);
            }
            moveList.scrollLeft = moveList.scrollWidth;
        }
        function updatePanels() {
            const key = game.positionKey(state);
            currentStatus = game.status(state, timeline.filter(position => game.positionKey(position) === key).length);
            updateComputerUI();
            renderPlayers(state);
            renderMoves();
            setSelection(null);
        }
        function reviewMoveButton() {
            return moveButtons[Math.max(0,reviewIndex-1)];
        }
        function goToMove(index) {
            if (reviewIndex === null) return;
            const previous = reviewMoveButton();
            if (previous) {
                previous.removeAttribute("aria-current");
                previous.tabIndex = -1;
            }
            const last = timeline.length-1;
            reviewIndex = Math.max(0,Math.min(index,last));
            const position = timeline[reviewIndex];
            const current = reviewMoveButton();
            if (current) {
                current.tabIndex = 0;
                if (reviewIndex > 0) current.setAttribute("aria-current","step");
                const buttonRect = current.getBoundingClientRect(), listRect = moveList.getBoundingClientRect();
                if (buttonRect.left < listRect.left) moveList.scrollLeft -= listRect.left-buttonRect.left;
                if (buttonRect.right > listRect.right) moveList.scrollLeft += buttonRect.right-listRect.right;
            }
            const atStart = reviewIndex === 0, atEnd = reviewIndex === last;
            reviewButtons.first.setAttribute("aria-disabled",String(atStart));
            reviewButtons.prev.setAttribute("aria-disabled",String(atStart));
            reviewButtons.next.setAttribute("aria-disabled",String(atEnd));
            reviewButtons.last.setAttribute("aria-disabled",String(atEnd));
            const turn = `${title(position.turn)} to move${game.inCheck(position.board,position.turn) ? " · Check" : ""}`;
            reviewPosition.textContent = atStart ? `Starting position · ${turn}` : `Move ${reviewIndex} of ${last} · ${atEnd ? "Final position" : turn}`;
            renderPlayers(position);
            requestDraw();
        }
        function updateReviewUI() {
            const reviewing = reviewIndex !== null;
            review.hidden = !reviewing;
            selectionEl.hidden = reviewing;
            root.querySelector("[data-play-keys]").hidden = reviewing;
            root.querySelector("[data-review-keys]").hidden = !reviewing;
            const controlsId = root.querySelector("[data-board-controls]").id;
            canvas.setAttribute("aria-describedby",reviewing ? controlsId : `${controlsId} ${selectionEl.id}`);
        }
        function startReview() {
            if (!currentStatus.outcome) return;
            if (reviewIndex === null) {
                reviewIndex = timeline.length-1;
                renderMoves();
            }
            updateReviewUI();
            updateComputerUI();
            goToMove(reviewIndex);
            reviewButtons.prev.focus();
        }
        function reviewKey(event) {
            const index = { ArrowLeft: reviewIndex-1, ArrowRight: reviewIndex+1, Home: 0, End: timeline.length-1 }[event.key];
            if (index === undefined) return false;
            event.preventDefault();
            goToMove(index);
            return true;
        }
        function finishMove(from, to, promotion, disassemble) {
            const next = game.apply(state,from,to,promotion,disassemble);
            if (!next) return false;
            state = next; timeline.push(state); cursor = to; stoppedReason = ""; updatePanels(); scheduleComputer();
            return true;
        }
        function closePromotion() {
            pending = null; promotionEl.hidden = true; canvas.focus({ preventScroll: true }); requestDraw();
        }
        function tryMove(from, to) {
            if (to === null || currentStatus.outcome) return false;
            if (splitType) {
                const action = game.disassemblyActions(state,from).find(move => move.to === to && move.disassemble === splitType);
                return action ? finishMove(from,to,undefined,splitType) : false;
            }
            if (!game.legalMoves(state,from).includes(to)) return false;
            const choices = game.promotionChoices(state.board[from],to,state.board);
            if (choices.length > 1) {
                pending = { from, to };
                choicesEl.replaceChildren();
                for (const type of choices) {
                    const piece = { ...state.board[from], type }, button = document.createElement("button"), icon = document.createElement("canvas");
                    button.type = "button"; icon.width = 80; icon.height = 96; icon.setAttribute("aria-hidden","true");
                    const iconContext = icon.getContext("2d");
                    if (iconContext) pieceArt(iconContext,boardStyle,pieceSet,piece,40,49,80);
                    button.append(icon,document.createTextNode(pieceName(piece)));
                    button.addEventListener("click",() => { const move = pending; closePromotion(); finishMove(move.from,move.to,type); });
                    choicesEl.append(button);
                }
                promotionEl.hidden = false;
                choicesEl.querySelector("button").focus({ preventScroll: true });
            } else finishMove(from,to,choices[0]);
            return true;
        }

        canvas.addEventListener("pointerdown",event => {
            if (event.button !== 0 || !humanTurn() || press) return;
            const point = eventPoint(event), index = screenSquare(point.x,point.y);
            if (index === null) return;
            event.preventDefault(); canvas.focus({ preventScroll: true });
            press = { index, ...point, before: selected };
            cursor = index;
            if (state.board[index] && state.board[index].side === state.turn) setSelection(index,selected === index ? splitType : null);
            canvas.setPointerCapture(event.pointerId);
        });
        canvas.addEventListener("pointermove",event => {
            const point = eventPoint(event), index = screenSquare(point.x,point.y);
            const piece = index === null ? null : state.board[index];
            canvas.title = piece ? `${title(piece.side)} ${RACE[piece.race]} ${pieceName(piece)} · ${game.coordinate(index)}` : "";
            if (press && selected === press.index && state.board[selected] && Math.hypot(point.x-press.x,point.y-press.y) > 7) {
                drag = point; canvas.classList.add("is-dragging"); requestDraw();
            }
        });
        canvas.addEventListener("pointerup",event => {
            if (!press) return;
            const point = eventPoint(event), to = screenSquare(point.x,point.y), previous = press, wasDrag = Boolean(drag);
            press = null; drag = null; canvas.classList.remove("is-dragging");
            if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
            if (wasDrag) {
                if (!tryMove(previous.index,to)) selectionEl.textContent = "That move is not legal. Choose a highlighted destination.";
            } else if (previous.before !== null && to !== previous.before && to === previous.index && tryMove(previous.before,to)) {
                // A second click on a destination completes a move.
            } else if (previous.before === to) setSelection(null);
            else if (to !== null && (!state.board[to] || state.board[to].side !== state.turn) && selected !== null) selectionEl.textContent = "That move is not legal. Choose a highlighted destination.";
            requestDraw();
        });
        canvas.addEventListener("pointercancel",() => { press = null; drag = null; canvas.classList.remove("is-dragging"); requestDraw(); });
        canvas.addEventListener("keydown",event => {
            if (match.hidden || pending) return;
            if (reviewIndex !== null) { reviewKey(event); return; }
            if (currentStatus.outcome) return;
            const vectors = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
            if (vectors[event.key]) {
                event.preventDefault();
                const p = displayPosition(cursor, flipped), [dx,dy] = vectors[event.key];
                cursor = screenSquare(PAD + (Math.max(0,Math.min(7,p.x+dx))+0.5)*CELL,PAD + (Math.max(0,Math.min(7,p.y+dy))+0.5)*CELL);
                const piece = state.board[cursor];
                selectionEl.textContent = `${game.coordinate(cursor)}: ${piece ? title(piece.side) + " " + pieceName(piece) : "empty"}.${selected !== null ? " Select a highlighted destination, or Escape to cancel." : " Press Enter to select a piece."}`;
                requestDraw();
            } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (!humanTurn()) return;
                if (selected !== null && cursor !== selected && tryMove(selected,cursor)) return;
                if (state.board[cursor] && state.board[cursor].side === state.turn) setSelection(cursor);
            } else if (event.key === "Escape") { event.preventDefault(); setSelection(null); }
        });
        canvas.addEventListener("focus",requestDraw);
        canvas.addEventListener("blur",requestDraw);
        function showMatch() {
            setup.hidden = true;
            match.hidden = false;
            if (currentStatus.outcome) startReview();
            else canvas.focus();
            requestDraw();
            scheduleComputer();
        }
        setup.addEventListener("submit",event => {
            event.preventDefault();
            stopComputer();
            const options = Object.fromEntries(new FormData(setup));
            config = { mode: setup.elements.mode.value, humanSide: setup.elements.humanSide.value, level: setup.elements.level.value };
            gameSeed = Math.floor(Math.random()*0x100000000);
            paused = false; stoppedReason = "";
            state = game.create(options); timeline = [state]; press = null; drag = null;
            reviewIndex = null;
            updateReviewUI();
            pending = null; promotionEl.hidden = true;
            canvas.classList.remove("is-dragging");
            cursor = game.index(state.turn === "south" ? "e2" : "e7");
            root.querySelector("[data-matchup]").textContent = `${RACE[options.northRace]} vs. ${RACE[options.southRace]}`;
            const mode = { computer: "Computer opponent", local: "Two players", watch: "Computer match" }[config.mode];
            root.querySelector("[data-mode-label]").textContent = config.mode === "local" ? mode : `${mode} · ${title(config.level)}`;
            helpRace.value = options[(config.mode === "computer" ? config.humanSide : state.turn) + "Race"];
            updatePanels();
            showMatch();
        });
        function showSetup() {
            stopComputer();
            match.hidden = true;
            resume.hidden = false;
            resume.textContent = currentStatus.outcome ? "Review last match" : "Resume match";
            root.querySelector("[data-start]").textContent = "Start new match";
            setup.hidden = false;
            root.querySelector("[data-setup-title]").focus();
        }
        setupButton.addEventListener("click",showSetup);
        root.querySelector("[data-end-setup]").addEventListener("click",showSetup);
        root.querySelector("[data-review-match]").addEventListener("click",startReview);
        reviewButtons.first.addEventListener("click",() => goToMove(0));
        reviewButtons.prev.addEventListener("click",() => goToMove(reviewIndex-1));
        reviewButtons.next.addEventListener("click",() => goToMove(reviewIndex+1));
        reviewButtons.last.addEventListener("click",() => goToMove(timeline.length-1));
        root.querySelector("[data-review-steps]").addEventListener("keydown",reviewKey);
        moveList.addEventListener("keydown",event => {
            if (reviewIndex !== null && reviewKey(event)) reviewMoveButton()?.focus({ preventScroll: true });
        });
        resume.addEventListener("click",showMatch);
        function updateHelp() {
            const race = helpRace.value;
            renderPieceGuide(root.querySelector("[data-piece-guide]"),race,boardStyle,pieceSet);
            root.querySelector("[data-promotion-guide]").textContent = PROMOTION_GUIDE[race];
        }
        for (const [dialog, trigger] of [[settings,"[data-open-settings]"],[help,"[data-open-help]"]]) {
            root.querySelector(trigger).addEventListener("click",() => {
                if (thinking) stopComputer();
                if (dialog === help) updateHelp();
                dialog.showModal();
            });
            dialog.addEventListener("close",scheduleComputer);
        }
        helpRace.addEventListener("change",updateHelp);
        undo.addEventListener("click",() => {
            const target = undoTarget();
            if (target < 0 || pending || reviewIndex !== null) return;
            stopComputer(); timeline = timeline.slice(0,target+1); state = timeline[target]; stoppedReason = "";
            if (config.mode === "watch") paused = true;
            updatePanels(); scheduleComputer();
        });
        pauseButton.addEventListener("click",() => {
            stopComputer(); paused = !paused; stoppedReason = ""; updateComputerUI(); scheduleComputer();
        });
        function updateSetup() {
            const mode = setup.elements.mode.value;
            root.querySelector("[data-human-field]").hidden = mode !== "computer";
            root.querySelector("[data-level-field]").hidden = mode === "local";
        }
        setup.elements.mode.addEventListener("change",updateSetup);
        for (const type of ["R","B"]) {
            root.querySelector(type === "R" ? "[data-split-rook]" : "[data-split-bishop]").addEventListener("click",() => {
                if (!humanTurn() || selected === null || !game.disassemblyActions(state,selected).some(move => move.disassemble === type)) return;
                setSelection(selected,splitType === type ? null : type);
                canvas.focus({preventScroll:true});
            });
        }
        function refreshBoard() {
            if (state) renderPlayers(timeline[reviewIndex] ?? state);
            requestDraw();
        }
        root.querySelector("[data-flip]").addEventListener("click",() => {
            flipped = !flipped;
            refreshBoard();
        });
        root.querySelector("[data-promotion-cancel]").addEventListener("click",closePromotion);
        promotionEl.addEventListener("keydown",event => {
            if (event.key === "Escape") { event.preventDefault(); closePromotion(); }
            if (event.key === "Tab") {
                const buttons = [...promotionEl.querySelectorAll("button")];
                const i = buttons.indexOf(document.activeElement);
                event.preventDefault(); buttons[(i + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus({ preventScroll: true });
            }
        });
        bindAppearance(stylePicker,"xha-board-style",BOARD_STYLES,"classic",name => {
            boardStyle = BOARD_STYLES[name];
            root.dataset.boardStyle = name;
            refreshBoard();
        });
        bindAppearance(piecePicker,"xha-piece-set",PIECE_SETS,"sculpted",name => {
            pieceSet = name;
            refreshBoard();
        });
        const preview = root.querySelector("[data-appearance-preview]");
        initAppearancePreview(preview,stylePicker,piecePicker);
        for (const icon of setup.querySelectorAll("[data-race-art]")) {
            const iconContext = icon.getContext("2d");
            if (iconContext) pieceArt(iconContext,BOARD_STYLES.classic,"sculpted",
                { race: icon.dataset.raceArt, type: icon.dataset.type, side: "north" },56,51,100);
        }
        new ResizeObserver(requestDraw).observe(canvas);
        window.addEventListener("resize",requestDraw);
        window.addEventListener("pagehide",stopComputer);
        updateSetup();
        setup.hidden = false;
        root.dataset.xhaReady = "true";
    }
    function boot() { document.querySelectorAll("[data-xha]").forEach(init); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",boot,{ once: true });
    else boot();
})();
