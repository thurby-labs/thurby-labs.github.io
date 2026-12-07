// Firebase bridge for The Thurby 75.
// The app was first built for Claude's artifact runtime, which exposes claude.use("db") and claude.use("user").
// This file gives it the same small surface on top of Firebase Auth (Google sign-in) and Cloud Firestore,
// so index.html needs no other changes. DRAFT: written without a live Firebase project. Test before relying on it.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore, doc, collection, setDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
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

// Sign-in gate shown until a Google account is signed in.
const gate = document.createElement('div');
gate.id = 'gate';
gate.style.cssText = 'position:fixed;inset:0;z-index:50;background:#14213D;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font-family:Inter,system-ui,sans-serif';
gate.innerHTML = '<h1 style="margin:0;font:800 40px/1.05 \'Bricolage Grotesque\',sans-serif">Thurby <span style="background:#FFB703;color:#14213D;border-radius:10px;padding:0 8px">75</span></h1>'
  + '<p style="margin:0;max-width:30ch;color:#DDE3EF">Sign in with your own Google account. Dad adds each account to the family list.</p>'
  + '<button id="gate-btn" style="min-height:48px;padding:0 22px;border:none;border-radius:12px;background:#FFB703;color:#14213D;font-weight:800;font-size:16px;cursor:pointer">Sign in with Google</button>'
  + '<p id="gate-err" role="alert" style="margin:0;min-height:1.5em;color:#FFB4B4;font-size:14px"></p>';
document.body.appendChild(gate);
gate.querySelector('#gate-btn').addEventListener('click', async () => {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { gate.querySelector('#gate-err').textContent = 'Sign-in did not finish. Try again.'; }
});

let ready = false;
onAuthStateChanged(auth, u => {
  if (u) {
    gate.style.display = 'none';
    if (!ready) {
      ready = true;
      window.__fbReady({ db, user: { id: async () => u.uid, can: async () => null } });
    }
  } else {
    gate.style.display = 'flex';
  }
});

// Handy from the browser console while testing.
window.thurbySignOut = () => signOut(auth).then(() => location.reload());
