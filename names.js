/* One name per player, 13 and over. Under 13 (rank 0) never connects, reads or writes: their name stays on the phone.
   Call AFTER the door is picked (the age is not known before):
     const r = await claimName(typed, rank);   // {ok:true, name, checked} or {ok:false, why, suggestion}
     const n = await heldName(rank);           // the name this signed-in player already has, or ''
   checked:false means the database could not be reached; let the player in.
   Declare with the other rules: {path:"names",read:"interact",write:"owner"},{path:"names/{self}",write:"interact"} (and user:{}).
   Each player can only write their own claim. The rules cannot forbid two claims with one name; this code does that. */
import { badWord } from './words.js';
const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10).trim();
export const nameKey = s => clean(s).replace(/ /g, '').toLowerCase();

let connecting = null;
const connect = () => connecting ||= (async () => {
  if (!window.claude?.use) return null;
  const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  const uid = db && user ? await user.id() : null;
  return uid ? { db, uid } : null;
})().catch(() => null);
const within = (ms, p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
const claims = async db => (await db.collection('names').get()).docs.map(d => ({ id: d.id, ...d.data() }));
const earlier = (a, b) => a.at < b.at || (a.at === b.at && a.id < b.id);

function free(name, taken) {
  for (let n = 2; n < 100; n++) {
    const tail = ' ' + n, next = name.slice(0, 10 - tail.length).trim() + tail;
    if (!taken.has(nameKey(next)) && !badWord(next)) return next;
  }
  return 'PLAYER ' + Math.floor(100 + Math.random() * 900);
}

export async function heldName(rank) {
  if (!(rank > 0)) return '';
  try { return await within(4000, (async () => { const c = await connect(); if (!c) return ''; const d = await c.db.doc('names/' + c.uid).get(); return d.exists ? clean(d.data().name) : ''; })()); }
  catch (e) { return ''; }
}

export async function claimName(typed, rank) {
  const name = clean(typed), key = nameKey(name);
  if (!key) return { ok: false, why: 'Type a name.', suggestion: '' };
  const bad = badWord(name); if (bad) return { ok: false, why: bad, suggestion: '' };
  if (!(rank > 0)) return { ok: true, name, checked: false };
  const unchecked = { ok: true, name, checked: false };
  try {
    return await within(5000, (async () => {
      const c = await connect(); if (!c) return unchecked;
      const { db, uid } = c;
      let all = await claims(db);
      const mine = all.find(x => x.id === uid);
      const no = () => ({ ok: false, why: `${name} is taken.`, suggestion: free(name, new Set(all.filter(x => x.id !== uid).map(x => x.key))) });
      const beaten = (list, me) => list.some(x => x.id !== uid && x.key === key && (!me || earlier(x, me)));
      if (mine?.key === key && !beaten(all, mine)) return { ok: true, name, checked: true };
      if (beaten(all)) return no();
      // a short lease on the name, so two people finishing at the same moment cannot both get it
      const lease = await db.doc('namelocks/' + key).acquire({ holder: uid, ttlMs: 2000 }).catch(() => null);
      if (lease && !lease.acquired) return no();
      all = await claims(db);
      if (beaten(all)) return no();
      const me = { name, key, at: Date.now() };
      await db.doc('names/' + uid).set(me);
      all = await claims(db);
      if (beaten(all, { ...me, id: uid })) {
        await (mine ? db.doc('names/' + uid).set({ name: mine.name, key: mine.key, at: mine.at }) : db.doc('names/' + uid).delete());
        return no();
      }
      return { ok: true, name, checked: true };
    })());
  } catch (e) { return unchecked; }
}
