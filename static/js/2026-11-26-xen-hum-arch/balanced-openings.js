(function () {
    "use strict";
    const title = value => value[0].toUpperCase() + value.slice(1);

    function mount(root) {
        const content = root.querySelector("[data-opening-content]");
        const canvas = root.querySelector("canvas");
        const ctx = canvas.getContext("2d");
        const select = root.querySelector("[data-opening-select]");
        const matchup = root.querySelector("[data-opening-matchup]");
        const message = root.querySelector("[data-opening-status]");
        const statistics = root.querySelector("[data-opening-statistics]");
        const results = statistics.querySelectorAll("[data-opening-results]");
        const buttons = Object.fromEntries([...root.querySelectorAll("[data-opening-step]")]
            .map(button => [button.dataset.openingStep, button]));
        let timelines;
        try {
            if (!ctx) throw new Error("Canvas is unavailable");
            timelines = [...select.options].map(option =>
                window.XhaReplay.buildTimeline(JSON.parse(option.dataset.start), option.dataset.moves));
        } catch (error) {
            console.error("Xen, Hum, Arch opening explorer:", error);
            root.querySelector("[data-opening-error]").hidden = false;
            return;
        }

        let frames, ply;
        function draw() {
            const { state, status } = frames[ply];
            window.XhaBoardView.drawPosition({ canvas, ctx, state, check: status.check, flipped: false });
        }

        function show(index) {
            const last = frames.length - 1;
            ply = Math.max(0, Math.min(last, index));
            const { state, label } = frames[ply];
            const race = state.board.find(piece => piece?.side === state.turn).race;
            const step = ply === 0 ? "Starting position" : ply === last ? "Tested position" : `Step ${ply} of ${last}`;
            const move = label ? ` after ${Math.ceil(ply / 2)}${ply % 2 ? "." : "…"} ${label}` : "";
            message.textContent = `${step}${move} · ${title(race)} to move`;
            buttons.start.disabled = buttons.previous.disabled = ply === 0;
            buttons.end.disabled = buttons.next.disabled = ply === last;
            draw();
        }

        function selectOpening() {
            const start = JSON.parse(select.selectedOptions[0].dataset.start);
            matchup.textContent = `North ${title(start.northRace)} · South ${title(start.southRace)} moved first`;
            results.forEach(table => { table.hidden = table.dataset.openingResults !== select.value; });
            statistics.open = true;
            frames = timelines[select.selectedIndex];
            show(frames.length - 1);
        }

        select.addEventListener("change", selectOpening);
        buttons.start.addEventListener("click", () => show(0));
        buttons.previous.addEventListener("click", () => show(ply - 1));
        buttons.next.addEventListener("click", () => show(ply + 1));
        buttons.end.addEventListener("click", () => show(frames.length - 1));
        root.querySelector("[data-opening-info]").append(statistics);
        content.hidden = false;
        selectOpening();
        new ResizeObserver(draw).observe(canvas);
    }

    function boot() { document.querySelectorAll("[data-xha-openings]").forEach(mount); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
    else boot();
})();
