// Renders the invite card and the icon with the game's own drawing code, so both
// match the kitchen as it is drawn in play.
//
// Usage: open the local preview (scripts/preview-server.mjs), start a round in the
// first chef's frame, then paste this file into the browser console of the parent
// page. It downloads invite-card.webp (1200 x 640) and icon.png (256 x 256): put
// them in this folder, run `node widgets/com.zam.pizza-panic/dev/pack-card.mjs`,
// then assemble.mjs and `npm run build:widgets`.
(() => {
    const w = document.querySelector("iframe").contentWindow;
    const run = (fn, o) => w.eval("(" + fn + ")(" + JSON.stringify(o) + ")");

    // Runs inside the widget, where draw helpers, view, canvas and ctx are in scope.
    const card = function (o) {
        const cw = o.cw,
            ch = o.ch,
            dpr = o.dpr,
            sc = o.sc,
            y0 = o.y0;
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
        view.dpr = dpr;
        view.scale = sc;
        view.ox = (cw - W * sc) / 2;
        view.oy = -y0 * sc;
        const T = themeColors();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const beltPx = Math.round(dpr * (view.oy + BELT_Y * sc));
        ctx.fillStyle = T.wall;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = T.belt;
        ctx.fillRect(0, beltPx, canvas.width, canvas.height - beltPx);
        ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * view.ox, dpr * view.oy);
        // noUndo: the card shows the kitchen, not the controls
        const ext = { l: -view.ox / sc, r: W + view.ox / sc, t: -view.oy / sc, b: (ch - view.oy) / sc, noUndo: true };
        // no names on the bottles or the trays: the card is a picture, not the controls
        artNoLabels = true;
        try {
            drawKitchen(T, ext);
        } finally {
            artNoLabels = false;
        }
        drawBelt(T, ext, 0, false);
        // dough, a hot pizza with mushrooms and olives, a tomato pizza with pepperoni
        const pz = [
            [-1, 0, 0, [0, 0, 0, 0]],
            [1, 100, 1, [0, 2, 0, 2]],
            [0, 100, 1, [3, 0, 0, 1]],
        ];
        pz.forEach((p, i) => drawPizza(SLOT_X[i], PIZZA_Y, PIZZA_R, p[0], p[2], p[3], T, p[1]));
        ctx.textAlign = "center";
        ctx.font = "900 " + o.tf + "px 'Segoe UI', system-ui, sans-serif";
        stickerText("Pizza Panic", W / 2, o.ty, "#ffe97a", o.tlw);
        ctx.font = "700 " + o.sf + "px 'Segoe UI', system-ui, sans-serif";
        stickerText(o.sub, W / 2, o.sy, "#fff8ea", o.slw);
        ctx.textAlign = "left";
        return canvas.toDataURL(o.mime, o.q);
    };

    const icon = function (o) {
        const N = o.N,
            x0 = o.x0,
            y0 = o.y0,
            span = o.span,
            s = N / span;
        canvas.width = N;
        canvas.height = N;
        view.dpr = 1;
        view.scale = s;
        view.ox = -x0 * s;
        view.oy = -y0 * s;
        const T = themeColors();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, N, N);
        ctx.save();
        // the same rounded square as the other widget icons (rx 56 on a 256 grid)
        const R = (N * 56) / 256;
        ctx.beginPath();
        ctx.moveTo(R, 0);
        ctx.arcTo(N, 0, N, N, R);
        ctx.arcTo(N, N, 0, N, R);
        ctx.arcTo(0, N, 0, 0, R);
        ctx.arcTo(0, 0, N, 0, R);
        ctx.closePath();
        ctx.clip();
        const gr = ctx.createLinearGradient(0, 0, 0, N);
        gr.addColorStop(0, T.wallDark || T.wall);
        gr.addColorStop(0.5, T.wall);
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, N, N);
        ctx.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
        drawBelt(T, { l: x0, r: x0 + span, t: y0, b: y0 + span }, 0, false);
        // the counter lip above the belt
        ctx.fillStyle = T.top;
        ctx.fillRect(x0, BELT_Y - 34, span, 26);
        ctx.fillStyle = T.woodHi;
        ctx.fillRect(x0, BELT_Y - 34, span, 4);
        ctx.fillStyle = T.woodLine;
        ctx.fillRect(x0, BELT_Y - 9, span, 3);
        // one pizza, centred in the square
        drawPizza(x0 + span / 2, y0 + span / 2, o.pr, 0, 1, o.counts, T, 100);
        ctx.restore();
        return canvas.toDataURL("image/png");
    };

    const save = (url, name) => {
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.click();
    };
    save(
        run(card, {
            cw: 600,
            ch: 320,
            dpr: 2,
            sc: 0.74,
            y0: -8,
            tf: 62,
            ty: 56,
            tlw: 10,
            sf: 17,
            sy: 86,
            slw: 5,
            sub: "Open the Pizza Panic widget to join a round.",
            mime: "image/webp",
            q: 0.82,
        }),
        "invite-card.webp",
    );
    save(run(icon, { N: 256, x0: 200, y0: 150, span: 260, pr: 92, counts: [3, 0, 0, 2] }), "icon.png");
})();
