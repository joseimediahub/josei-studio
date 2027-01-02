// Client workspaces: switch between your own pages and the clients whose social media you manage.
// Each client has its own accounts, campaigns, queue, inbox and reports. Uses helpers from app.js.
const COLORS = ["#cc041b", "#4b0254", "#f5a623", "#1877f2", "#2f7d4a", "#e62117", "#0a66c2", "#111111"];

function setClientCookie(id) { store.set("scc_client", id); if (STUDIO) return; document.cookie = `scc_client=${encodeURIComponent(id)}; path=/; SameSite=Lax; max-age=31536000`; }

async function switchClient(id) {
  setClientCookie(id);
  closeModal();
  view.page = "overview"; view.campaignId = null; view.platform = "all";
  $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.page === "overview"));
  await refreshState(); render(); window.scrollTo(0, 0);
  toast(`Now working on ${STATE.client.name}`);
}

async function clientsModal() {
  const list = await api("/api/clients");
  const line = (c) => `<div class="item" style="align-items:center">
      <span class="cdot" style="background:${esc(c.color)}"></span>
      <div class="grow"><b>${esc(c.name)}</b>${c.own ? ` <span class="chip">you</span>` : ""}${c.paused ? ` <span class="chip">paused</span>` : ""}${c.current ? ` <span class="chip on">open</span>` : ""}
        <div class="small muted">${c.error ? esc(c.error) : `${c.connected?.length ? c.connected.map((p) => PNAME[p] || p).join(", ") + " connected" : "nothing connected"}${c.scheduled ? ` · ${c.scheduled} scheduled` : ""}${c.waiting ? ` · <b>${c.waiting} waiting for approval</b>` : ""}${c.campaigns ? ` · ${c.campaigns} campaign${c.campaigns > 1 ? "s" : ""}` : ""}`}</div></div>
      ${c.current ? "" : `<button class="btn sm primary" onclick="switchClient('${c.id}')">Open</button>`}
      ${c.own ? "" : `<button class="btn sm ghost" onclick="editClientModal('${c.id}')">Edit</button>`}
    </div>`;
  openModal(`<h2>Clients</h2><p class="small muted">Each client has their own connected accounts, campaigns, queue, inbox and reports. Nothing is shared between them, and automations run for every client.</p>
    <div class="list" style="margin-top:12px">${list.map(line).join("")}</div>
    <h3 style="margin-top:18px">Add a client</h3>
    <div class="stack" style="margin-top:8px">
      <div class="grid g2"><label>Client or business name<input id="ncName" placeholder="e.g. Akosua's Bakery"></label>
      <label>Colour<div class="row">${COLORS.map((c, i) => `<label style="flex-direction:row;align-items:center;gap:0"><input type="radio" name="ncColor" value="${c}" ${i === 0 ? "checked" : ""} style="display:none"><span class="cdot pick" style="background:${c}"></span></label>`).join("")}</div></label></div>
      <div class="grid g2"><label>What they do<input id="ncNiche" placeholder="e.g. Cakes and pastries"></label><label>Where<input id="ncLoc" placeholder="e.g. Tamale, Ghana"></label></div>
      <label>How their posts should sound<input id="ncVoice" placeholder="Warm, confident, helpful. Short sentences. Light emoji."></label>
      <button class="btn primary" id="ncGo">Create client workspace</button>
      <div class="small muted">Next: open the client, go to Settings &amp; accounts and connect their pages. For Facebook, ask the client to add you to their Page (Business Suite → Settings → Page access, or as a partner); your own Facebook login then reaches their Page.</div>
    </div>`);
  $$("[name=ncColor]").forEach((r) => r.closest("label").onclick = () => { r.checked = true; $$(".cdot.pick").forEach((d) => d.classList.toggle("sel", d === r.nextElementSibling)); });
  $(".cdot.pick").classList.add("sel");
  $("#ncGo").onclick = (e) => busy(e.currentTarget, async () => {
    const name = $("#ncName").value.trim(); if (!name) return toast("Add the client's name first", true);
    const c = await api("/api/clients", { body: { name, color: $$("[name=ncColor]").find((r) => r.checked).value, niche: $("#ncNiche").value, location: $("#ncLoc").value, voice: $("#ncVoice").value.trim() || undefined } });
    await switchClient(c.id);
  });
}

window.editClientModal = async (id) => {
  const c = (await api("/api/clients")).find((x) => x.id === id);
  openModal(`<h2>${esc(c.name)}</h2><div class="stack" style="margin-top:12px">
    <label>Name<input id="ecName" value="${esc(c.name)}"></label>
    <label>Colour<div class="row">${COLORS.map((col) => `<span class="cdot pick ${col === c.color ? "sel" : ""}" data-col="${col}" style="background:${col}"></span>`).join("")}</div></label>
    <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="ecPause" ${c.paused ? "checked" : ""}>Pause this client (no posting, replies or other automations until you turn it back on)</label>
    <div class="row between"><button class="btn primary" id="ecSave">Save</button><button class="btn ghost bad" id="ecDel">Remove client</button></div>
    <div class="small muted">Removing a client stops everything for them and hides the workspace. Nothing is deleted: their data is moved to a "_removed" folder inside the app's data folder.</div></div>`);
  let col = c.color;
  $$("[data-col]").forEach((d) => (d.onclick = () => { col = d.dataset.col; $$("[data-col]").forEach((x) => x.classList.toggle("sel", x === d)); }));
  $("#ecSave").onclick = (e) => busy(e.currentTarget, async () => { await api(`/api/clients/${id}`, { method: "PUT", body: { name: $("#ecName").value, color: col, paused: $("#ecPause").checked } }); toast("Saved"); await refreshState(); clientsModal(); });
  $("#ecDel").onclick = (e) => {
    if (!confirm(`Remove ${c.name}? Their scheduled posts stop and the workspace is hidden. Their data is kept in a "_removed" folder, not deleted.`)) return;
    busy(e.currentTarget, async () => { await api(`/api/clients/${id}`, { method: "DELETE" }); toast(`${c.name} removed`); if (c.current) await switchClient("main"); else clientsModal(); });
  };
};

$("#clientSwitch").onclick = clientsModal;
