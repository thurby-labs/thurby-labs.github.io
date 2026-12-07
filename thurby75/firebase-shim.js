// Firebase bridge for The Thurby 75.
// The app was first built for Claude's artifact runtime, which exposes claude.use("db") and claude.use("user").
// This file gives it the same small surface on top of Firebase Auth (Google sign-in) and Cloud Firestore,
// plus user.pid(): which family member the signed-in account is.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore, doc, collection, setDoc, getDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

// Paste the web app config from Firebase console > Project settings > Your apps.
const firebaseConfig = {
  apiKey: 'AIzaSyC8WX9rLjmVe7UWBmBd7mnYFSZEWIwJcD0',
  authDomain: 'www.thurby-labs.com',
  projectId: 'thurby75-41a4d',
  appId: '1:592292694706:web:4b010cef1bc4dfeb0457ab'
};

const app = initializeApp(firebaseConfig);
const fs = getFirestore(app);
const auth = getAuth(app);

const meta = m => ({ fromCache: !!m.fromCache, hasPendingWrites: !!m.hasPendingWrites });
const wrapDoc = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: meta(s.metadata) });
// The app branches on these codes: invalid_argument means "no write access", anything else is treated as transient.
const mapErr = e => ({ code: e && e.code === 'permission-denied' ? 'invalid_argument' : 'unavailable', message: (e && e.message) || 'Firestore error' });

const db = {
  doc: path => ({
    set: data => setDoc(doc(fs, path), data).catch(e => { throw mapErr(e); }),
    onSnapshot: (next, err) => onSnapshot(doc(fs, path), { includeMetadataChanges: true },
      s => next(wrapDoc(s)), e => err && err(mapErr(e)))
  }),
  collection: path => ({
    onSnapshot: (next, err) => onSnapshot(collection(fs, path), { includeMetadataChanges: true },
      q => next({ docs: q.docs.map(wrapDoc), size: q.size, empty: q.empty, metadata: meta(q.metadata) }),
      e => err && err(mapErr(e)))
  })
};

// Sign-in gate. index.html ships it already showing a "Loading" splash, so the app never shows
// before we know who is signed in. Here we switch it to the sign-in button when nobody is.
const gate = document.getElementById('gate');
const gateBtn = gate.querySelector('#gate-btn'), gateMsg = gate.querySelector('#gate-msg'), gateErr = gate.querySelector('#gate-err');
const showGate = (mode, err) => {
  gate.style.display = mode === 'hide' ? 'none' : 'flex';
  gateBtn.hidden = mode !== 'signin';
  gateMsg.textContent = mode === 'signin' ? 'Sign in with your own Google account. Dad adds each account to the family list.' : 'Loading…';
  gateErr.textContent = err || '';
};
gateBtn.addEventListener('click', async () => {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { gateErr.textContent = 'Sign-in did not finish. Try again.'; }
});

// Each Google account is one person (dad, mom, halsey or hattie). The mapping lives only in the
// Firestore rules, so the app claims members/{uid} by trying each person; the rules accept only the right one.
const PIDS = ['dad', 'mom', 'halsey', 'hattie'];
async function whoAmI(u) {
  const key = 't75-pid-' + u.uid;
  try { const c = localStorage.getItem(key); if (PIDS.includes(c)) return c; } catch (e) {}
  const ref = doc(fs, 'members/' + u.uid);
  let pid = null;
  try { const s = await getDoc(ref); if (s.exists() && PIDS.includes(s.data().pid)) pid = s.data().pid; }
  catch (e) { if (e && e.code === 'permission-denied') return null; throw e; }
  if (!pid) for (const p of PIDS) { try { await setDoc(ref, { pid: p }); pid = p; break; } catch (e) {} }
  if (pid) try { localStorage.setItem(key, pid); } catch (e) {}
  return pid;
}

let ready = false, lastErr = '';
onAuthStateChanged(auth, async u => {
  if (!u) { showGate('signin', lastErr); lastErr = ''; return; }
  if (ready) { showGate('hide'); return; }
  showGate('loading');
  let pid;
  try { pid = await whoAmI(u); }
  catch (e) { showGate('loading', 'Could not reach the family data. Check your connection and reload.'); return; }
  if (!pid) { lastErr = 'This Google account is not on the family list. Ask Dad to add it, then sign in again.'; await signOut(auth); return; }
  ready = true;
  window.__fbReady({ db, user: { id: async () => u.uid, pid: async () => pid, can: async () => null } });
  showGate('hide');
});

// Handy from the browser console while testing.
window.thurbySignOut = () => signOut(auth).then(() => location.reload());
