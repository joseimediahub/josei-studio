// Campaigns screen: post a whole folder of finished videos to every platform, or watch a drop folder.
// Uses the helpers from app.js ($, esc, api, toast, openModal, busy, pdot, PNAME, dateStr, ago, fmt, view, PAGES).
const CP = ["tiktok", "facebook", "instagram", "youtube", "linkedin"];
const KIND = { main: "Main video", trailer: "Trailer", reel: "Reel", bts: "Behind the scenes" };
let CAMP = null;          // the campaign open on screen
let openRow = null;       // the video row that is expanded

const STAT = { live: ["Live", "cs-live"], demo: ["Demo", "cs-demo"], waiting: ["Waiting", "cs-wait"], failed: ["Failed", "cs-fail"], hidden: ["Taken down", "cs-hidden"], planned: ["Planned", "cs-plan"], none: ["Not yet", "cs-none"] };
function statOf(c, it, p) {
  const r = it.results[p];
  if (r?.hidden) return "hidden";
  if (r?.ok) return r.demo ? "demo" : "live";
  if (r?.status === "failed") return "failed";
  if (r?.status === "waiting") return "waiting";
  if (c.next?.[`${it.id}|${p}`]) return "planned";
  return "none";
}
const routes = (c, it) => (it.platforms?.length ? it.platforms : c.routes[it.kind] || []);
const sizeStr = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + " GB" : (b / 1e6).toFixed(1) + " MB";
const secs = (s) => s >= 60 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s` : `${Math.round(s)}s`;

PAGES.campaigns = async () => (view.campaignId ? campaignDetail() : campaignList());

async function campaignList() {
  const list = await api("/api/campaigns");
  return `<div class="page-head"><div><h1>Campaigns</h1><p class="muted">Post a whole folder of event videos at once: a caption for every video on every platform, music and partner tags on behind-the-scenes clips, daily limits respected, captions checked after posting, and a 48-hour clean-up of posts that didn't take off.</p></div><button class="btn primary" id="newCamp">+ New campaign</button></div>
  ${list.length ? `<div class="grid g3">${list.map((c) => { const pr = c.progress; const pct = pr.total ? Math.round(pr.live / pr.total * 100) : 0; return `<div class="card stack" style="gap:10px;cursor:pointer" onclick="openCampaign('${c.id}')">
    <div class="row between"><h3>${esc(c.name)}</h3><span class="row" style="gap:4px">${c.watching ? `<span class="chip on" title="New videos in this folder are picked up automatically">📥 drop folder</span>` : ""}<span class="chip ${c.status === "running" ? "on" : ""}">${esc(c.status)}</span></span></div>
    <div class="small muted" style="word-break:break-all">${esc(c.folder)}</div>
    <div class="small">${Object.entries(c.kinds).filter(([, n]) => n).map(([k, n]) => `${n} ${KIND[k].toLowerCase()}${n > 1 && k !== "bts" ? "s" : ""}`).join(" · ")}</div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="small muted">${pr.live} of ${pr.total} posts live${pr.waiting ? ` · ${pr.waiting} waiting` : ""}${pr.failed ? ` · <span class="bad">${pr.failed} failed</span>` : ""}${pr.hidden ? ` · ${pr.hidden} taken down` : ""}${c.review.done ? " · reviewed" : ""}</div></div>`; }).join("")}</div>`
    : `<div class="card"><div class="empty" style="text-align:left;max-width:640px;margin:0 auto"><h3 style="margin-bottom:8px">How a campaign works</h3><ol style="line-height:1.8;padding-left:18px">
      <li>Point it at the folder with the finished videos. It sorts them into main video, trailers, reels and behind-the-scenes from their names. A caption sheet (.csv) in the folder is read too.</li>
      <li><b>Write captions</b>: a different caption for each video on each platform, with your hashtags and the partner tag on BTS clips.</li>
      <li><b>Add music to BTS</b>: their own sound is swapped for tracks from your royalty-free music folder.</li>
      <li><b>Post</b>: all now, a few minutes apart, or spread over the days you choose. Each platform's daily limit is respected.</li>
      <li>After posting, every caption is read back and put back if a platform dropped it. 48 hours later, posts far below the median are taken down (you can bring them back).</li></ol></div></div>`}`;
}
PAGES.campaigns_after = () => {
  if ($("#newCamp")) $("#newCamp").onclick = newCampaignModal;
  if (view.campaignId) campaignAfter();
};
window.openCampaign = (id) => { view.campaignId = id; openRow = null; render(); window.scrollTo(0, 0); };

function newCampaignModal() {
  openModal(`<h2>New campaign</h2><p class="small muted">Everything here can be changed later.</p><div class="stack" style="margin-top:12px">
    <label>Name<input id="ncName" placeholder="e.g. Summer Launch 2027"></label>
    <label>Folder with the finished videos (on this computer)<div class="row" style="flex-wrap:nowrap"><input id="ncFolder" style="flex:1" placeholder="D:\\Exports\\Summer Launch"><button class="btn sm" id="ncCheck">Check</button></div><span class="small" id="ncFolderInfo"></span></label>
    <label>About the event (one or two lines for the captions)<textarea id="ncAbout" rows="2" style="min-height:54px" placeholder="One or two lines on what the videos are about: the event, product or story."></textarea></label>
    <label>Partner to tag on behind-the-scenes posts<input id="ncPartners" placeholder="@partnerpage"></label>
    <div class="grid g2"><label>Hashtags · event videos<input id="ncEvent" placeholder="#YourEvent #YourBrand #Ghana"></label><label>Hashtags · BTS videos<input id="ncBts" value="#BehindTheScenes"></label>
    <label>TikTok hashtags · event<input id="ncTt" value="#fyp"></label><label>TikTok hashtags · BTS<input id="ncTtBts" value="#bts #behindthescenes #fyp"></label></div>
    <label>Royalty-free music folder for BTS (optional)<div class="row" style="flex-wrap:nowrap"><input id="ncMusic" style="flex:1" placeholder="e.g. D:\\Music\\Royalty free"><button class="btn sm" id="ncCheckMusic">Check</button></div><span class="small" id="ncMusicInfo"></span></label>
    <div class="card stack" style="gap:8px;background:var(--sand)"><label style="flex-direction:row;align-items:center;gap:8px;color:var(--ink)"><input type="checkbox" id="ncWatch"><b>Drop folder: keep watching this folder for new videos</b></label>
      <div class="small muted">Point it at the folder CapCut exports to, or a Google Drive for desktop folder. Each new video is picked up once it has finished copying. The folder can be empty for now.</div>
      <label>When a new video arrives<select id="ncWatchMode">${`<option value="approve" ${"approve" === "approve" ? "selected" : ""}>Write captions and put it in the queue for my approval</option><option value="auto" ${"approve" === "auto" ? "selected" : ""}>Write captions and post it at the next free slot</option><option value="add" ${"approve" === "add" ? "selected" : ""}>Just add it to the campaign; I'll post it myself</option>`}</select></label></div>
    <button class="btn primary" id="ncCreate">Create campaign</button></div>`);
  const check = async (inp, out, kind) => { const r = await api(`/api/campaigns/check-folder?path=${encodeURIComponent($(inp).value.trim())}`); $(out).innerHTML = r.ok ? (kind === "music" ? `<span class="${r.audio ? "good" : "bad"}">${r.audio} music track${r.audio === 1 ? "" : "s"} found</span>` : `<span class="${r.videos ? "good" : "bad"}">${r.videos} video${r.videos === 1 ? "" : "s"} found</span>${r.sheet ? ` · caption sheet <b>${esc(r.sheet)}</b> will be read` : ""}`) : `<span class="bad">${esc(r.message)}</span>`; };
  $("#ncCheck").onclick = () => check("#ncFolder", "#ncFolderInfo", "videos");
  $("#ncCheckMusic").onclick = () => check("#ncMusic", "#ncMusicInfo", "music");
  $("#ncCreate").onclick = (e) => busy(e.currentTarget, async () => {
    if (!$("#ncFolder").value.trim()) return toast("Add the folder first", true);
    const c = await api("/api/campaigns", { body: { name: $("#ncName").value.trim() || "New campaign", folder: $("#ncFolder").value, about: $("#ncAbout").value, partners: $("#ncPartners").value, eventTags: $("#ncEvent").value, btsTags: $("#ncBts").value, tiktokTags: $("#ncTt").value, tiktokBtsTags: $("#ncTtBts").value, musicFolder: $("#ncMusic").value.trim(), watch: $("#ncWatch").checked, watchMode: $("#ncWatchMode").value } });
    closeModal(); toast(c.items.length ? `${c.items.length} videos added` : "Campaign created: watching the folder for new videos"); openCampaign(c.id);
  });
}

async function campaignDetail() {
  const c = CAMP = await api(`/api/campaigns/${view.campaignId}`);
  const pr = c.summary.progress;
  const missingCaps = c.items.reduce((s, it) => s + routes(c, it).filter((p) => !(it.captions[p] || "").trim()).length, 0);
  const bts = c.items.filter((i) => i.kind === "bts");
  const btsNeed = bts.filter((i) => !i.keepSound && !i.musicFile).length;
  const used = [...new Set(c.items.flatMap((it) => routes(c, it)))];
  const demo = used.filter((p) => !c.connected[p]);
  const running = c.status === "running";
  const step = (ok, title, body) => `<div class="item"><span style="font-size:18px">${ok ? "✅" : "⬜"}</span><div class="grow"><b>${title}</b><div class="small muted">${body}</div></div></div>`;
  return `<div class="page-head"><div><a href="#" class="small" onclick="view.campaignId=null;render();return false">← All campaigns</a><h1 style="margin-top:6px">${esc(c.name)}</h1><p class="muted small" style="word-break:break-all">${esc(c.folder)}${c.sheet ? ` · captions from ${esc(c.sheet)}` : ""}</p>
    ${c.watch?.enabled ? `<p class="small" style="margin:4px 0 0"><span class="chip on">📥 Drop folder on</span> New videos are ${c.watch.mode === "auto" ? "captioned and posted at the next free slot" : c.watch.mode === "add" ? "added here, not scheduled" : "captioned and put in Calendar &amp; queue for your approval"}, at least ${c.watch.everyHours} h apart.${c.watch.lastAdded ? ` Last one ${ago(c.watch.lastAdded)}.` : ""}${Object.keys(c.watch.pending || {}).length ? ` ${Object.keys(c.watch.pending).length} still copying…` : ""}${Object.keys(c.watch.bad || {}).length ? ` <span class="bad">Couldn't read: ${Object.keys(c.watch.bad).map(esc).join(", ")} (export again to retry).</span>` : ""}</p>` : ""}
    ${c.driveJob ? `<p class="small ${c.driveJob.status === "error" ? "bad" : ""}" style="margin:4px 0 0">☁ Google Drive: ${c.driveJob.status === "running" ? `downloading ${c.driveJob.done + 1} of ${c.driveJob.files}${c.driveJob.current ? ` (${esc(c.driveJob.current)})` : ""}… <a href="#" onclick="render();return false">refresh</a>` : esc(c.driveJob.message || "")}</p>` : ""}</div>
    <div class="row" style="justify-content:flex-end">
      <button class="btn pink" id="cpCaps">✨ Write captions</button>
      ${bts.length ? `<button class="btn" id="cpMusic">🎵 Add music to BTS</button>` : ""}
      ${running ? `<button class="btn" id="cpPause">⏸ Pause</button>` : c.status === "paused" ? `<button class="btn primary" id="cpResume">▶ Resume</button>` : `<button class="btn primary" id="cpPost">▶ Post…</button>`}
      ${running || c.status === "paused" ? `<button class="btn" id="cpPost">Re-plan…</button>` : ""}
      <button class="btn" id="cpSettings">⚙ Settings</button></div></div>
  <div class="grid g5">
    <div class="kpi pink"><div class="lbl">Videos</div><div class="val">${c.items.length}</div><span class="delta muted">${Object.entries(c.summary.kinds).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(" · ")}</span></div>
    <div class="kpi sage"><div class="lbl">Posts live</div><div class="val">${pr.live}<span class="small muted"> / ${pr.total}</span></div><span class="delta muted">${pr.waiting ? `${pr.waiting} waiting` : c.status}</span></div>
    <div class="kpi sand"><div class="lbl">Failed</div><div class="val ${pr.failed ? "bad" : ""}">${pr.failed}</div><span class="delta muted">open a video to see why</span></div>
    <div class="kpi plain"><div class="lbl">Taken down</div><div class="val">${pr.hidden}</div><span class="delta muted">${c.review.done ? "review " + ago(c.review.at) : c.review.enabled ? `review after ${c.review.afterHours}h` : "review off"}</span></div>
    <div class="kpi plain"><div class="lbl">Main film link</div><div class="val" style="font-size:14px;word-break:break-all">${c.mainLink ? `<a href="${esc(c.mainLink)}" target="_blank" rel="noopener">${esc(c.mainLink)}</a>` : "–"}</div><span class="delta muted">fills {main_link}</span></div>
  </div>
  ${c.status === "draft" ? `<div class="card" style="margin-top:14px"><div class="card-head"><h3>Before you post</h3></div><div class="list">
    ${step(!missingCaps, "Captions", missingCaps ? `${missingCaps} caption${missingCaps === 1 ? "" : "s"} still empty. Click “Write captions”${c.ai ? " (uses Claude)" : " (template mode: add a Claude key in Settings for AI-written captions)"}, or open a video to type them.` : "Every video has a caption for every platform it goes to. Open a video to read or change them.")}
    ${bts.length ? step(!btsNeed, "Music on behind-the-scenes clips", !c.ffmpeg ? "FFmpeg isn't installed, so music can't be swapped." : !c.tracks.length ? "No music folder yet: put royalty-free tracks in a folder and set it in ⚙ Settings, or tick “Keep own sound” on a clip." : btsNeed ? `${btsNeed} of ${bts.length} still have their own sound. Click “Add music to BTS” (${c.tracks.length} tracks available).` : `Done: every clip has music${c.tracks.length >= bts.length ? " (a different track each)" : `, rotating through your ${c.tracks.length} tracks`}, and its own sound is removed.`) : ""}
    ${step(!demo.length, "Accounts", demo.length ? `${demo.map((p) => PNAME[p]).join(", ")} ${demo.length === 1 ? "isn't" : "aren't"} connected, so ${sampling() ? `${demo.length === 1 ? "it runs" : "they run"} as a demo (nothing goes public there)` : "those posts wait until you connect"}. <a href="#" onclick="go('settings');return false">Connect in Settings →</a>` : "Every platform this campaign uses is connected.")}
  </div></div>` : ""}
  ${c.review.results ? reviewCard(c) : ""}
  <div class="card" style="margin-top:14px"><div class="card-head"><h3>Videos</h3><div class="row"><span class="small muted">Click a video to see its captions, music and results.</span><button class="btn sm" id="cpDrive">☁ From Google Drive</button><button class="btn sm" id="cpImport">📄 Import caption sheet</button><button class="btn sm" id="cpRescan">↻ Look for new videos</button></div></div>
  <div style="overflow-x:auto"><table class="ctable"><thead><tr><th>Video</th><th>Type</th><th>Platforms</th><th>When</th><th class="num">Views</th></tr></thead><tbody>
  ${c.items.map((it) => videoRow(c, it)).join("")}
  </tbody></table></div>
  <div class="legend small" style="margin-top:10px">${Object.values(STAT).map(([l, cl]) => `<span><i class="cs ${cl}">${l}</i></span>`).join("")}</div></div>`;
}

function videoRow(c, it) {
  const rs = routes(c, it);
  const times = rs.map((p) => it.results[p]?.at && it.results[p]?.ok ? it.results[p].at : c.next?.[`${it.id}|${p}`]).filter(Boolean).sort();
  const views = rs.map((p) => it.results[p]?.views).filter((v) => typeof v === "number");
  const open = openRow === it.id;
  return `<tr class="crow ${open ? "open" : ""}" onclick="toggleRow('${it.id}')"><td><b>${esc(it.title)}</b><div class="small muted">${esc(it.name)} · ${secs(it.duration || 0)} · ${sizeStr(it.size || 0)}${it.kind === "bts" ? it.keepSound ? " · own sound" : it.music ? ` · 🎵 ${esc(it.music)}` : " · no music yet" : ""}${it.protect ? " · 🛡 protected" : ""}</div></td>
    <td><span class="chip">${KIND[it.kind]}</span></td>
    <td>${rs.map((p) => { const s = statOf(c, it, p); return `<span class="cs ${STAT[s][1]}" title="${PNAME[p]}: ${STAT[s][0]}">${pdot(p)}${PNAME[p]}</span>`; }).join(" ")}</td>
    <td class="small">${times.length ? dateStr(times[0]) : "–"}</td><td class="num">${views.length ? fmt(views.reduce((a, b) => a + b, 0)) : "–"}</td></tr>
  ${open ? `<tr class="cdetail"><td colspan="5">${videoDetail(c, it)}</td></tr>` : ""}`;
}
window.toggleRow = (id) => { openRow = openRow === id ? null : id; render(); };

function videoDetail(c, it) {
  const rs = routes(c, it);
  return `<div class="cvid">
    <div class="stack" style="gap:10px">${STUDIO ? `<div class="card small muted">The video itself plays on the studio PC: ${esc(it.name)}</div>` : `<video src="/api/campaigns/${c.id}/items/${it.id}/video${it.musicFile ? "?music=1" : ""}" controls preload="metadata" style="width:100%;max-height:360px;background:#000;border-radius:12px"></video>`}
      <label>Type<select data-kind>${Object.entries(KIND).map(([k, l]) => `<option value="${k}" ${it.kind === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <div class="small muted">Goes to: ${rs.map((p) => PNAME[p]).join(", ")} <span class="muted">(change per type in ⚙ Settings)</span></div>
      <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-protect ${it.protect ? "checked" : ""}>Protect from the 48-hour clean-up</label>
      ${it.kind === "bts" ? `<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-keep ${it.keepSound ? "checked" : ""}>Keep own sound (no music)</label>
        ${!it.keepSound ? `<label>Music track<select data-music><option value="">Pick for me</option>${c.tracks.map((t) => `<option ${it.music === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label><div class="small muted">${it.musicFile ? "Music added. The player shows the version that will be posted." : "Click “Add music to BTS” to make the version with music."}</div>` : ""}` : ""}
    </div>
    <div class="stack" style="gap:10px;min-width:0">
      ${rs.map((p) => { const r = it.results[p] || {}; const s = statOf(c, it, p); return `<div class="variant"><div class="row between"><span class="row">${pdot(p)}<b>${PNAME[p]}</b><span class="cs ${STAT[s][1]}">${STAT[s][0]}</span>${r.views != null ? `<span class="small muted">${fmt(r.views)} views</span>` : ""}</span>
        <span class="row">${r.url ? `<a class="small" href="${esc(r.url)}" target="_blank" rel="noopener">open ↗</a>` : ""}${r.ok && !r.hidden ? `<button class="btn sm ghost" onclick="cpHide('${it.id}','${p}',this)">Take down</button>` : ""}${r.hidden ? `<button class="btn sm" onclick="cpRestore('${it.id}','${p}',this)">Bring back</button>` : ""}<span class="small muted" data-count="${p}">${(it.captions[p] || "").length} chars</span></span></div>
        ${r.message && s !== "live" && s !== "none" ? `<div class="small ${s === "failed" ? "bad" : "muted"}" style="margin-top:4px">${esc(r.message)}${r.retryAt ? ` · next try ${dateStr(r.retryAt)}` : ""}</div>` : ""}
        ${r.manual ? `<div class="small warn" style="margin-top:4px">${esc(r.manual)}</div>` : ""}
        ${r.ok ? `<div class="small" style="white-space:pre-wrap;margin-top:6px">${esc(r.caption || it.captions[p] || "")}</div>${r.verified && !r.demo ? `<div class="small good">✓ caption checked on ${PNAME[p]}</div>` : ""}` : `<textarea data-cap="${p}" rows="5">${esc(it.captions[p] || "")}</textarea>`}</div>`; }).join("")}
      <div class="small muted">Captions save when you click away. Write <code>{main_link}</code> where the main film's link should go: the post waits until the film is live on YouTube.</div>
    </div></div>`;
}

function reviewCard(c) {
  const R = c.review.results;
  const name = (id) => c.items.find((i) => i.id === id);
  return `<div class="card" style="margin-top:14px"><div class="card-head"><h3>48-hour review</h3><span class="small muted">${ago(c.review.at)} · weak = under ${c.review.thresholdPct}% of the median · ${c.review.mode === "auto" ? "taken down automatically" : "listed for you to decide"}</span></div>
    <div class="grid g3">${Object.entries(R).map(([p, x]) => `<div class="stack" style="gap:6px"><div class="row">${pdot(p)}<b>${PNAME[p]}</b><span class="small muted">median ${fmt(x.median)} views · ${x.checked} checked</span></div>
      ${x.weak.length ? x.weak.map((w) => { const it = name(w.itemId); const r = it?.results[p] || {}; return `<div class="item"><div class="grow"><b>${esc(it?.title || w.name)}</b><div class="small muted">${fmt(r.views ?? w.views)} views${r.hidden ? ` · ${esc(r.how || "taken down")}` : r.manual ? " · do it in the app" : " · still up"}</div>${r.manual ? `<div class="small warn">${esc(r.manual)}</div>` : ""}</div>${r.hidden ? `<button class="btn sm" onclick="cpRestore('${w.itemId}','${p}',this)">Bring back</button>` : !r.manual ? `<button class="btn sm ghost" onclick="cpHide('${w.itemId}','${p}',this)">Take down</button>` : ""}</div>`; }).join("") : `<div class="small good">Nothing weak 🎉</div>`}</div>`).join("")}</div></div>`;
}

function campaignAfter() {
  const c = CAMP;
  $("#cpCaps").onclick = (e) => {
    const has = c.items.some((it) => Object.values(it.captions).some(Boolean));
    if (has && !confirm("Write captions only where they're missing?\n\nOK = fill the gaps only.  Cancel = choose to rewrite all.")) {
      if (!confirm("Rewrite EVERY caption (your edits and the caption sheet are replaced)?")) return;
      return busy(e.currentTarget, async () => { const r = await api(`/api/campaigns/${c.id}/captions`, { body: { overwrite: true } }); toast(r.ai ? `${r.ai} captions written by AI` : `${r.template} captions from the template`); render(); });
    }
    busy(e.currentTarget, async () => { const r = await api(`/api/campaigns/${c.id}/captions`, { body: {} }); toast(r.ai || r.template ? `${r.ai ? r.ai + " written by AI" : ""}${r.ai && r.template ? ", " : ""}${r.template ? r.template + " from the template" : ""}` : "Every caption was already there"); render(); });
  };
  if ($("#cpMusic")) $("#cpMusic").onclick = (e) => busy(e.currentTarget, async () => { const r = await api(`/api/campaigns/${c.id}/music`, { body: {} }); toast(r.done ? `Music added to ${r.done} clip${r.done === 1 ? "" : "s"}` : "Every BTS clip already has music"); render(); });
  if ($("#cpPause")) $("#cpPause").onclick = (e) => busy(e.currentTarget, async () => { await api(`/api/campaigns/${c.id}/pause`, { body: {} }); toast("Paused: nothing more goes out until you resume"); render(); });
  if ($("#cpResume")) $("#cpResume").onclick = (e) => busy(e.currentTarget, async () => { await api(`/api/campaigns/${c.id}/resume`, { body: {} }); toast("Resumed"); render(); });
  $("#cpPost").onclick = postModal;
  $("#cpSettings").onclick = settingsModal;
  $("#cpRescan").onclick = (e) => busy(e.currentTarget, async () => { const r = await api(`/api/campaigns/${c.id}/rescan`, { body: {} }); toast(r.added ? `${r.added} new video${r.added === 1 ? "" : "s"} added` : "No new videos in the folder"); render(); });
  $("#cpDrive").onclick = () => {
    openModal(`<h2>Bring videos in from Google Drive</h2><p class="small muted">Paste a link to a Drive folder or a single video. The videos are downloaded into this campaign's folder${c.watch?.enabled ? ", and the drop folder handles them like any new video" : " and added here (not scheduled)"}. This uses the Google account connected in Settings &amp; accounts, so the link must be one that account can open.</p>
      <div class="stack" style="margin-top:12px"><label>Drive link<input id="drLink" placeholder="https://drive.google.com/drive/folders/…"></label><button class="btn primary" id="drGo">Download</button>
      <div class="small muted">No Google connection? Install Google Drive for desktop instead: the Drive folder appears on this PC, and you can use it as a drop folder.</div></div>`);
    $("#drGo").onclick = (e) => busy(e.currentTarget, async () => { const r = await api(`/api/campaigns/${c.id}/drive`, { body: { link: $("#drLink").value } }); closeModal(); toast(`Downloading ${r.started} video${r.started === 1 ? "" : "s"} from Drive`); render(); });
  };
  if (c.driveJob?.status === "running") setTimeout(() => { if (view.page === "campaigns" && view.campaignId === c.id && !$("#modal:not(.hidden)")) render(); }, 5000);
  $("#cpImport").onclick = () => {
    openModal(`<h2>Import a caption sheet</h2><p class="small muted">A .csv with a "Video file" column and one column per platform whose header starts with the platform name (for example "TikTok caption", "Facebook caption"). An optional "Type" column (BTS, Reel, Trailer or Main) sets the type. Rows match videos by file name.</p>
      <div class="stack" style="margin-top:12px"><label>Path to the .csv<input id="imPath" placeholder="D:\Exports\captions.csv"></label><button class="btn primary" id="imGo">Import</button></div>`);
    $("#imGo").onclick = (e) => busy(e.currentTarget, async () => { const r = await api(`/api/campaigns/${c.id}/import`, { body: { path: $("#imPath").value } }); closeModal(); toast(r.matched ? `Captions imported for ${r.matched} video${r.matched === 1 ? "" : "s"}` : "No rows matched these videos' file names", !r.matched); render(); });
  };
  const it = c.items.find((x) => x.id === openRow); if (!it) return;
  const save = (body) => api(`/api/campaigns/${c.id}/items/${it.id}`, { method: "PUT", body }).catch((e) => toast(e.message, true));
  $$("[data-cap]").forEach((t) => { t.oninput = () => ($(`[data-count="${t.dataset.cap}"]`).textContent = t.value.length + " chars"); t.onchange = () => { save({ captions: { [t.dataset.cap]: t.value } }); it.captions[t.dataset.cap] = t.value; toast("Caption saved"); }; });
  if ($("[data-kind]")) $("[data-kind]").onchange = async (e) => { await save({ kind: e.target.value }); render(); };
  if ($("[data-protect]")) $("[data-protect]").onchange = (e) => save({ protect: e.target.checked });
  if ($("[data-keep]")) $("[data-keep]").onchange = async (e) => { await save({ keepSound: e.target.checked }); render(); };
  if ($("[data-music]")) $("[data-music]").onchange = async (e) => { await save({ music: e.target.value }); toast("Track chosen: click “Add music to BTS” to make it"); render(); };
}
window.cpHide = (iid, p, b) => { if (!confirm(`Take this down on ${PNAME[p]}? You can bring it back from here.`)) return; busy(b, async () => { const c = await api(`/api/campaigns/${CAMP.id}/items/${iid}/${p}/hide`, { body: {} }); const r = c.items.find((i) => i.id === iid).results[p]; toast(r.manual ? "This one has to be done in the app: see the note" : "Taken down"); render(); }); };
window.cpRestore = (iid, p, b) => busy(b, async () => { await api(`/api/campaigns/${CAMP.id}/items/${iid}/${p}/restore`, { body: {} }); toast("Brought back"); render(); });

function postModal() {
  const c = CAMP;
  const now = new Date(); const later = new Date(Date.now() + 36 * 3600e3); later.setHours(22, 0, 0, 0);
  openModal(`<h2>Post this campaign</h2><div class="stack" style="margin-top:12px">
    <label style="flex-direction:row;align-items:center;gap:8px;font-size:14px;color:var(--ink)"><input type="radio" name="pm" value="now" checked>Post everything now, one video every <input id="pmGap" type="number" min="1" max="120" value="${c.gapMin}" style="width:64px"> minutes</label>
    <label style="flex-direction:row;align-items:center;gap:8px;font-size:14px;color:var(--ink);flex-wrap:wrap"><input type="radio" name="pm" value="spread">Spread out from <input type="datetime-local" id="pmStart" value="${toLocalInput(now)}"> to <input type="datetime-local" id="pmEnd" value="${toLocalInput(later)}"></label>
    <div class="small muted">Spread posts only go out between ${c.postFrom}:00 and ${c.postTo}:00 (change in ⚙ Settings). Either way each platform keeps to its daily limit (${Object.entries(c.caps).map(([p, n]) => `${PNAME[p]} ${n}`).join(", ")}); extra posts move to the next day.</div>
    <button class="btn" id="pmPreview">Preview the plan</button><div id="pmOut"></div></div>`);
  const body = () => ({ mode: $$("[name=pm]").find((r) => r.checked).value, start: new Date($("#pmStart").value).toISOString(), end: new Date($("#pmEnd").value).toISOString() });
  const preview = async () => {
    if (+$("#pmGap").value !== c.gapMin) { await api(`/api/campaigns/${c.id}`, { method: "PUT", body: { gapMin: +$("#pmGap").value } }); c.gapMin = +$("#pmGap").value; }
    const pl = await api(`/api/campaigns/${c.id}/plan`, { body: body() });
    const days = Object.entries(pl.perDay);
    $("#pmOut").innerHTML = `<div class="card" style="margin-top:6px">${pl.entries.length ? `<b>${pl.entries.length} uploads</b> from ${dateStr(pl.first)} to ${dateStr(pl.last)}
      <table style="margin-top:8px"><thead><tr><th>Day</th>${CP.map((p) => `<th class="num">${PNAME[p]}</th>`).join("")}</tr></thead><tbody>${days.map(([d, x]) => `<tr><td>${new Date(d.replace(/-(\d+)-(\d+)$/, "/$1/$2")).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</td>${CP.map((p) => `<td class="num">${x[p] || "–"}</td>`).join("")}</tr>`).join("")}</tbody></table>
      ${pl.warnings.map((w) => `<div class="small warn">${PNAME[w.platform]} takes about ${w.cap} a day, so ${w.moved} move${w.moved === 1 ? "s" : ""} to ${w.moved > w.cap ? "the following days" : "the next day"}.</div>`).join("")}` : "Everything in this campaign is already posted."}
      ${pl.problems.length ? `<div class="small bad" style="margin-top:8px"><b>Fix first:</b><ul>${pl.problems.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join("")}${pl.problems.length > 8 ? `<li>+${pl.problems.length - 8} more</li>` : ""}</ul></div>` : ""}</div>
      ${pl.entries.length && !pl.problems.length ? `<button class="btn primary wide" id="pmGo" style="margin-top:10px">Start posting</button>` : ""}`;
    if ($("#pmGo")) $("#pmGo").onclick = (e) => busy(e.currentTarget, async () => { const r = await api(`/api/campaigns/${c.id}/start`, { body: body() }); closeModal(); toast(`${r.scheduled} uploads scheduled`); render(); });
  };
  $("#pmPreview").onclick = (e) => busy(e.currentTarget, preview);
}

function settingsModal() {
  const c = CAMP;
  openModal(`<h2>Campaign settings</h2><div class="stack" style="margin-top:12px">
    <label>Name<input id="stName" value="${esc(c.name)}"></label>
    <label>About the event<textarea id="stAbout" rows="2" style="min-height:54px">${esc(c.about)}</textarea></label>
    <label>Partner to tag on behind-the-scenes posts<input id="stPartners" value="${esc(c.partners)}" placeholder="@partnerpage"></label>
    <div class="grid g2"><label>Hashtags · event<input id="stEvent" value="${esc(c.hashtags.event)}"></label><label>Hashtags · BTS<input id="stBts" value="${esc(c.hashtags.bts)}"></label>
    <label>TikTok · event<input id="stTt" value="${esc(c.hashtags.tiktok)}"></label><label>TikTok · BTS<input id="stTtBts" value="${esc(c.hashtags.tiktokBts)}"></label></div>
    <div><div class="small muted" style="font-weight:600;margin-bottom:6px">Where each type goes</div><table><tbody>${Object.entries(KIND).map(([k, l]) => `<tr><td>${l}</td><td>${CP.map((p) => `<label style="display:inline-flex;flex-direction:row;align-items:center;gap:4px;margin-right:10px"><input type="checkbox" data-route="${k}" value="${p}" ${c.routes[k]?.includes(p) ? "checked" : ""}>${PNAME[p]}</label>`).join("")}</td></tr>`).join("")}</tbody></table></div>
    <label>Royalty-free music folder for BTS<input id="stMusic" value="${esc(c.musicFolder)}" placeholder="a folder of MP3 / M4A / WAV tracks"><span class="small muted">${c.tracks.length} track${c.tracks.length === 1 ? "" : "s"} found${c.ffmpeg ? "" : " · FFmpeg not installed"}</span></label>
    <div class="grid g3"><label>Minutes between posts<input id="stGap" type="number" min="1" value="${c.gapMin}"></label><label>Spread: from hour<input id="stFrom" type="number" min="0" max="23" value="${c.postFrom}"></label><label>to hour<input id="stTo" type="number" min="1" max="24" value="${c.postTo}"></label></div>
    <label>Main film link (fills {main_link}; set automatically when the main film goes live on YouTube)<input id="stLink" value="${esc(c.mainLink)}" placeholder="https://youtu.be/…"></label>
    <div class="card stack" style="gap:8px;background:var(--sand)"><label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="stWatch" ${c.watch?.enabled ? "checked" : ""}><b>Drop folder: watch this campaign's folder for new videos</b></label>
      <div class="grid g2"><label>When a new video arrives<select id="stWatchMode">${`<option value="approve" ${c.watch?.mode === "approve" ? "selected" : ""}>Write captions and put it in the queue for my approval</option><option value="auto" ${c.watch?.mode === "auto" ? "selected" : ""}>Write captions and post it at the next free slot</option><option value="add" ${c.watch?.mode === "add" ? "selected" : ""}>Just add it to the campaign; I'll post it myself</option>`}</select></label><label>At least this many hours between posts<input id="stEvery" type="number" min="0.25" max="48" step="0.25" value="${c.watch?.everyHours ?? 3}"></label></div>
      <div class="small muted">Use the folder CapCut exports to, or a Google Drive for desktop folder. A video is picked up once it has stopped changing for a minute. Posts stay inside the posting hours below and within each platform's daily limit.</div></div>
    <div class="card stack" style="gap:8px;background:var(--sand)"><label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="stRev" ${c.review.enabled ? "checked" : ""}><b>48-hour clean-up</b></label>
      <div class="grid g3"><label>After (hours)<input id="stAfter" type="number" min="1" value="${c.review.afterHours}"></label><label>Weak below (% of median)<input id="stPct" type="number" min="1" max="100" value="${c.review.thresholdPct}"></label><label>At most per platform<input id="stMax" type="number" min="0" value="${c.review.maxPerPlatform}"></label></div>
      <label>Then<select id="stMode"><option value="auto" ${c.review.mode === "auto" ? "selected" : ""}>Take them down for me (can be undone)</option><option value="ask" ${c.review.mode === "ask" ? "selected" : ""}>Just list them, I'll decide</option></select></label>
      <div class="small muted">Taking down never deletes: Facebook hides the post from the Page, YouTube sets it to Private. TikTok, Instagram and LinkedIn can't do this through their APIs, so those are listed with what to tap in the app. The main film and trailers are protected.</div>
      <button class="btn sm" id="stRunRev" style="align-self:flex-start">Run the review now</button></div>
    <div class="row between"><button class="btn primary" id="stSave">Save</button><button class="btn ghost bad" id="stDel">Delete campaign</button></div></div>`);
  $("#stSave").onclick = (e) => busy(e.currentTarget, async () => {
    const routes = Object.fromEntries(Object.keys(KIND).map((k) => [k, $$(`[data-route="${k}"]`).filter((i) => i.checked).map((i) => i.value)]));
    await api(`/api/campaigns/${c.id}`, { method: "PUT", body: { name: $("#stName").value, about: $("#stAbout").value, partners: $("#stPartners").value, musicFolder: $("#stMusic").value, mainLink: $("#stLink").value, gapMin: $("#stGap").value, postFrom: $("#stFrom").value, postTo: $("#stTo").value,
      hashtags: { event: $("#stEvent").value, bts: $("#stBts").value, tiktok: $("#stTt").value, tiktokBts: $("#stTtBts").value }, routes,
      review: { enabled: $("#stRev").checked, afterHours: $("#stAfter").value, thresholdPct: $("#stPct").value, maxPerPlatform: $("#stMax").value, mode: $("#stMode").value },
      watch: { enabled: $("#stWatch").checked, mode: $("#stWatchMode").value, everyHours: $("#stEvery").value } } });
    closeModal(); toast("Saved"); render();
  });
  $("#stRunRev").onclick = (e) => { if (!confirm(`Check views now and ${c.review.mode === "auto" ? "take down" : "list"} the weak posts? (Normally this waits ${c.review.afterHours} hours.)`)) return; busy(e.currentTarget, async () => { await api(`/api/campaigns/${c.id}/review`, { body: {} }); closeModal(); toast("Review done"); render(); }); };
  $("#stDel").onclick = async () => { if (!confirm("Delete this campaign? Posts that are already published stay up; unpublished ones are removed from the queue.")) return; await api(`/api/campaigns/${c.id}`, { method: "DELETE" }); closeModal(); view.campaignId = null; toast("Campaign deleted"); render(); };
}
