// Sync: every record is saved on this device first (works offline), then in Supabase.
// All devices get changes live. What each person can read or change is enforced by the
// database (see supabase/studio.sql), so a staff phone never even receives payments.
import { createClient } from '@supabase/supabase-js';

const K = 'josei-studio';
const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export function getConfig() {
  const url = import.meta.env.VITE_SUPABASE_URL, anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return url && anonKey ? { url, anonKey } : null;
}

export class Store {
  constructor({ onChange = () => {}, onStatus = () => {} } = {}) {
    this.onChange = onChange; this.onStatus = onStatus;
    this.sb = null; this.user = null; this.me = null;
    this.rows = new Map(); this.staff = []; this.settings = {}; this.since = '';
    this.queue = []; this.flushing = false; this.ver = 0; this.memo = {};
    this.chan = null; this.changeT = null;
  }

  /* ---------- sign-in ---------- */
  async connect() {
    const conf = getConfig();
    if (!conf) return false;
    this.sb = createClient(conf.url, conf.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: K + '-auth' } });
    const { data } = await this.sb.auth.getSession();
    this.user = data.session ? data.session.user : null;
    if (this.user) this.loadCache();
    return !!this.user;
  }
  get signedIn() { return !!this.user; }
  get email() { return this.user ? this.user.email : ''; }
  get access() { return this.me ? this.me.access : null; }
  async signIn(email, password) {
    const { data, error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.user = data.user; this.loadCache();
  }
  async resetPassword(email) {
    const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if (error) throw error;
  }
  async setPassword(password) { const { error } = await this.sb.auth.updateUser({ password }); if (error) throw error; }
  async signOut() {
    if (this.chan) { this.sb.removeChannel(this.chan); this.chan = null; }
    await this.sb.auth.signOut(); this.user = null; this.me = null; this.rows.clear(); this.staff = []; this.settings = {}; this.bump();
  }

  /* ---------- local copy ---------- */
  get cacheKey() { return K + '-cache-' + (this.user ? this.user.id : 'x'); }
  loadCache() {
    const c = read(this.cacheKey, null);
    this.rows.clear();
    if (c) { (c.rows || []).forEach(r => this.rows.set(r.id, r)); this.staff = c.staff || []; this.settings = c.settings || {}; this.since = c.since || ''; this.me = c.me || null; }
    this.queue = read(this.cacheKey + '-q', []);
    for (const q of this.queue) this.rows.set(q.id, { ...q, updated_at: '' });
    this.bump(false);
  }
  saveCache() {
    write(this.cacheKey, { rows: [...this.rows.values()], staff: this.staff, settings: this.settings, since: this.since, me: this.me });
  }
  bump(notify = true) {
    this.ver++; this.memo = {};
    if (!notify) return;
    clearTimeout(this.changeT); this.changeT = setTimeout(() => this.onChange(), 60);
  }

  /* ---------- reading ---------- */
  list(kind) {
    if (this.memo[kind]) return this.memo[kind];
    const out = [];
    for (const r of this.rows.values()) if (r.kind === kind && !r.deleted) out.push({ ...r.data, id: r.id, _at: r.updated_at, _by: r.updated_by });
    return (this.memo[kind] = out);
  }
  get(id) { const r = this.rows.get(id); return r && !r.deleted ? { ...r.data, id: r.id, _at: r.updated_at, _by: r.updated_by } : null; }
  who(userId) { const s = this.staff.find(x => x.user_id === userId); return s ? s.name : ''; }

  /* ---------- syncing ---------- */
  async sync() {
    if (!this.signedIn) return;
    this.onStatus('Syncing…', 'busy');
    try {
      const st = await this.sb.from('studio_staff').select('*').order('code');
      if (st.error) throw st.error;
      this.staff = st.data || [];
      this.me = this.staff.find(s => s.user_id === this.user.id && s.active) || null;
      if (!this.me) { this.onStatus('Not on the team', 'warn'); this.saveCache(); this.bump(); return; }
      const se = await this.sb.from('studio_settings').select('data').maybeSingle();
      if (!se.error && se.data) this.settings = se.data.data || {};
      // Only what changed since the last sync, 1000 at a time.
      for (;;) {
        let q = this.sb.from('studio_rows').select('*').order('updated_at').limit(1000);
        if (this.since) q = q.gt('updated_at', this.since);
        const { data, error } = await q;
        if (error) throw error;
        for (const r of data) if (!this.queue.some(x => x.id === r.id)) this.rows.set(r.id, r);
        if (data.length) this.since = data[data.length - 1].updated_at;
        if (data.length < 1000) break;
      }
      this.saveCache(); this.bump();
      this.subscribe();
      await this.flush();
      this.onStatus(this.queue.length ? 'Saving…' : 'Synced', this.queue.length ? 'busy' : 'ok');
    } catch (e) {
      this.onStatus(navigator.onLine ? 'Sync failed' : 'Offline', 'warn');
    }
  }
  /** Full reload (e.g. after your access level changed). */
  async resync() { this.since = ''; this.rows.clear(); await this.sync(); }

  subscribe() {
    if (this.chan) return;
    this.chan = this.sb.channel('studio')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'studio_rows' }, p => {
        const r = p.new && p.new.id ? p.new : null;
        if (r && !this.queue.some(x => x.id === r.id)) { this.rows.set(r.id, r); if (r.updated_at > this.since) this.since = r.updated_at; this.saveCache(); this.bump(); }
        if (p.eventType === 'DELETE' && p.old && p.old.id) { this.rows.delete(p.old.id); this.saveCache(); this.bump(); }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'studio_staff' }, () => this.sync())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'studio_settings' }, p => { if (p.new && p.new.data) { this.settings = p.new.data; this.saveCache(); this.bump(); } })
      .subscribe();
  }

  /* ---------- writing ---------- */
  /** Save a record (new or changed). Returns its id. */
  put(kind, data, id) {
    id = id || uid();
    const clean = { ...data }; delete clean.id; delete clean._at; delete clean._by;
    const row = { id, kind, data: clean, deleted: false };
    this.rows.set(id, { ...row, updated_at: new Date().toISOString(), updated_by: this.user && this.user.id });
    this.enqueue(row);
    return id;
  }
  remove(id) {
    const r = this.rows.get(id); if (!r) return;
    const row = { id, kind: r.kind, data: r.data, deleted: true };
    this.rows.set(id, { ...r, deleted: true });
    this.enqueue(row);
  }
  enqueue(row) {
    this.queue = this.queue.filter(q => q.id !== row.id).concat(row);
    write(this.cacheKey + '-q', this.queue); this.saveCache(); this.bump();
    this.flush();
  }
  async flush() {
    if (this.flushing || !this.signedIn || !this.queue.length) return;
    this.flushing = true; this.onStatus('Saving…', 'busy');
    try {
      while (this.queue.length) {
        const row = this.queue[0];
        const { data, error } = await this.sb.from('studio_rows').upsert(row).select().maybeSingle();
        if (error) {
          if (/row-level security|permission|42501/i.test(error.message + error.code)) {
            // Not allowed for this role: undo it here and say so.
            this.queue.shift(); write(this.cacheKey + '-q', this.queue);
            this.onStatus('Not allowed for your role', 'error'); this.onDenied && this.onDenied(row);
            await this.resync(); continue;
          }
          throw error;
        }
        this.queue.shift(); write(this.cacheKey + '-q', this.queue);
        if (data) { this.rows.set(data.id, data); if (data.updated_at > this.since) this.since = data.updated_at; }
      }
      this.saveCache();
      this.onStatus('Synced', 'ok');
    } catch {
      this.onStatus(navigator.onLine ? 'Will retry saving' : 'Offline, saved on this device', 'warn');
      setTimeout(() => { this.flushing = false; this.flush(); }, 15000);
      return;
    }
    this.flushing = false;
  }
  get pending() { return this.queue.length; }

  /* ---------- settings & team (admin) ---------- */
  async saveSettings(data) {
    const { data: got, error } = await this.sb.from('studio_settings').upsert({ id: 1, data }).select('id');
    if (error) throw error;
    // the database skips the save without an error when this sign-in may not change settings (not an admin, or signed out)
    if (!got || !got.length) throw new Error('Not saved: only an admin can change settings. Sign out and sign in again with the admin account.');
    this.settings = data; this.saveCache(); this.bump();
  }
  async saveStaff(s) {
    const row = { ...s }; delete row.updated_at;
    const { error } = await this.sb.from('studio_staff').upsert(row);
    if (error) throw error;
    await this.sync();
  }
  /** Give a team member a login (runs on the server with admin rights). */
  async createLogin(staffId, email, password) {
    const { data, error } = await this.sb.functions.invoke('studio-staff', { body: { action: 'create', staffId, email, password } });
    if (error) { let m = error.message; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch { /* keep */ } throw new Error(m); }
    await this.sync();
    return data;
  }
}
