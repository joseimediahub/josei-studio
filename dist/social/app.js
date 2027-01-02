// Social Command Center - front end (no build step, plain JS)
const PLATFORMS = ["tiktok", "instagram", "facebook", "youtube", "snapchat", "linkedin"];
const PNAME = { tiktok: "TikTok", instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", snapchat: "Snapchat", linkedin: "LinkedIn", gbp: "Google Business" };
const PCOLOR = { tiktok: "#111111", instagram: "#d6249f", facebook: "#1877f2", youtube: "#e62117", snapchat: "#e8c900", linkedin: "#0a66c2", gbp: "#34a853" };
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => n == null ? "–" : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1) + "M" : Math.abs(n) >= 1e4 ? (n / 1e3).toFixed(1) + "K" : Math.round(n).toLocaleString();
const ago = (d) => { const s = (Date.now() - new Date(d)) / 1000; if (s < 0) return "in " + until(d); if (s < 3600) return Math.max(1, Math.round(s / 60)) + "m ago"; if (s < 86400) return Math.round(s / 3600) + "h ago"; return Math.round(s / 86400) + "d ago"; };
const until = (d) => { const s = (new Date(d) - Date.now()) / 1000; if (s < 3600) return Math.round(s / 60) + "m"; if (s < 86400) return Math.round(s / 3600) + "h"; return Math.round(s / 86400) + "d"; };
const dateStr = (d) => new Date(d).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const pdot = (p) => `<span class="dot pf-${p}"></span>`;
const pchip = (p) => `<span class="chip">${pdot(p)}${PNAME[p]}</span>`;
const delta = (v, suffix = "% vs prev") => v == null ? `<span class="delta muted">–</span>` : `<span class="delta ${v >= 0 ? "good" : "bad"}">${v >= 0 ? "▲" : "▼"} ${Math.abs(v)}${suffix}</span>`;

// Opened inside the jOsei Studio app, the same screens work through the studio's own connection to the studio PC.
const STUDIO = (() => { try { return window.parent !== window ? window.parent.joseiSocial || null : null; } catch { return null; } })();
if (STUDIO) { document.documentElement.classList.add("in-studio"); document.documentElement.classList.toggle("dark", STUDIO.dark()); for (const [k, v] of Object.entries(STUDIO.look())) if (v) document.documentElement.style.setProperty("--" + k, v); }
const store = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const sampling = () => !!STATE?.client?.sample; // sample numbers and "pretend" posting only until the samples are removed

