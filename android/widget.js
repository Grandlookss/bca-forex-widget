// BCA e-Rate sell watch, read straight from BCA's rate page. The first currency in CUR is the big one.
const URL = "https://www.bca.co.id/id/informasi/kurs";
const CUR = ["USD", "SGD", "JPY"];
const M = Modifier, { Normal, Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: ColorProvider("#FFF8E8", "#1C160A"), ink: ColorProvider("#2A1D05", "#FFF4DC"), soft: ColorProvider("#6B5424", "#D9C9A3"), muted: ColorProvider("#6B5424", "#BFAE88"), box: ColorProvider("#F5E9C8", "#2B2312"), line: ColorProvider("#B39A5E", "#6E5A30"), accent: ColorProvider("#7A4B00", "#F0C060"), onAccent: ColorProvider("#FFF8E8", "#1C160A"), track: ColorProvider("#EAD9AE", "#3A2F18"), paper: ColorProvider("#7A4B00", "#F0C060"), onMate: ColorProvider("#FFF8E8", "#1C160A") };
// SYSTEM.
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const digits = (K, text, size = 34) => CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Row(M.semantics({ contentDescription: String(text) }), { horizontalArrangement: Arrangement.spacedBy(3), verticalAlignment: Alignment.CenterVertically }, [...String(text)].map(c => (/\p{Nd}/u.test(c) ? Box(M.sizeIn({ minWidth: size * 0.9, minHeight: size * 1.4 }).background(K.paper, RoundedCornerShape(8)), { contentAlignment: Alignment.Center }, say(c, size, FontWeight.Bold, K.onMate)) : say(c, size, FontWeight.Bold, K.ink)))));

const NF = new Map(), nf = (v, d) => { if (!NF.has(d)) NF.set(d, new Intl.NumberFormat("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d })); return NF.get(d).format(v); };
const heroDec = c => (c === "JPY" || c === "KRW" ? 2 : 0);
const num = s => +s.replace(/\./g, "").replace(",", ".");
const digitSize = (text, room) => { const nd = [...text].filter(c => /\d/.test(c)).length, ns = text.length - nd; return [34, 28, 20, 17].find(s => nd * (0.9 * s + 3) + ns * (0.4 * s + 3) <= room) ?? 13; };
const clock = t => (String(t || "").match(/(\d{1,2}\.\d{2})/) || [])[1] || "";
const dayOfTime = t => (String(t || "").match(/^(\d{1,2} \w+)/) || [])[1] || "";

widget = {
  initialState: { rates: {}, time: "", at: 0, failed: 0, hist: {} },
  refreshMinutes: 60,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(URL);
    if (!r.ok) throw new Error("BCA answered " + r.status);
    const html = await r.text();
    const time = (html.match(/<span>e-Rate<\/span>\s*<br \/>\s*<span class="a-text-micro">([^<]+)<\/span>/) || [])[1];
    const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
    const next = {}, hist = {};
    for (const c of CUR) {
      const m = text.match(new RegExp("\\b" + c + "\\b((?: [\\d.,]+){6})"));
      if (!m) throw new Error("no " + c + " rate");
      const sell = num(m[1].trim().split(" ")[1]);
      if (!(sell > 0)) throw new Error("bad " + c + " rate");
      const old = ctx.state.rates[c];
      next[c] = { now: sell, prev: old ? (old.now !== sell ? old.now : old.prev) : null };
      hist[c] = [...((ctx.state.hist ?? {})[c] ?? []), sell].slice(-24);
    }
    if (!time) throw new Error("no time");
    ctx.state.rates = next; ctx.state.hist = hist; ctx.state.time = time.trim(); ctx.state.at = ctx.now;
  },
  actions: { async refresh(ctx) { try { await widget.load(ctx); ctx.state.failed = 0; } catch (e) { ctx.state.failed = (ctx.state.failed || 0) + 1; } } },
  render(ctx) {
    const E = edge(ctx), W = ctx.width, H = ctx.height, f = ctx.size, small = f === "small", flat = H < 160 && W >= 250, fs = Math.min(ctx.fontScale, 1.3);
    const st = ctx.state, all = CUR.filter(c => st.rates[c]).map(c => { const r = st.rates[c]; return { c, now: r.now, prev: r.prev, d: r.prev == null ? null : r.now - r.prev }; });
    const a = all[0] ?? null, others = all.slice(1);
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, x);
    const refresh = disc("arrowClockwise", "Refresh", action("refresh"), K.track, K.ink, M, 36);
    const down = r => r.d != null && r.d <= -0.005;
    const moved = (r, long) => r.d == null ? (long ? "Rupiah per 1 " + r.c : "Rupiah") : Math.abs(r.d) < 0.005 ? "No change" : (r.d < 0 ? "Down " : "Up ") + nf(Math.abs(r.d), 2);
    const stale = st.at && ctx.now - st.at > 2 * 60 * 60000;
    const when = st.time ? (stale ? "As of " + dayOfTime(st.time) + " " : "BCA ") + clock(st.time) : "";
    const note = say(ctx.loadError || st.failed ? "No rates now" : "Getting rates", 20, FontWeight.Bold, K.ink, M, { maxLines: 2 });
    const title = room => (a ? a.c + (room >= 150 * fs ? " e-Rate sell" : " sell") : "BCA rates");
    const facts = (room, size) => a ? say(moved(a, room >= 150 * fs), size, SemiBold, down(a) ? K.accent : K.soft, M, { maxLines: 2 }) : null;
    const hero = room => { if (!a) return note; const txt = nf(a.now, heroDec(a.c)); return digits(K, txt, digitSize(txt, room)); };
    // Rows: code and sell price; with two lines, under it the change since the last new rate.
    const rowsBox = (m, colW, room, allowTwo) => {
      const bare = colW < 150, pad = bare ? 0 : 12, inner = colW - 2 * pad, rs = inner >= 160 * fs ? 15 : 13, dec = inner >= 125 * fs ? 2 : null;
      const two = allowTwo && others.some(r => r.d != null) && room >= others.length * 50 * fs + 2 * pad && inner >= 130 * fs, pitch = two ? 50 : rs > 13 ? 32 : 28;
      const k = Math.max(1, Math.min(others.length, Math.floor((room - 2 * pad) / (pitch * fs))));
      const row = r => Column(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalArrangement: gap(4, Alignment.CenterVertically) },
        Row(M.fillMaxWidth(), { horizontalArrangement: gap(6), verticalAlignment: middle },
          say(r.c, rs, SemiBold, K.ink, M.weight(1)),
          say(nf(r.now, dec ?? heroDec(r.c)), rs, SemiBold, down(r) ? K.accent : K.ink, M, { fontFeatureSettings: "tnum" })),
        two ? say(moved(r, false), rs, down(r) ? SemiBold : Normal, down(r) ? K.accent : K.soft, M.fillMaxWidth()) : null);
      const lc = LazyColumn(M.fillMaxSize(), items(others, { key: r => r.c }, row));
      return bare ? Column(m, lc) : Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 12, vertical: pad }), lc);
    };
    // Large: the big currency's last day of sell rates, as a line.
    const CH = 96;
    const trend = () => {
      const h = (st.hist ?? {})[a.c] ?? [];
      return Box(M.fillMaxWidth().height(CH), { contentAlignment: Alignment.Center },
        Chart(M.fillMaxSize().semantics({ contentDescription: a.c + " sell, last " + h.length + " checks" }), { type: "line", data: h, color: K.accent, xAxis: false, yAxis: false }));
    };
    if (flat) {
      const room = W - 2 * E - 12 - 36;
      return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: H < 130 ? 8 : 12 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
        Column(M.weight(1), { verticalArrangement: gap(4) }, label(K, title(room)), a ? digits(K, nf(a.now, heroDec(a.c)), Math.min(digitSize(nf(a.now, heroDec(a.c)), room), H < 130 ? 17 : 20)) : note, H >= 130 ? facts(room, 13) : null),
        refresh));
    }
    if (small) {
      const room = W - 2 * E, low = H < 190, heroRoom = low ? Math.min(room, 110) : room;
      return root(Column(M.fillMaxSize().padding(E), label(K, title(room)), Spacer(M.height(4)), hero(heroRoom), low ? null : Spacer(M.height(6)), low ? null : facts(room, 13), Spacer(M.height(8)),
        a ? rowsBox(M.weight(1).fillMaxWidth(), Math.min(room, 140), H - 2 * E - (low ? 64 : 120), false) : Spacer(M.weight(1))));
    }
    if (f === "wide") {
      const colW = Math.round((W - 2 * E - 16) / 2);
      return root(Column(M.fillMaxSize().padding(E), Row(M.fillMaxWidth(), { verticalAlignment: middle }, label(K, title(colW), null, M.weight(1)), refresh),
        Row(M.weight(1).fillMaxWidth().padding({ top: 4 }), { horizontalArrangement: gap(16) },
          Column(M.weight(1).fillMaxHeight(), hero(colW), Spacer(M.height(6)), facts(colW, 15), Spacer(M.weight(1)), when && H >= 200 ? say(when, 13, Normal, K.muted, M, { maxLines: 2 }) : null),
          a ? rowsBox(M.weight(1).fillMaxHeight(), H - 2 * E - 40 < 110 ? 140 : colW, H - 2 * E - 40, false) : null)));
    }
    // tall and large
    const room = W - 2 * E, big = f === "large" && H >= 400 && a && ((st.hist ?? {})[a.c] ?? []).length >= 2;
    const headH = 36 + 4 + 48 + 6 + (room >= 250 ? 20 : 40) + 20 + 12, chartH = big ? CH + 16 : 0;
    return root(Column(M.fillMaxSize().padding(E),
      Row(M.fillMaxWidth(), { verticalAlignment: middle }, label(K, title(room - 44), null, M.weight(1)), refresh),
      Spacer(M.height(4)), hero(room), Spacer(M.height(6)), facts(room, 15),
      when ? Spacer(M.height(4)) : null, when ? say(when, 13, Normal, K.muted, M, { maxLines: 2 }) : null,
      Spacer(M.height(12)),
      big ? trend() : null, big ? Spacer(M.height(16)) : null,
      a ? rowsBox(M.weight(1).fillMaxWidth(), room, H - 2 * E - headH - chartH, true) : Spacer(M.weight(1))));
  },
};