async function api(path, opts = {}) {
  if (STUDIO) {
    const { code, out } = await STUDIO.call(opts.method || (opts.body ? "POST" : "GET"), path, opts.body, store.get("scc_client") || "main");
    if (code >= 400 || out?.error) throw new Error(out?.error || `The studio PC answered with an error (${code})`);
    return out;
  }
  const r = await fetch(path, { method: opts.method || (opts.body ? "POST" : "GET"), headers: { "Content-Type": "application/json" }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  if (r.status === 401) { location.href = "/"; throw new Error("login"); }
  const d = await r.json();
  if (!r.ok || d?.error) throw new Error(d?.error || r.statusText);
  return d;
}
function toast(msg, err) { const t = document.createElement("div"); t.textContent = msg; if (err) t.className = "err"; $("#toast").append(t); setTimeout(() => t.remove(), 3800); }
function openModal(html) { $("#modalBody").innerHTML = html; $("#modal").classList.remove("hidden"); }
function closeModal() { $("#modal").classList.add("hidden"); }
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
async function busy(btn, fn) { const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spin"></span> ${old}`; try { return await fn(); } catch (e) { toast(e.message, true); } finally { btn.disabled = false; btn.innerHTML = old; } }
function md(s) {
  return esc(s).split(/\n{2,}/).map((b) => {
    if (/^#{1,3} /.test(b)) return b.replace(/^#{1,3} (.*)$/gm, "<h3>$1</h3>");
    if (/^\s*[-*] /m.test(b)) return "<ul>" + b.split("\n").map((l) => l.replace(/^\s*[-*] (.*)/, "<li>$1</li>")).join("") + "</ul>";
    return `<p>${b.replace(/\n/g, "<br>")}</p>`;
  }).join("").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
}

let STATE = null;
const view = { page: "overview", days: 30, platform: "all", postsPlatform: "all", sort: "score", inboxFilter: "open", inboxPlatform: "all", calMonth: new Date() };

async function refreshState() {
  STATE = await api("/api/state");
  $("#clientName").textContent = STATE.client.name || STATE.brand.name;
  $("#clientDot").style.background = STATE.client.color || "var(--gold)";
  document.body.classList.toggle("client-mode", !STATE.client.own);
  $("#bInbox").textContent = STATE.counts.openComments || "";
  $("#bQueue").textContent = STATE.counts.pendingApproval || "";
  $("#bGbp").textContent = STATE.counts.unrepliedReviews || "";
  const live = Object.entries(STATE.status).filter(([k, v]) => v && PNAME[k]).length;
  $("#modeNote").innerHTML = STATE.client.own
    ? (live ? `<b>${live}</b> account${live > 1 ? "s" : ""} connected live.${sampling() ? "<br>Others show sample data." : ""}` : `<b>${sampling() ? "Sample data" : "Nothing connected yet"}</b><br><a href="#" onclick="go('settings');return false">Connect your accounts →</a>`)
    : (live ? `<b>${esc(STATE.client.name)}</b>: ${live} account${live > 1 ? "s" : ""} connected.` : `<b>${esc(STATE.client.name)}</b>: nothing connected yet.<br><a href="#" onclick="go('settings');return false">Connect their accounts →</a>`);
}

function go(page) { view.page = page; $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.page === page)); render(); window.scrollTo(0, 0); }
$$("#nav a").forEach((a) => a.addEventListener("click", () => go(a.dataset.page)));
document.addEventListener("click", (e) => { const g = e.target.closest("[data-goto]"); if (g) go(g.dataset.goto); });
$("#syncBtn").onclick = (e) => busy(e.currentTarget, async () => { const r = await api("/api/sync", { body: {} }); toast("Synced: " + Object.entries(r).map(([k, v]) => `${PNAME[k] || k} ${String(v).split(" ")[0]}`).join(", ")); await refreshState(); render(); });
$("#globalSearch").addEventListener("keydown", (e) => { if (e.key === "Enter") { view.search = e.target.value.trim(); go("search"); } });

async function render() {
  const el = $("#page");
  try { el.innerHTML = `<div class="empty"><span class="spin"></span></div>`; if (!STATE) await refreshState(); const page = view.page, html = await PAGES[page](); if (page !== view.page) return; el.innerHTML = html; PAGES[view.page + "_after"]?.(); }
  catch (e) { el.innerHTML = `<div class="card empty">Something went wrong: ${esc(e.message)}</div>`; console.error(e); }
}

// ------------------------------------------------------------------ charts (SVG)
function stackedBars(rows, keys, h = 200) {
  const W = 640, pad = 48, bw = (W - pad) / rows.length * 0.62;
  const max = Math.max(1, ...rows.map((r) => keys.reduce((s, k) => s + (r[k] || 0), 0)));
  let s = `<svg viewBox="0 0 ${W} ${h + 26}" width="100%" role="img" aria-label="Views by week">`;
  for (let i = 0; i <= 3; i++) { const y = h - (h - 10) * i / 3; s += `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" stroke="#ebe3f2"/><text x="${pad - 6}" y="${y + 4}" font-size="10" text-anchor="end" fill="#8a918a">${fmt(max * i / 3)}</text>`; }
  rows.forEach((r, i) => {
    const x = pad + (W - pad) / rows.length * i + ((W - pad) / rows.length - bw) / 2; let y = h; let tot = 0;
    for (const k of keys) { const v = r[k] || 0; tot += v; const bh = (h - 10) * v / max; if (bh > 0) { s += `<rect x="${x}" y="${y - bh}" width="${bw}" height="${Math.max(0, bh - 1)}" rx="3" fill="${PCOLOR[k]}" opacity=".85"><title>${PNAME[k]}: ${fmt(v)}</title></rect>`; y -= bh; } }
    s += `<text x="${x + bw / 2}" y="${h + 16}" font-size="10" text-anchor="middle" fill="#8a918a">${esc(r.label)}</text>`;
  });
  return s + "</svg>";
}
function dayBars(byDay, best) {
  const W = 300, h = 120, max = Math.max(0.01, ...byDay.map((d) => d.avgScore)), bw = 26;
  let s = `<svg viewBox="0 0 ${W} ${h + 22}" width="100%" role="img" aria-label="Best day to post">`;
  byDay.forEach((d, i) => { const x = 10 + i * (W - 20) / 7 + ((W - 20) / 7 - bw) / 2; const bh = (h - 8) * d.avgScore / max; const isBest = best && d.day === best.day;
    s += `<rect x="${x}" y="${h - bh}" width="${bw}" height="${bh}" rx="6" fill="${isBest ? "#4b0254" : "#dcc6f3"}"><title>${d.day}: ${d.avgScore}x avg, ${d.posts} posts</title></rect><text x="${x + bw / 2}" y="${h + 15}" font-size="11" text-anchor="middle" fill="${isBest ? "#4b0254" : "#8a918a"}" font-weight="${isBest ? 700 : 400}">${d.day}</text>`; });
  return s + "</svg>";
}
function gauge(pct) {
  const r = 42, c = Math.PI * r, v = Math.min(100, pct) / 100;
  return `<svg viewBox="0 0 110 64" width="140"><path d="M13 58 A42 42 0 0 1 97 58" fill="none" stroke="#eee6f5" stroke-width="11" stroke-linecap="round"/><path d="M13 58 A42 42 0 0 1 97 58" fill="none" stroke="${pct >= 60 ? "#2f7d4a" : pct >= 35 ? "#b7791f" : "#b23a3a"}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${c * v} ${c}"/><text x="55" y="54" text-anchor="middle" font-size="18" font-family="Georgia" fill="#1d2a22">${pct}%</text></svg>`;
}
function spark(vals, color = "#4b0254") {
  if (vals.length < 2) return "";
  const W = 120, H = 34, mx = Math.max(...vals), mn = Math.min(...vals), rng = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${H - 3 - ((v - mn) / rng) * (H - 6)}`).join(" ");
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/></svg>`;
}

function postRow(p, showWhy) {
  return `<div class="item"><span class="dot pf-${p.platform}" style="margin-top:6px"></span><div class="grow"><div class="title">${esc(p.title)}</div>
  <div class="row small muted">${PNAME[p.platform]} · ${esc(p.format)} · ${ago(p.publishedAt)} · <b class="${p.verdict === "top" ? "good" : p.verdict === "flop" ? "bad" : ""}">${fmt(p.views)} views</b> · ${p.engagement}% eng.</div>
  ${showWhy && p.why?.length ? `<ul class="why">${p.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}</div>
  <div class="stack" style="gap:6px"><span class="verdict ${p.verdict}">${p.verdict === "top" ? "TOP" : p.verdict === "flop" ? "FLOP" : p.verdict === "new" ? "NEW" : "OK"} ${p.verdict === "new" ? "" : p.score + "x"}</span>${p.verdict === "top" ? `<button class="btn sm" onclick="sharePost('${p.id}')">Re-share</button>` : ""}</div></div>`;
}

// ------------------------------------------------------------------ pages
const PAGES = {};

PAGES.overview = async () => {
  const o = await api(`/api/overview?days=${view.days}&platform=${view.platform}`);
  const k = o.kpis; const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const shown = view.platform === "all" ? PLATFORMS : [view.platform];
  return `
  <div class="page-head"><div><h1>${STATE.client.own ? `${greet}, ${esc(STATE.brand.name.split(" ")[0])}` : esc(STATE.brand.name)}</h1><p class="muted">Here's how ${esc(STATE.brand.name)} is doing across every platform - what's working and what's not.</p></div>
    <div class="stack" style="gap:8px;align-items:flex-end">
      <div class="tabs">${[7, 30, 90].map((d) => `<span class="chip ${view.days === d ? "on" : ""}" onclick="view.days=${d};render()">${d} days</span>`).join("")}</div>
      <div class="tabs"><span class="chip ${view.platform === "all" ? "on" : ""}" onclick="view.platform='all';render()">All</span>${PLATFORMS.map((p) => `<span class="chip ${view.platform === p ? "on" : ""}" onclick="view.platform='${p}';render()">${pdot(p)}${PNAME[p]}</span>`).join("")}</div>
    </div></div>
  <div class="grid g4">
    <div class="kpi pink"><div class="lbl">Views · last ${view.days} days</div><div class="val">${fmt(k.views)}</div>${delta(k.viewsChange)}</div>
    <div class="kpi sage"><div class="lbl">Avg engagement</div><div class="val">${k.engagement}%</div>${delta(k.engagementChange)}</div>
    <div class="kpi sand"><div class="lbl">Followers (net ${k.netFollowers >= 0 ? "+" : ""}${fmt(k.netFollowers)})</div><div class="val">${fmt(k.followers)}</div><span class="delta muted">across ${shown.length} platform${shown.length > 1 ? "s" : ""}</span></div>
    <div class="kpi plain"><div class="lbl">Posts published</div><div class="val">${k.posts}</div>${delta(k.postsChange)}</div>
  </div>
  <div class="grid g3" style="margin-top:14px">
    <div class="card span2"><div class="card-head"><h3>Views by week posted</h3><div class="legend">${shown.map((p) => `<span>${pdot(p)}${PNAME[p]}</span>`).join("")}</div></div>${stackedBars(o.weeks, shown)}</div>
    <div class="card"><div class="card-head"><h3>What to do next</h3></div>${o.recommendations.map((r, i) => `<div class="reco"><span class="n">${i + 1}</span><div>${esc(r)}</div></div>`).join("") || `<div class="muted">Post more to unlock recommendations.</div>`}</div>
  </div>
  <div class="grid g3" style="margin-top:14px">
    <div class="card"><div class="card-head"><h3>Best day to post</h3>${o.bestDay ? `<span class="chip on">${o.bestDay.day}${o.bestHour ? " · " + o.bestHour.hour + ":00" : ""}</span>` : ""}</div>${dayBars(o.byDay, o.bestDay)}<div class="small muted">Average performance score of posts by weekday (1.0 = your normal).</div></div>
    <div class="card"><div class="card-head"><h3>Posting consistency</h3></div><div class="gauge-wrap">${gauge(k.consistency)}<div class="small">You posted on <b>${k.consistency}%</b> of days.<br><span class="muted">Pages that grow fast post on 70%+ of days. Batch your week in <a href="#" onclick="go('compose');return false">Create post</a>.</span></div></div></div>
    <div class="card"><div class="card-head"><h3>Audience by platform</h3></div>${o.byPlatform.map((p) => `<div class="row between" style="padding:6px 0"><span class="row">${pdot(p.platform)}<b>${PNAME[p.platform]}</b>${p.connected ? "" : `<span class="small muted">${sampling() ? "sample" : "not connected"}</span>`}</span><span class="row"><b>${fmt(p.followers)}</b><span class="small ${p.netFollowers >= 0 ? "good" : "bad"}">${p.netFollowers >= 0 ? "+" : ""}${fmt(p.netFollowers)}</span></span></div>`).join("")}</div>
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><div class="card-head"><h3>🔥 Tops - doing well</h3><span class="small muted">vs your normal on that platform</span></div><div class="list">${o.tops.map((p) => postRow(p, true)).join("") || `<div class="empty">No standout posts in this period yet.</div>`}</div></div>
    <div class="card"><div class="card-head"><h3>🧊 Flops - not working</h3><span class="small muted">learn from these</span></div><div class="list">${o.flops.map((p) => postRow(p, true)).join("") || `<div class="empty">No flops - nice.</div>`}</div></div>
  </div>
  <div class="card" style="margin-top:14px"><div class="card-head"><h3>Which formats win</h3><span class="small muted">last ${view.days} days</span></div>
    <table><thead><tr><th>Platform</th><th>Format</th><th class="num">Posts</th><th class="num">Avg views</th><th class="num">Score</th><th></th></tr></thead><tbody>
    ${o.formats.map((f) => `<tr><td>${pdot(f.platform)} ${PNAME[f.platform]}</td><td>${esc(f.format)}</td><td class="num">${f.posts}</td><td class="num">${fmt(f.avgViews)}</td><td class="num"><b class="${f.avgScore >= 1.2 ? "good" : f.avgScore < 0.8 ? "bad" : ""}">${f.avgScore}x</b></td><td style="width:30%"><div class="bar"><i style="width:${Math.min(100, f.avgScore * 50)}%;background:${f.avgScore >= 1 ? "#2f7d4a" : "#c98a8a"}"></i></div></td></tr>`).join("")}
    </tbody></table></div>`;
};

PAGES.platforms = async () => {
  const p = view.postsPlatform;
  const [posts, o] = await Promise.all([api(`/api/posts?platform=${p}`), api(`/api/overview?days=30&platform=${p}`)]);
  const s = view.sort; const sorted = [...posts].sort((a, b) => s === "date" ? b.publishedAt.localeCompare(a.publishedAt) : (b[s] ?? 0) - (a[s] ?? 0));
  const acc = p !== "all" ? STATE.accounts[p] : null;
  const th = (k, l) => `<th class="num" onclick="view.sort='${k}';render()">${l}${s === k ? " ↓" : ""}</th>`;
  return `<div class="page-head"><div><h1>Platforms</h1><p class="muted">Every post, scored against your normal on that platform. Click a column to sort.</p></div>
  <div class="tabs"><span class="chip ${p === "all" ? "on" : ""}" onclick="view.postsPlatform='all';render()">All</span>${PLATFORMS.map((x) => `<span class="chip ${p === x ? "on" : ""}" onclick="view.postsPlatform='${x}';render()">${pdot(x)}${PNAME[x]}</span>`).join("")}</div></div>
  <div class="grid g5">
    <div class="kpi pink"><div class="lbl">Followers</div><div class="val">${fmt(o.kpis.followers)}</div><span class="delta">${acc ? esc(acc.handle) + (acc.connected ? " · live" : sampling() ? " · sample" : " · not connected") : "all platforms"}</span></div>
    <div class="kpi sage"><div class="lbl">Views 30d</div><div class="val">${fmt(o.kpis.views)}</div>${delta(o.kpis.viewsChange)}</div>
    <div class="kpi sand"><div class="lbl">Likes 30d</div><div class="val">${fmt(o.kpis.likes)}</div></div>
    <div class="kpi plain"><div class="lbl">Comments 30d</div><div class="val">${fmt(o.kpis.comments)}</div></div>
    <div class="kpi plain"><div class="lbl">Shares + saves</div><div class="val">${fmt(o.kpis.shares + o.kpis.saves)}</div></div>
  </div>
  <div class="card" style="margin-top:14px"><div class="card-head"><h3>All posts (${posts.length})</h3><button class="btn sm ghost" onclick="exportPosts('${p}', this)">Download list</button></div>
  <div style="overflow-x:auto"><table><thead><tr><th onclick="view.sort='date';render()">Post${s === "date" ? " ↓" : ""}</th><th>Format</th>${th("views", "Views")}${th("likes", "Likes")}${th("comments", "Comments")}${th("shares", "Shares")}${th("saves", "Saves")}${th("engagement", "Eng.")}${th("score", "Score")}<th></th></tr></thead><tbody>
  ${sorted.map((x) => `<tr><td><div class="row" style="flex-wrap:nowrap">${pdot(x.platform)}<div><div><b>${esc(x.title)}</b></div><div class="small muted">${dateStr(x.publishedAt)}${x.url && x.url !== "#" ? ` · <a href="${esc(x.url)}" target="_blank" rel="noopener">open ↗</a>` : ""}</div></div></div></td><td>${esc(x.format)}</td><td class="num">${fmt(x.views)}</td><td class="num">${fmt(x.likes)}</td><td class="num">${fmt(x.comments)}</td><td class="num">${fmt(x.shares)}</td><td class="num">${fmt(x.saves)}</td><td class="num">${x.engagement}%</td><td class="num"><span class="verdict ${x.verdict}">${x.score}x</span></td><td><button class="btn sm" onclick="sharePost('${x.id}')">Share</button></td></tr>`).join("")}
  </tbody></table></div></div>`;
};

window.sharePost = async (id) => {
  const item = await api(`/api/posts/${id}/share`, { body: {} });
  toast("Copied into a new draft for your other platforms");
  composeDraft = { caption: item.caption, platforms: item.platforms, queueId: item.id };
  go("compose");
};

// ---- compose
let composeDraft = null;
PAGES.compose = async () => {
  const d = composeDraft || { caption: "", platforms: ["tiktok", "instagram", "facebook", "youtube"] };
  const o = await api("/api/overview?days=30");
  const next = nextBestSlot(o);
  return `<div class="page-head"><div><h1>Create post</h1><p class="muted">Write once → AI fits it to every platform → approve → schedule or post now. Google Business gets updated too.</p></div></div>
  <div class="grid g3">
    <div class="card span2 stack">
      <label>Your post idea or caption<textarea id="cCaption" placeholder="e.g. 3 mistakes beginners make when … (hook first!)">${esc(d.caption)}</textarea></label>
      <div class="grid g2"><label>Video / photo link (public URL)<input id="cMedia" placeholder="https://…/video.mp4" value="${esc(d.mediaUrl || "")}"></label><label>Link (optional, Facebook)<input id="cLink" placeholder="https://your-site.com"></label></div>
      <div><div class="small muted" style="font-weight:600;margin-bottom:6px">Post to</div><div class="platform-pick">${PLATFORMS.map((p) => `<label><input type="checkbox" value="${p}" ${d.platforms.includes(p) ? "checked" : ""}>${pdot(p)}${PNAME[p]}</label>`).join("")}<label><input type="checkbox" id="cGbp" ${d.gbp ? "checked" : ""}>${pdot("gbp")}Google Business</label></div></div>
      <div class="row"><button class="btn pink" id="fitBtn">✨ Fit to each platform</button><span class="small muted">${STATE.status.ai ? "Uses Claude with your brand voice." : "Template mode - add ANTHROPIC_API_KEY for AI-written captions."}</span></div>
      <div id="variants" class="grid g2"></div>
      <div class="grid g3"><label>When<input type="datetime-local" id="cAt" value="${toLocalInput(next)}"></label><label>Status<select id="cStatus"><option value="pending_approval">Needs my approval</option><option value="scheduled">Approved - schedule it</option><option value="draft">Save as draft</option></select></label><div style="display:flex;align-items:flex-end;gap:8px"><button class="btn primary wide" id="saveBtn">Add to queue</button></div></div>
      <div class="row between"><span class="small muted">Suggested time: <b>${dateStr(next)}</b> (your best day/hour)</span><button class="btn" id="nowBtn">Post now to all selected</button></div>
    </div>
    <div class="stack">
      <div class="card"><div class="card-head"><h3>Preview</h3></div><div class="preview-phone"><div class="screen"><div style="font-weight:700">${esc(STATE.accounts.tiktok?.handle || "@you")}</div><div id="pv">${esc(d.caption) || "Your caption appears here…"}</div></div></div></div>
      <div class="card"><div class="card-head"><h3>Checklist</h3></div><div class="small stack" style="gap:6px" id="checklist"></div></div>
    </div>
  </div>`;
};
PAGES.compose_after = () => {
  const cap = $("#cCaption");
  const upd = () => { $("#pv").textContent = cap.value || "Your caption appears here…"; checklist(); };
  const sel = () => $$(".platform-pick input[value]").filter((i) => i.checked).map((i) => i.value);
  cap.addEventListener("input", upd);
  $("#fitBtn").onclick = (e) => busy(e.currentTarget, async () => {
    if (!cap.value.trim()) return toast("Write your idea first", true);
    const r = await api("/api/ai/fit", { body: { caption: cap.value, platforms: sel() } });
    $("#variants").innerHTML = Object.entries(r.variants).map(([p, t]) => `<div class="variant"><div class="row between"><span class="row">${pdot(p)}<b>${PNAME[p]}</b></span><span class="small muted" data-count="${p}">${t.length} chars</span></div><textarea data-variant="${p}">${esc(t)}</textarea></div>`).join("");
    $$("[data-variant]").forEach((t) => t.addEventListener("input", () => ($(`[data-count="${t.dataset.variant}"]`).textContent = t.value.length + " chars")));
  });
  const payload = (extra) => ({ caption: cap.value, mediaUrl: $("#cMedia").value, link: $("#cLink").value, platforms: sel(), gbp: $("#cGbp").checked,
    variants: Object.fromEntries($$("[data-variant]").map((t) => [t.dataset.variant, t.value])), at: new Date($("#cAt").value).toISOString(), ...extra });
  $("#saveBtn").onclick = (e) => busy(e.currentTarget, async () => {
    if (!cap.value.trim() || !sel().length) return toast("Add a caption and pick at least one platform", true);
    if (composeDraft?.queueId) await api(`/api/queue/${composeDraft.queueId}`, { method: "DELETE" });
    await api("/api/queue", { body: payload({ status: $("#cStatus").value, ideaId: composeDraft?.ideaId }) });
    composeDraft = null; toast("Added to queue"); await refreshState(); go("calendar");
  });
  $("#nowBtn").onclick = (e) => busy(e.currentTarget, async () => {
    if (!cap.value.trim() || !sel().length) return toast("Add a caption and pick at least one platform", true);
    if (!confirm(`Post now to ${sel().map((p) => PNAME[p]).join(", ")}${$("#cGbp").checked ? " + Google Business" : ""}?`)) return;
    if (composeDraft?.queueId) await api(`/api/queue/${composeDraft.queueId}`, { method: "DELETE" });
    const r = await api("/api/queue", { body: payload({ status: "scheduled", publishNow: true, at: new Date().toISOString() }) });
    composeDraft = null; showResults(r); await refreshState();
  });
  function checklist() {
    const c = cap.value; const firstLine = c.split("\n")[0];
    const checks = [[c.length > 0 && firstLine.length <= 90, "Hook in the first line (short, under 90 chars)"], [/\?|comment|save|share|follow|dm|link|visit|call/i.test(c), "Call to action (comment / save / DM / visit)"], [/#\w/.test(c) || $$("[data-variant]").length > 0, "Hashtags (or let AI add them per platform)"], [!!$("#cMedia").value, "Video or photo attached (Instagram, TikTok & YouTube need one)"], [sel().length >= 3, "Posting to 3+ platforms for maximum reach"]];
    $("#checklist").innerHTML = checks.map(([ok, t]) => `<div>${ok ? "✅" : "⬜"} ${t}</div>`).join("");
  }
  $("#cMedia").addEventListener("input", checklist); $$(".platform-pick input").forEach((i) => i.addEventListener("change", checklist));
  upd();
};
function toLocalInput(d) { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); }
function nextBestSlot(o) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; const h = o.bestHour?.hour ?? 19; const target = days.indexOf(o.bestDay?.day ?? "Fri");
  const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(h);
  for (let i = 0; i < 8; i++) { const c = new Date(d.getTime() + i * 86400000); if (c > Date.now() && c.getDay() === target) return c; }
  return new Date(d.getTime() + 86400000);
}
function showResults(item) {
  openModal(`<h2>Publishing results</h2><div class="list" style="margin-top:12px">${Object.entries(item.results || {}).map(([p, r]) => `<div class="item">${pdot(p)}<div class="grow"><b>${PNAME[p]}</b><div class="small ${r.ok ? "" : "bad"}">${esc(r.message)}</div></div>${r.ok ? "✅" : "❌"}</div>`).join("")}</div>
  ${item.results?.tiktok?.handoff ? `<div class="card" style="margin-top:12px"><b>TikTok caption</b> <button class="btn sm" onclick="navigator.clipboard.writeText(${esc(JSON.stringify(item.variants?.tiktok || item.caption))});toast('Copied')">Copy</button><p class="small">${esc(item.variants?.tiktok || item.caption)}</p></div>` : ""}
  ${item.results?.snapchat?.handoff ? `<div class="card" style="margin-top:12px"><b>Snapchat caption</b> <button class="btn sm" onclick="navigator.clipboard.writeText(${esc(JSON.stringify(item.variants?.snapchat || item.caption))});toast('Copied')">Copy</button><p class="small">${esc(item.variants?.snapchat || item.caption)}</p></div>` : ""}`);
}
window.showResults = showResults;

// ---- calendar & queue
PAGES.calendar = async () => {
  const q = await api("/api/queue");
  const m = view.calMonth; const first = new Date(m.getFullYear(), m.getMonth(), 1); const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const cells = []; for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); cells.push(d); }
  const key = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; const today = key(new Date());
  const by = {}; for (const it of q) { const d = new Date(it.at); (by[key(d)] ||= []).push(it); }
  const pending = q.filter((x) => x.status === "pending_approval"); const upcoming = q.filter((x) => ["scheduled", "draft"].includes(x.status)); const done = q.filter((x) => ["published", "failed"].includes(x.status)).reverse();
  return `<div class="page-head"><div><h1>Calendar &amp; queue</h1><p class="muted">Nothing goes public until you approve it. Approved posts publish automatically at their time.</p></div><button class="btn primary" data-goto="compose">+ New post</button></div>
  ${pending.length ? `<div class="card" style="margin-bottom:14px;border-color:#efc3cc"><div class="card-head"><h3>⏳ Waiting for your approval (${pending.length})</h3></div><div class="list">${pending.map(queueItem).join("")}</div></div>` : ""}
  <div class="grid g3">
    <div class="card span2"><div class="card-head"><h3>${m.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3><div class="row"><button class="btn sm" onclick="view.calMonth=new Date(${m.getFullYear()},${m.getMonth() - 1},1);render()">‹</button><button class="btn sm" onclick="view.calMonth=new Date();render()">Today</button><button class="btn sm" onclick="view.calMonth=new Date(${m.getFullYear()},${m.getMonth() + 1},1);render()">›</button></div></div>
      <div class="cal">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="dow">${d}</div>`).join("")}
      ${cells.map((d) => `<div class="day ${d.getMonth() !== m.getMonth() ? "out" : ""} ${key(d) === today ? "today" : ""}"><b>${d.getDate()}</b>${(by[key(d)] || []).map((it) => `<span class="ev ${it.status}" title="${esc(it.caption)}" onclick="editQueue('${it.id}')">${new Date(it.at).toTimeString().slice(0, 5)} ${it.platforms.map((p) => `<span class="dot pf-${p}" style="width:6px;height:6px"></span>`).join("")} ${esc(it.caption.slice(0, 30))}</span>`).join("")}</div>`).join("")}</div>
      <div class="legend" style="margin-top:10px"><span><i class="chip" style="background:var(--sage)">scheduled</i></span><span><i class="chip" style="background:var(--pink)">needs approval</i></span><span><i class="chip">draft</i></span><span><i class="chip" style="background:#dfe9f7">published</i></span></div></div>
    <div class="stack"><div class="card"><div class="card-head"><h3>Up next</h3></div><div class="list">${upcoming.map(queueItem).join("") || `<div class="empty">Queue is empty. <a href="#" data-goto="compose">Plan a post</a></div>`}</div></div>
    <div class="card"><div class="card-head"><h3>Recently published</h3></div><div class="list">${done.slice(0, 8).map(queueItem).join("") || `<div class="empty small">Nothing yet.</div>`}</div></div></div>
  </div>`;
};
function queueItem(it) {
  return `<div class="item"><div class="grow"><div class="row between"><span class="status ${it.status}">${it.status.replace("_", " ")}</span><span class="small muted">${dateStr(it.at)}</span></div>
  <div style="margin:6px 0">${esc(it.caption.slice(0, 140))}</div>${it.campaignId ? `<div class="small muted">🎬 Campaign video · ${esc((it.file || "").split(/[\\/]/).pop())}</div>` : ""}${it.note ? `<div class="small warn">${esc(it.note)}</div>` : ""}<div class="row">${it.platforms.map((p) => pdot(p)).join("")}${it.gbp ? pdot("gbp") : ""}<span class="small muted">${it.platforms.map((p) => PNAME[p]).join(", ")}${it.gbp ? ", Google" : ""}</span></div>
  <div class="row" style="margin-top:8px">${it.status === "pending_approval" ? `<button class="btn sm primary" onclick="qAct('${it.id}','approve')">Approve</button>` : ""}${["draft", "pending_approval", "scheduled", "failed"].includes(it.status) ? `<button class="btn sm" onclick="qAct('${it.id}','publish')">Post now</button><button class="btn sm" onclick="editQueue('${it.id}')">Edit</button>` : `<button class="btn sm" onclick='showResults(${esc(JSON.stringify(it))})'>Results</button>`}<button class="btn sm ghost" onclick="qAct('${it.id}','delete')">Delete</button></div></div></div>`;
}
window.qAct = async (id, act) => {
  try {
    if (act === "delete") { if (!confirm("Delete this post from the queue?")) return; await api(`/api/queue/${id}`, { method: "DELETE" }); }
    else if (act === "publish") { if (!confirm("Publish this now?")) return; const r = await api(`/api/queue/${id}/publish`, { body: {} }); showResults(r); }
    else { await api(`/api/queue/${id}/${act}`, { body: {} }); toast("Approved - it will post at its scheduled time"); }
    await refreshState(); if (act !== "publish") render(); else render();
  } catch (e) { toast(e.message, true); }
};
window.editQueue = async (id) => {
  const it = (await api("/api/queue")).find((x) => x.id === id);
  if (["published", "failed"].includes(it.status)) return showResults(it);
  if (it.campaignId) { view.campaignId = it.campaignId; openRow = it.itemId; return go("campaigns"); }
  composeDraft ={ caption: it.caption, platforms: it.platforms, mediaUrl: it.mediaUrl, gbp: it.gbp, queueId: it.id };
  go("compose");
};

// ---- inbox
PAGES.inbox = async () => {
  const all = await api("/api/comments");
  const list = all.filter((c) => (view.inboxFilter === "all" || (view.inboxFilter === "open" ? c.status === "open" : view.inboxFilter === "done" ? c.status === "done" : c.intent === view.inboxFilter)) && (view.inboxPlatform === "all" || c.platform === view.inboxPlatform));
  const count = (f) => all.filter((c) => f(c)).length;
  const questions = {}; for (const c of all.filter((c) => c.intent === "question")) { const k = c.text.toLowerCase().replace(/[^a-z ]/g, "").trim(); questions[k] = (questions[k] || 0) + 1; }
  const topQ = Object.entries(questions).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `<div class="page-head"><div><h1>Inbox</h1><p class="muted">Every comment from every platform in one place. Like, reply (with AI drafts) and turn questions into content.</p></div>
    <button class="btn pink" id="draftAll">✨ Draft replies for all open</button></div>
  <div class="grid g3">
    <div class="span2 stack">
      <div class="row between"><div class="tabs">${[["open", "Open", (c) => c.status === "open"], ["question", "Questions", (c) => c.intent === "question"], ["complaint", "Complaints", (c) => c.intent === "complaint"], ["request", "Requests", (c) => c.intent === "request"], ["praise", "Praise", (c) => c.intent === "praise"], ["done", "Done", (c) => c.status === "done"], ["all", "All", () => true]].map(([k, l, f]) => `<span class="chip ${view.inboxFilter === k ? "on" : ""}" onclick="view.inboxFilter='${k}';render()">${l} ${count(f)}</span>`).join("")}</div>
      <select onchange="view.inboxPlatform=this.value;render()"><option value="all">All platforms</option>${PLATFORMS.map((p) => `<option value="${p}" ${view.inboxPlatform === p ? "selected" : ""}>${PNAME[p]}</option>`).join("")}</select></div>
      <div class="list">${list.map(commentCard).join("") || `<div class="card empty">Inbox zero 🎉</div>`}</div>
    </div>
    <div class="stack">
      <div class="card"><div class="card-head"><h3>What your audience keeps asking</h3></div>${topQ.map(([q, n]) => `<div class="row between" style="padding:5px 0"><span>"${esc(q)}"</span><span class="chip">${n}×</span></div>`).join("") || `<div class="muted small">No questions yet.</div>`}<p class="small muted">Each repeated question = a video idea. Use “→ Idea” on a comment.</p></div>
      <div class="card"><div class="card-head"><h3>What each platform allows</h3></div>${PLATFORMS.map((p) => { const c = STATE.capabilities[p]; return `<div class="row between small" style="padding:4px 0"><span class="row">${pdot(p)}${PNAME[p]}</span><span>${c.comments ? "💬" : "–"} ${c.reply ? "↩︎" : "–"} ${c.like ? "♥" : "–"}</span></div>`; }).join("")}<p class="small muted">💬 read comments · ↩︎ reply · ♥ like. TikTok &amp; Snapchat don't offer comment APIs. LinkedIn comments need LinkedIn's approval (Community Management API).</p></div>
    </div>
  </div>`;
};
function commentCard(c) {
  const cap = STATE.capabilities[c.platform] || {};
  return `<div class="item" id="c_${c.id}"><span class="dot pf-${c.platform}" style="margin-top:6px"></span><div class="grow">
  <div class="row between"><span><b>${esc(c.author)}</b> <span class="small muted">on ${PNAME[c.platform]} · ${ago(c.at)}</span></span><span class="verdict ${c.intent === "complaint" ? "flop" : c.intent === "praise" ? "top" : "normal"}">${c.intent}</span></div>
  <div style="margin:4px 0">${esc(c.text)}</div><div class="small muted">on “${esc(c.postTitle)}”</div>
  ${c.reply ? `<div class="small" style="margin-top:6px;padding:8px;background:var(--sage);border-radius:8px">↩︎ ${esc(c.reply)}</div>` : ""}
  ${c.status === "open" ? `<div style="margin-top:8px"><textarea rows="2" style="min-height:54px" id="r_${c.id}" placeholder="Write a reply…">${esc(c.draft || "")}</textarea></div>
  <div class="row" style="margin-top:6px"><button class="btn sm primary" onclick="reply('${c.id}', this)" ${cap.reply ? "" : "title='Reply in the platform’s own app'"}>Send reply</button><button class="btn sm pink" onclick="draft('${c.id}', this)">✨ AI draft</button><button class="btn sm" onclick="like('${c.id}', this)" ${c.liked ? "disabled" : ""}>${c.liked ? "♥ Liked" : "♡ Like"}</button><button class="btn sm" onclick="cIdea('${c.id}')">→ Idea</button><button class="btn sm ghost" onclick="cDone('${c.id}')">Mark done</button></div>` : `<div class="row" style="margin-top:6px"><button class="btn sm ghost" onclick="cDone('${c.id}')">Reopen</button></div>`}
  </div></div>`;
}
window.draft = (id, b) => busy(b, async () => { const c = await api(`/api/comments/${id}/draft`, { body: {} }); $(`#r_${id}`).value = c.draft; });
window.reply = (id, b) => busy(b, async () => { const t = $(`#r_${id}`).value.trim(); if (!t) return toast("Write a reply first", true); await api(`/api/comments/${id}/reply`, { body: { text: t } }); toast("Reply sent"); await refreshState(); render(); });
window.like = (id, b) => busy(b, async () => { await api(`/api/comments/${id}/like`, { body: {} }); b.textContent = "♥ Liked"; });
window.cDone = async (id) => { await api(`/api/comments/${id}/done`, { body: {} }); await refreshState(); render(); };
window.cIdea = async (id) => { await api(`/api/comments/${id}/idea`, { body: {} }); toast("Added to Ideas"); };
PAGES.inbox_after = () => { $("#draftAll").onclick = (e) => busy(e.currentTarget, async () => { const a = await api("/api/automations/auto_reply_faq/run", { body: {} }); toast(a.lastResult || "Done"); render(); }); };

// ---- competitors
PAGES.competitors = async () => {
  const [cs, o, ins] = await Promise.all([api("/api/competitors"), api("/api/overview?days=30"), api("/api/competitors/insights")]);
  const myBest = Math.max(...o.byPlatform.map((p) => p.engagement));
  const myFreq = +(o.kpis.posts / 30 * 7).toFixed(1);
  return `<div class="page-head"><div><h1>Competitors</h1><p class="muted">Watch pages that are winning in your niche, see what blew up, and get a plan to do it better.</p></div>
  <div class="row"><button class="btn" id="scanBtn">↻ Scan now</button><button class="btn primary" id="addCmp">+ Add competitor</button></div></div>
  ${STATE.status.apify ? "" : `<div class="card small" style="margin-bottom:14px;background:var(--sand)">${sampling() ? "Showing <b>sample competitors</b>. " : ""}Add your real competitors' handles below and an Apify token under Settings &amp; accounts - the app then pulls their public posts every day (followers, views, posting times, posts that blew up).</div>`}
  <div class="card"><div class="card-head"><h3>You vs them</h3></div><div style="overflow-x:auto"><table><thead><tr><th>Page</th><th>Platforms</th><th class="num">Followers</th><th class="num">Avg views</th><th class="num">Engagement</th><th class="num">Posts / week</th><th>Posts at</th><th>Winning formats</th><th></th></tr></thead><tbody>
  <tr style="background:var(--sage)"><td><b>You (${esc(STATE.brand.name)})</b></td><td>${PLATFORMS.map(pdot).join(" ")}</td><td class="num">${fmt(o.kpis.followers)}</td><td class="num">${fmt(o.kpis.views / Math.max(1, o.kpis.posts))}</td><td class="num">${myBest}%</td><td class="num">${myFreq}</td><td>${o.bestHour ? o.bestHour.hour + ":00" : "–"}</td><td>${esc(o.formats[0]?.format || "–")}</td><td></td></tr>
  ${cs.map((c) => { const f = Object.values(c.followers).reduce((s, x) => s + x, 0); const v = Object.values(c.avgViews); return `<tr><td><b>${esc(c.name)}</b><div class="small muted">${Object.entries(c.handles).map(([p, h]) => `${PNAME[p]} ${esc(h)}`).join(" · ")}</div><div class="small muted">${c.lastScanned ? "scanned " + ago(c.lastScanned) : "not scanned yet"}${c.source === "demo" ? " · sample" : ""}</div></td><td>${Object.keys(c.handles).map(pdot).join(" ")}</td><td class="num">${fmt(f)}</td><td class="num">${fmt(v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0)}</td><td class="num ${c.engagement > myBest ? "bad" : "good"}"><b>${c.engagement}%</b></td><td class="num ${c.postsPerWeek > myFreq ? "bad" : "good"}">${c.postsPerWeek}</td><td>${esc(c.postingTimes.join(", "))}</td><td class="small">${esc(c.bestFormats.join(", "))}</td><td><button class="btn sm ghost" onclick="delCmp('${c.id}')">✕</button></td></tr>`; }).join("")}
  </tbody></table></div><p class="small muted">Red = they beat you on that number. Green = you're ahead.</p></div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><div class="card-head"><h3>🚀 Their posts that blew up</h3></div><div class="list">${cs.flatMap((c) => (c.blewUp?.length ? c.blewUp : c.topPosts).slice(0, 3).map((p) => ({ ...p, who: c.name }))).sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 8).map((p) => `<div class="item">${pdot(p.platform)}<div class="grow"><div class="title">${esc(p.title || "(no caption)")}</div><div class="small muted">${esc(p.who)} · ${PNAME[p.platform]} · ${fmt(p.views)} views · ${fmt(p.likes)} likes${p.publishedAt ? " · " + ago(p.publishedAt) : ""}${p.url ? ` · <a href="${esc(p.url)}" target="_blank" rel="noopener">open ↗</a>` : ""}</div></div><button class="btn sm" onclick='stealFormat(${esc(JSON.stringify(p.title || ""))}, ${esc(JSON.stringify(p.who))})'>My version →</button></div>`).join("") || `<div class="empty">Scan to see their top posts.</div>`}</div></div>
    <div class="card"><div class="card-head"><h3>How to beat them</h3><button class="btn sm pink" id="insBtn">✨ ${ins ? "Refresh" : "Analyse"}</button></div><div class="md" id="insights">${ins ? md(ins.text) + `<p class="small muted">Updated ${ago(ins.at)}</p>` : `<p class="muted">Click Analyse - compares your numbers with every competitor and gives you a plan + 5 post ideas for this week.</p>`}</div></div>
  </div>`;
};
PAGES.competitors_after = () => {
  $("#insBtn").onclick = (e) => busy(e.currentTarget, async () => { const r = await api("/api/competitors/insights", { body: {} }); $("#insights").innerHTML = md(r.text); });
  $("#scanBtn").onclick = (e) => busy(e.currentTarget, async () => { const r = await api("/api/competitors/scan", { body: {} }); toast(r.skipped ? "Add APIFY_TOKEN to scan live competitor data" : "Competitors updated"); render(); });
  $("#addCmp").onclick = () => openModal(`<h2>Add a competitor</h2><p class="muted small">A page in your niche that's doing well. Add the handles you know.</p><div class="stack" style="margin-top:12px"><label>Name<input id="nName" placeholder="e.g. Kofi's Kitchen"></label>${PLATFORMS.map((p) => `<label>${PNAME[p]} handle<input data-h="${p}" placeholder="@handle"></label>`).join("")}<button class="btn primary" id="nSave">Add competitor</button></div>`) || ($("#nSave").onclick = async () => { const handles = Object.fromEntries($$("[data-h]").filter((i) => i.value.trim()).map((i) => [i.dataset.h, i.value.trim()])); if (!$("#nName").value || !Object.keys(handles).length) return toast("Add a name and at least one handle", true); await api("/api/competitors", { body: { name: $("#nName").value, handles } }); closeModal(); toast("Added - click Scan now to pull their posts"); render(); });
};
window.delCmp = async (id) => { if (!confirm("Remove this competitor?")) return; await api(`/api/competitors/${id}`, { method: "DELETE" }); render(); };
window.stealFormat = async (title, who) => { await api("/api/ideas", { body: { title: `My better version of: ${title}`, notes: `Inspired by ${who}'s post that blew up. Copy the format & hook, not the content - add your own angle.`, stage: "idea", priority: "high", platforms: ["tiktok", "instagram"] } }); toast("Added to Ideas"); };

// ---- ideas & trends
const STAGES = [["idea", "Ideas"], ["research", "Research"], ["develop", "Develop / script"], ["film", "Film & edit"], ["scheduled", "Scheduled"]];
PAGES.ideas = async () => {
  const [ideas, trends] = await Promise.all([api("/api/ideas"), api("/api/trends")]);
  return `<div class="page-head"><div><h1>Ideas &amp; trends</h1><p class="muted">Your content pipeline - from idea to scheduled - plus the hashtags and topics trending in your niche.</p></div>
  <div class="row"><button class="btn pink" id="genIdeas">✨ Generate ideas</button><button class="btn primary" id="addIdea">+ Idea</button></div></div>
  <div class="kanban">${STAGES.map(([k, l]) => { const items = ideas.filter((i) => i.stage === k); return `<div class="col"><h4>${l}<span>${items.length}</span></h4>${items.map((i) => `<div class="idea pri-${i.priority}"><div class="t">${esc(i.title)}</div>${i.notes ? `<div class="small muted">${esc(i.notes)}</div>` : ""}<div class="row" style="margin-top:6px">${(i.platforms || []).map(pdot).join("")}</div><div class="row" style="margin-top:8px;gap:4px">${k !== "idea" ? `<button class="btn sm" onclick="moveIdea('${i.id}',-1)">‹</button>` : ""}${k !== "scheduled" ? `<button class="btn sm" onclick="moveIdea('${i.id}',1)">›</button>` : ""}<button class="btn sm" onclick='ideaToPost(${esc(JSON.stringify(i))})'>Create post</button><button class="btn sm ghost" onclick="delIdea('${i.id}')">✕</button></div></div>`).join("")}</div>`; }).join("")}</div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><div class="card-head"><h3>Hashtags &amp; topics tracked</h3><button class="btn sm" id="addTag">+ Track</button></div>
      <table><thead><tr><th>Tag</th><th>Platform</th><th class="num">Posts</th><th class="num">Growth</th><th></th></tr></thead><tbody>${trends.map((t) => `<tr><td><b>${esc(t.tag)}</b><div class="small muted">${esc(t.note)}</div></td><td>${pdot(t.platform)} ${PNAME[t.platform]}</td><td class="num">${t.posts ? fmt(t.posts) : "–"}</td><td class="num ${t.growth > 15 ? "good" : ""}">${t.growth ? "+" + t.growth + "%" : "–"}</td><td><button class="btn sm ghost" onclick="delTag('${encodeURIComponent(t.tag)}')">✕</button></td></tr>`).join("")}</tbody></table></div>
    <div class="card"><div class="card-head"><h3>Where ideas come from</h3></div><div class="stack small">
      <div>💬 <b>Your comments</b> - repeated questions become videos (Inbox → “→ Idea”).</div>
      <div>🔥 <b>Your tops</b> - every top post deserves a part 2 (Overview → Re-share).</div>
      <div>🚀 <b>Competitors</b> - posts that blew up, remade your way (Competitors → “My version”).</div>
      <div>#️⃣ <b>Trends</b> - hashtags growing fast in your niche (left).</div>
      <div class="muted">“Generate ideas” combines all four ${STATE.status.ai ? "with Claude" : "(add ANTHROPIC_API_KEY for smarter ideas)"}.</div></div></div>
  </div>`;
};
PAGES.ideas_after = () => {
  $("#genIdeas").onclick = (e) => busy(e.currentTarget, async () => { const r = await api("/api/ideas/generate", { body: {} }); toast(`${r.length} ideas added`); render(); });
  $("#addIdea").onclick = () => { openModal(`<h2>New idea</h2><div class="stack" style="margin-top:12px"><label>Hook / title<input id="iT"></label><label>Notes<textarea id="iN"></textarea></label><label>Priority<select id="iP"><option>high</option><option selected>medium</option><option>low</option></select></label><div class="platform-pick">${PLATFORMS.map((p) => `<label><input type="checkbox" value="${p}">${pdot(p)}${PNAME[p]}</label>`).join("")}</div><button class="btn primary" id="iS">Save</button></div>`); $("#iS").onclick = async () => { await api("/api/ideas", { body: { title: $("#iT").value, notes: $("#iN").value, priority: $("#iP").value, platforms: $$("#modal .platform-pick input").filter((i) => i.checked).map((i) => i.value) } }); closeModal(); render(); }; };
  $("#addTag").onclick = () => { openModal(`<h2>Track a hashtag or topic</h2><div class="stack" style="margin-top:12px"><label>Hashtag<input id="tT" placeholder="#yourniche"></label><label>Platform<select id="tP">${PLATFORMS.map((p) => `<option value="${p}">${PNAME[p]}</option>`).join("")}</select></label><label>Note<input id="tN"></label><button class="btn primary" id="tS">Track</button></div>`); $("#tS").onclick = async () => { await api("/api/trends", { body: { tag: $("#tT").value, platform: $("#tP").value, note: $("#tN").value } }); closeModal(); render(); }; };
};
window.moveIdea = async (id, dir) => { const ideas = await api("/api/ideas"); const i = ideas.find((x) => x.id === id); const idx = STAGES.findIndex(([k]) => k === i.stage); await api(`/api/ideas/${id}`, { method: "PUT", body: { stage: STAGES[Math.max(0, Math.min(4, idx + dir))][0] } }); render(); };
window.delIdea = async (id) => { await api(`/api/ideas/${id}`, { method: "DELETE" }); render(); };
window.delTag = async (t) => { await api(`/api/trends/${t}`, { method: "DELETE" }); render(); };
window.ideaToPost = (i) => { composeDraft = { caption: i.title + (i.notes ? "\n\n" + i.notes : ""), platforms: i.platforms?.length ? i.platforms : ["tiktok", "instagram"], ideaId: i.id }; go("compose"); };

// ---- google business
PAGES.gbp = async () => {
  const g = await api("/api/gbp"); const p = g.profile;
  const avg = g.reviews.length ? (g.reviews.reduce((s, r) => s + r.rating, 0) / g.reviews.length).toFixed(1) : "–";
  const lastPost = g.posts[0]; const stale = !lastPost || Date.now() - new Date(lastPost.at) > 7 * 86400000;
  return `<div class="page-head"><div><h1>Google Business Profile</h1><p class="muted">Keep your Google listing fresh automatically - posts, offers and review replies. ${STATE.status.gbp ? "Connected live." : sampling() ? "Showing samples - connect in Settings." : "Not connected yet: nothing is posted there until you connect it in Settings."}</p></div></div>
  <div class="grid g5">
    <div class="kpi pink"><div class="lbl">Searches</div><div class="val">${fmt(g.insights.searches)}</div></div>
    <div class="kpi sage"><div class="lbl">Map views</div><div class="val">${fmt(g.insights.mapViews)}</div></div>
    <div class="kpi sand"><div class="lbl">Calls</div><div class="val">${fmt(g.insights.calls)}</div></div>
    <div class="kpi plain"><div class="lbl">Directions</div><div class="val">${fmt(g.insights.directions)}</div></div>
    <div class="kpi plain"><div class="lbl">Rating</div><div class="val">${avg} <span class="stars" style="font-size:18px">★</span></div><span class="delta muted">${g.reviews.length} reviews</span></div>
  </div>
  <div class="grid g3" style="margin-top:14px">
    <div class="card span2 stack"><div class="card-head"><h3>Post an update</h3>${stale ? `<span class="chip" style="background:var(--pink)">Last post ${lastPost ? ago(lastPost.at) : "never"} - post now</span>` : `<span class="chip" style="background:var(--sage)">Fresh · ${ago(lastPost.at)}</span>`}</div>
      <div class="grid g3"><label>Type<select id="gType"><option value="WHATS_NEW">What's new</option><option value="OFFER">Offer</option><option value="EVENT">Event</option></select></label><label class="span2">Photo URL (optional)<input id="gMedia" placeholder="https://…/photo.jpg"></label></div>
      <label>Update text<textarea id="gText" placeholder="What's new at your business this week?"></textarea></label>
      <div class="row"><button class="btn pink" id="gWrite">✨ Write it for me</button><label style="flex-direction:row;align-items:center;flex:1">Button link<input id="gCta" placeholder="https://… (Learn more)" style="flex:1"></label><button class="btn primary" id="gPost">Post to Google</button></div>
      <div class="small muted">Automation “Keep Google Business updated” also mirrors your social posts here (max one per day) and posts weekly if you go quiet.</div>
    </div>
    <div class="card"><div class="card-head"><h3>Profile health</h3><b>${p.completeness}%</b></div><div class="bar"><i style="width:${p.completeness}%"></i></div><div class="stack small" style="margin-top:12px;gap:6px">${p.missing.map((m) => `<div>⬜ ${esc(m)}</div>`).join("")}</div><p class="small muted">Complete profiles get up to 7x more clicks. Fix these in Google Business directly.</p></div>
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><div class="card-head"><h3>Reviews</h3><button class="btn sm pink" id="draftRev">✨ Draft all replies</button></div><div class="list">${g.reviews.map((r) => `<div class="item"><div class="grow"><div class="row between"><b>${esc(r.author)}</b><span class="stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span></div><div style="margin:4px 0">${esc(r.text)}</div><div class="small muted">${ago(r.at)}</div>
      ${r.reply ? `<div class="small" style="margin-top:6px;padding:8px;background:var(--sage);border-radius:8px">↩︎ ${esc(r.reply)}</div>` : `<textarea rows="2" style="min-height:54px;margin-top:6px" id="rv_${r.id}" placeholder="Reply…">${esc(r.draft || "")}</textarea><div class="row" style="margin-top:6px"><button class="btn sm primary" onclick="revReply('${r.id}',this)">Reply</button><button class="btn sm pink" onclick="revDraft('${r.id}',this)">✨ Draft</button></div>`}</div></div>`).join("")}</div></div>
    <div class="card"><div class="card-head"><h3>Recent Google posts</h3></div><div class="list">${g.posts.map((x) => `<div class="item">${pdot("gbp")}<div class="grow"><div class="row between"><span class="chip">${x.type.replace("_", " ").toLowerCase()}</span><span class="small muted">${ago(x.at)}</span></div><div style="margin-top:6px">${esc(x.summary)}</div><div class="small muted">${x.views ? fmt(x.views) + " views · " + x.clicks + " clicks · " : ""}${esc(x.status)}</div></div></div>`).join("")}</div></div>
  </div>`;
};
PAGES.gbp_after = () => {
  $("#gWrite").onclick = (e) => busy(e.currentTarget, async () => { const r = await api("/api/gbp/write", { body: { prompt: $("#gText").value || "this week's news" } }); $("#gText").value = r.text; });
  $("#gPost").onclick = (e) => busy(e.currentTarget, async () => { if (!$("#gText").value.trim()) return toast("Write the update first", true); await api("/api/gbp/posts", { body: { summary: $("#gText").value, type: $("#gType").value, mediaUrl: $("#gMedia").value, ctaUrl: $("#gCta").value } }); toast("Posted to Google Business"); render(); });
  $("#draftRev").onclick = (e) => busy(e.currentTarget, async () => { await api("/api/automations/review_reply/run", { body: {} }); render(); });
};
window.revDraft = (id, b) => busy(b, async () => { const r = await api(`/api/gbp/reviews/${id}/draft`, { body: {} }); $(`#rv_${id}`).value = r.draft; });
window.revReply = (id, b) => busy(b, async () => { const t = $(`#rv_${id}`).value.trim(); if (!t) return toast("Write a reply first", true); await api(`/api/gbp/reviews/${id}/reply`, { body: { text: t } }); toast("Reply posted"); await refreshState(); render(); });

// ---- automations
PAGES.automations = async () => {
  const [autos, act] = await Promise.all([api("/api/automations"), api("/api/activity")]);
  return `<div class="page-head"><div><h1>Automations</h1><p class="muted">Your one-person social media team. Turn on what you want running in the background while the app is open.</p></div></div>
  <div class="grid g3"><div class="span2 list">${autos.map((a) => `<div class="item"><label class="switch"><input type="checkbox" ${a.enabled ? "checked" : ""} onchange="toggleAuto('${a.key}',this.checked)"><span></span></label><div class="grow"><div class="title">${esc(a.name)}</div><div class="small muted">${esc(a.desc)}</div><div class="small" style="margin-top:4px">${a.lastRun ? `Last run ${ago(a.lastRun)} · ${esc(/object Object/.test(a.lastResult || "") ? "done" : a.lastResult || "")}` : "Not run yet"}${a.lastError ? ` · <span class="bad">${esc(a.lastError)}</span>` : ""}</div></div><button class="btn sm" onclick="runAuto('${a.key}',this)">Run now</button></div>`).join("")}</div>
  <div class="card"><div class="card-head"><h3>Activity log</h3></div><div class="stack small" style="gap:8px;max-height:640px;overflow:auto">${act.map((x) => `<div><span class="muted">${ago(x.at)}</span> · ${esc(x.message)}</div>`).join("")}</div></div></div>`;
};
window.toggleAuto = async (k, on) => { await api(`/api/automations/${k}`, { method: "PUT", body: { enabled: on } }); toast(on ? "Turned on" : "Turned off"); };
window.runAuto = (k, b) => busy(b, async () => { const a = await api(`/api/automations/${k}/run`, { body: {} }); toast(`${a.name}: ${a.lastError || a.lastResult}`, !!a.lastError); render(); });

// ---- reports
PAGES.reports = async () => {
  const r = await api("/api/reports");
  return `<div class="page-head"><div><h1>Reports</h1><p class="muted">Weekly summary of tops &amp; flops and what to do next. Generated every Monday automatically.</p></div><button class="btn primary" id="genRep">Generate report now</button></div>
  <div class="stack">${r.map((x) => `<div class="card"><div class="card-head"><h3>${esc(x.title)}</h3><span class="small muted">${ago(x.at)}</span></div><div class="md">${md(x.body)}</div></div>`).join("") || `<div class="card empty">No reports yet - click “Generate report now”.</div>`}</div>`;
};
PAGES.reports_after = () => { $("#genRep").onclick = (e) => busy(e.currentTarget, async () => { await api("/api/reports/generate", { body: {} }); render(); }); };

// ---- settings
PAGES.settings = async () => {
  const b = STATE.brand;
  const C = await api("/api/connections");
  const prov = C.providers;
  const card = (k) => {
    const P = prov[k];
    const dots = P.platforms.map((x) => `<span class="dot pf-${x}" style="width:12px;height:12px"></span>`).join("");
    const ready = P.clientId && P.hasSecret;
    const exp = P.expires ? `<div class="small ${P.needsReconnectSoon ? "bad" : "muted"}">Access ${P.needsReconnectSoon ? "runs out" : "renews"} ${new Date(P.expires).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}${P.needsReconnectSoon ? " - click Reconnect" : ""}</div>` : "";
    const pages = k === "meta" && P.pages?.length > 1 ? `<label>Facebook Page to manage<select data-metapage>${P.pages.map((pg) => `<option value="${pg.id}" ${pg.selected ? "selected" : ""}>${esc(pg.name)}${pg.igUsername ? " + @" + esc(pg.igUsername) : ""}</option>`).join("")}</select></label>` : "";
    return `<div class="card stack" style="gap:10px">
      <div class="row between"><div class="row">${dots}<h3>${esc(P.name)}</h3></div><span class="chip ${P.connected && !P.problem ? "on" : ""}">${P.problem ? "Needs you" : P.connected ? "Connected" : ready ? "Ready to connect" : "Needs setup"}</span></div>
      ${P.connected ? `<div><b>${esc(P.account || "Connected")}</b>${P.extra ? `<div class="small muted">${esc(P.extra)}</div>` : ""}${P.problem ? `<div class="small bad"><b>Not working:</b> ${esc(P.problem)}</div>` : exp}</div>` : `<div class="small muted">${STUDIO ? "Not connected. Connecting is done on the studio PC." : ready ? "Click Connect and log in on the platform's own page." : "One-time setup: create a free developer app, then paste its two codes below."}</div>`}
      ${pages}
      ${k === "tiktok" && !P.connected && !STUDIO && STATE.client.own ? `<div class="stack" style="gap:6px;padding:12px;background:var(--sage);border-radius:10px"><div class="small"><b>Easiest:</b> your studio app is already logged in to TikTok. Use that login here: no developer app, no codes.</div><button class="btn primary" id="ttStudio">Use the studio app's TikTok</button></div><div class="small muted">Or set up a TikTok app of your own:</div>` : ""}
      <div class="row">
        <button class="btn ${P.connected ? "" : "primary"}" data-connect="${k}" ${ready || STUDIO ? "" : "disabled title='Set up the app first'"}>${P.connected ? "Reconnect" : "Connect " + esc(P.name.split(" ")[0])}</button>
        ${P.connected ? `<button class="btn ghost" data-disconnect="${k}">Disconnect</button>` : ""}
        ${STUDIO ? "" : `<button class="btn ghost" data-toggle="setup_${k}">${ready ? "App details" : "Set up app"} ▾</button>`}
      </div>
      <div id="setup_${k}" class="stack" style="gap:10px;${ready || STUDIO || P.connected || (k === "tiktok" && STATE.client.own) ? "display:none" : ""}">
        <ol class="small" style="margin:0;padding-left:18px;line-height:1.6">${P.steps.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
        <a class="small" href="${esc(P.portal)}" target="_blank" rel="noopener">Open the developer site ↗</a>
        <label>Redirect URL (paste this into the developer site)<div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(P.redirectUri)}" style="flex:1"><button class="btn sm" data-copy="${esc(P.redirectUri)}">Copy</button></div></label>
        <div class="grid g2"><label>${esc(P.idLabel)}<input data-cid="${k}" value="${esc(P.clientId)}" autocomplete="off"></label>
        <label>${esc(P.secretLabel)}<input type="password" data-csec="${k}" placeholder="${P.hasSecret ? "saved - type to replace" : ""}" autocomplete="new-password"></label></div>
        ${k === "meta" ? `<label>Configuration ID (Facebook Login for Business → Configurations; needed for Business-type apps)<input data-ccfg="${k}" value="${esc(P.configId || "")}" autocomplete="off"></label>` : ""}
        <button class="btn primary" data-saveapp="${k}">Save app details</button>
      </div>
    </div>`;
  };
  return `<div class="page-head"><div><h1>Settings &amp; accounts</h1><p class="muted">Connect each platform once. You log in on the platform's own page - your passwords never touch this app, and access keys stay on this computer.</p></div></div>
  <div class="grid g2">${["meta", "google", "tiktok", "linkedin"].map(card).join("")}
    <div class="card stack" style="gap:10px"><div class="row between"><div class="row"><span class="dot pf-snapchat" style="width:12px;height:12px"></span><h3>Snapchat</h3></div><span class="chip">Phone hand-off</span></div>
      <div class="small muted">Snapchat's posting API is invite-only. The app prepares each Snap (caption + video) and you post it from your phone. Apply for the Public Profile API at developers.snap.com - once approved, add the keys in .env.</div></div>
    <div class="card stack" style="gap:10px"><h3>AI &amp; research</h3>
      ${STATE.status.ai && !C.keys.anthropic ? `<div class="small good"><b>AI is on</b>, with the key saved in the jOsei Studio app. Nothing to fill in here.</div>` : ""}
      ${STUDIO ? `<div class="small muted">${STATE.status.ai ? "" : "No AI key yet: add it in the studio app under Settings → AI key. "}The Apify token (competitor tracking) is entered on the studio PC.${C.keys.apify ? " It is saved." : ""}</div><div hidden>` : ""}
      <label>Claude API key (smart captions, replies, plans) ${C.keys.anthropic ? `<span class="chip on" style="align-self:flex-start">saved</span>` : ""}<input type="password" id="kAnthropic" placeholder="${C.keys.anthropic ? "saved - type to replace" : "sk-ant-…  from console.anthropic.com"}" autocomplete="new-password"></label>
      <label>Apify token (competitor tracking) ${C.keys.apify ? `<span class="chip on" style="align-self:flex-start">saved</span>` : ""}<input type="password" id="kApify" placeholder="${C.keys.apify ? "saved - type to replace" : "from console.apify.com → Settings → Integrations"}" autocomplete="new-password"></label>
      <div class="row"><button class="btn primary" id="kSave">Save keys</button>${C.keys.anthropic || C.keys.apify ? `<button class="btn ghost" id="kClear">Remove keys</button>` : ""}</div>
      <details class="small"><summary>Public address (needed for TikTok)</summary><p class="muted">TikTok only accepts https redirect addresses, so it can't log in to “localhost”. Host the app online (e.g. Render or Railway) or use a tunnel such as Cloudflare Tunnel, then enter its https address here and update the Redirect URLs.</p><div class="row" style="flex-wrap:nowrap"><input id="kPublic" value="${esc(C.publicUrl)}" style="flex:1"><button class="btn sm" id="kPublicSave">Save</button></div></details>${STUDIO ? "</div>" : ""}
    </div>
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card stack"><h3>Your brand</h3>
      <label>Brand / business name<input id="sName" value="${esc(b.name)}"></label>
      <div class="grid g2"><label>Niche<input id="sNiche" value="${esc(b.niche)}" placeholder="e.g. fashion, food, beauty, events"></label><label>Location<input id="sLoc" value="${esc(b.location)}"></label></div>
      <label>Brand voice<textarea id="sVoice">${esc(b.voice)}</textarea></label>
      <label>Goals<input id="sGoals" value="${esc(b.goals)}"></label>
      <label>FAQ &amp; facts (AI uses these to answer comments - hours, bookings, coverage…)<textarea id="sFaq" rows="5">${esc(b.faq)}</textarea></label>
      <div class="grid g2">${PLATFORMS.map((p) => `<label><span class="row between">${PNAME[p]} handle${b.links?.[p] ? `<a class="small" href="${esc(b.links[p])}" target="_blank" rel="noopener">open page ↗</a>` : ""}</span><input data-handle="${p}" value="${esc(STATE.accounts[p]?.handle || "")}"></label>`).join("")}</div>
      <button class="btn primary" id="sSave">Save brand</button>
    </div>
    <div class="stack">
      <div class="card stack"><h3>What each platform allows</h3>${[...PLATFORMS, "gbp"].map((p) => `<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="dot pf-${p}" style="margin-top:5px"></span><div class="small"><b>${PNAME[p]}</b> <span class="muted">${esc(STATE.capabilities[p].notes)}</span></div></div>`).join("")}</div>
      ${sampling() ? `<div class="card stack"><h3>Sample data</h3><p class="small muted">Platforms that aren't connected show made-up numbers, and posts to them are only pretended. Remove the samples to use this for real: your real posts, comments and followers stay, and a copy of everything from before is kept on the studio PC.</p><button class="btn primary" id="sClear">Remove the sample data</button></div>` : ""}
      ${STUDIO ? "" : `<div class="card stack"><h3>jOsei Studio app</h3><div id="stLink" class="stack" style="gap:10px"><span class="spin"></span></div></div>`}
    </div>
  </div>`;
};
PAGES.settings_after = () => {
  $("#sSave").onclick = (e) => busy(e.currentTarget, async () => { await api("/api/brand", { method: "PUT", body: { name: $("#sName").value, niche: $("#sNiche").value, location: $("#sLoc").value, voice: $("#sVoice").value, goals: $("#sGoals").value, faq: $("#sFaq").value, handles: Object.fromEntries($$("[data-handle]").map((i) => [i.dataset.handle, i.value])) } }); await refreshState(); toast("Saved"); });
  if ($("#sClear")) $("#sClear").onclick = (e) => { if (!confirm("Remove all sample posts, comments, competitors, ideas and planned posts?\n\nYour real ones stay.")) return; busy(e.currentTarget, async () => { await api("/api/demo/clear", { body: {} }); await refreshState(); toast("The sample data is gone"); render(); }); };
  if ($("#stLink")) studioCard();
  $$("[data-toggle]").forEach((b) => (b.onclick = () => { const el = $("#" + b.dataset.toggle); el.style.display = el.style.display === "none" ? "" : "none"; }));
  $$("[data-copy]").forEach((b) => (b.onclick = () => { navigator.clipboard.writeText(b.dataset.copy); toast("Copied"); }));
  $$("[data-saveapp]").forEach((b) => (b.onclick = () => busy(b, async () => {
    const k = b.dataset.saveapp; const id = $(`[data-cid="${k}"]`).value.trim(); const sec = $(`[data-csec="${k}"]`).value.trim();
    if (!id) return toast("Paste the app ID first", true);
    const cfg = $(`[data-ccfg="${k}"]`); await api(`/api/connections/${k}/app`, { method: "PUT", body: { clientId: id, clientSecret: sec, ...(cfg ? { configId: cfg.value.trim() } : {}) } }); toast("Saved - now click Connect"); render();
  })));
  $$("[data-connect]").forEach((b) => (b.onclick = () => { if (STUDIO) return pcOnly("Logging in to a platform"); location.href = `/oauth/${b.dataset.connect}/start`; }));
  if ($("#ttStudio")) $("#ttStudio").onclick = (e) => busy(e.currentTarget, async () => { const r = await api("/api/connections/tiktok/studio", { body: {} }); await refreshState(); toast(r.message); render(); });
  if (STUDIO) $$("[data-pconly]").forEach((b) => (b.onclick = () => pcOnly("This")));
  $$("[data-disconnect]").forEach((b) => (b.onclick = async () => { if (STUDIO) return pcOnly("Disconnecting an account"); if (!confirm("Disconnect this account? The app will stop posting and syncing there until you connect again.")) return; await api(`/api/connections/${b.dataset.disconnect}/disconnect`, { body: {} }); await refreshState(); toast("Disconnected"); render(); }));
  $$("[data-metapage]").forEach((s) => (s.onchange = async () => { await api("/api/connections/meta/page", { body: { pageId: s.value } }); await refreshState(); toast("Page changed"); render(); }));
  $("#kSave").onclick = (e) => busy(e.currentTarget, async () => {
    const body = {}; if ($("#kAnthropic").value.trim()) body.anthropic = $("#kAnthropic").value.trim(); if ($("#kApify").value.trim()) body.apify = $("#kApify").value.trim();
    if (!Object.keys(body).length) return toast("Paste a key first", true);
    await api("/api/connections/keys", { method: "PUT", body }); await refreshState(); toast("Keys saved"); render();
  });
  if ($("#kClear")) $("#kClear").onclick = async () => { if (!confirm("Remove the Claude and Apify keys from this app?")) return; await api("/api/connections/keys", { method: "PUT", body: { anthropic: "", apify: "" } }); await refreshState(); toast("Keys removed"); render(); };
  $("#kPublicSave").onclick = async () => { await api("/api/connections/keys", { method: "PUT", body: { publicUrl: $("#kPublic").value.trim() } }); toast("Saved - update the Redirect URLs on each developer site"); render(); };
};

window.exportPosts = (p, b) => busy(b, async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(await api(`/api/posts?platform=${p}`), null, 2)], { type: "application/json" })); a.download = "posts.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
function pcOnly(what) { openModal(`<h2>On the studio PC</h2><p>${esc(what)} is done on the studio PC, so your logins never leave it.</p><p>On that PC, open this address and press the same button there:</p><p><a class="btn primary" href="http://localhost:4321/?page=settings" target="_blank" rel="noopener">localhost:4321 → Settings &amp; accounts</a></p><p class="small muted">The button only works if you are at the studio PC now.</p>`); }
async function studioCard() {
  const box = $("#stLink"), s = await api("/api/studio-link").catch(() => null); if (!box || !s) return;
  box.innerHTML = s.linked ? `<div><span class="chip ${s.online ? "on" : ""}">${s.online ? "Connected" : "Connecting…"}</span></div><div class="small muted">${s.note ? esc(s.note) : "These screens also open in the studio app under Marketing → Command Center, on your phone too."}</div><button class="btn ghost" id="stOff">Disconnect</button>`
    : `${s.note ? `<div class="small bad">${esc(s.note)}</div>` : ""}<div class="small muted">In the studio app open Marketing → Command Center, press “Connect the studio PC” and paste the code here.</div><input id="stCode" autocomplete="off" placeholder="sc-…"><button class="btn primary" id="stOn">Connect</button>`;
  if ($("#stOn")) $("#stOn").onclick = (e) => busy(e.currentTarget, async () => { await api("/api/studio-link", { body: { code: $("#stCode").value.trim() } }); toast("Connected to the studio app"); await refreshState(); render(); });
  if ($("#stOff")) $("#stOff").onclick = async () => { if (!confirm("Disconnect from the studio app?")) return; await api("/api/studio-link", { method: "DELETE" }); await refreshState(); render(); };
}

// ---- search
PAGES.search = async () => {
  const q = (view.search || "").toLowerCase();
  const [posts, comments, ideas] = await Promise.all([api("/api/posts"), api("/api/comments"), api("/api/ideas")]);
  const m = (s) => String(s || "").toLowerCase().includes(q);
  const P = posts.filter((p) => m(p.title)), C = comments.filter((c) => m(c.text) || m(c.author)), I = ideas.filter((i) => m(i.title) || m(i.notes));
  return `<div class="page-head"><div><h1>Search: “${esc(view.search)}”</h1></div></div><div class="grid g3">
  <div class="card"><h3>Posts (${P.length})</h3><div class="list" style="margin-top:10px">${P.slice(0, 20).map((p) => postRow(p)).join("")}</div></div>
  <div class="card"><h3>Comments (${C.length})</h3><div class="list" style="margin-top:10px">${C.slice(0, 20).map((c) => `<div class="item">${pdot(c.platform)}<div><b>${esc(c.author)}</b>: ${esc(c.text)}</div></div>`).join("")}</div></div>
  <div class="card"><h3>Ideas (${I.length})</h3><div class="list" style="margin-top:10px">${I.map((i) => `<div class="item"><div>${esc(i.title)}</div></div>`).join("")}</div></div></div>`;
};

// boot
// Coming back from a platform's login page: /?page=settings&connected=… or &connect_error=…
(() => {
  const q = new URLSearchParams(location.search);
  if (q.get("page")) view.page = q.get("page");
  if (q.get("connected")) setTimeout(() => toast("✅ " + q.get("connected")), 600);
  if (q.get("connect_error")) setTimeout(() => toast("Couldn't connect: " + q.get("connect_error"), true), 600);
  if (location.search) history.replaceState(null, "", location.pathname);
  $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.page === view.page));
})();
render();
setInterval(() => { if (!document.hidden) refreshState().catch(() => {}); }, 60000);
