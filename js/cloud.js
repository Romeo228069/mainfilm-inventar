/* Mainfilm Inventar · Verbindung zur gemeinsamen Datenbank (Firebase Auth + Firestore).
   Dieselbe Schnittstelle wie lokalDB() in app.js. Die App kennt nur diese Funktionen, nie Firestore direkt.
   Firestore hält eine Kopie im Gerät (persistentLocalCache): Die App öffnet und bucht auch ohne Netz,
   Änderungen gehen raus, sobald wieder Empfang da ist. */
const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
const SAMML = ['items', 'werte', 'out', 'mel', 'ev', 'bed', 'miet', 'mietkat', 'sets', 'team', 'meta'];
const EV_GRENZE = 400; // Verlauf: nur die jüngsten Einträge live halten, das spart Lesezugriffe

export async function verbinde(cfg) {
  const [{ initializeApp }, A, F] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app); auth.languageCode = 'de';
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }), ignoreUndefinedProperties: true }); }
  catch (e) { db = F.getFirestore(app); }

  let status = () => {}, wartend = 0, online = navigator.onLine;
  const melde = () => status({ online, wartend });
  addEventListener('online', () => { online = true; melde(); });
  addEventListener('offline', () => { online = false; melde(); });
  const abos = [];
  const nutzer = () => { const u = auth.currentUser; return u ? { mail: (u.email || '').toLowerCase(), ok: u.emailVerified, uid: u.uid } : null; };
  const rueckruf = { an: () => {} };

  const api = {
    modus: 'firebase',
    nutzer,
    beiStatus(f) { status = f; melde(); },
    beiAnmeldung(f) { rueckruf.an = f; A.onAuthStateChanged(auth, () => f(nutzer())); },
    async anmelden(mail, pw) { await A.signInWithEmailAndPassword(auth, mail, pw); },
    async registrieren(mail, pw) {
      const c = await A.createUserWithEmailAndPassword(auth, mail, pw);
      await A.sendEmailVerification(c.user, { url: location.origin + location.pathname });
      rueckruf.an(nutzer());
    },
    async bestaetigungSenden() { if (auth.currentUser) await A.sendEmailVerification(auth.currentUser, { url: location.origin + location.pathname }); },
    async passwortVergessen(mail) { await A.sendPasswordResetEmail(auth, mail, { url: location.origin + location.pathname }); },
    async neuLaden() { const u = auth.currentUser; if (!u) return rueckruf.an(null); await u.reload(); await u.getIdToken(true); rueckruf.an(nutzer()); },
    async abmelden() {
      for (const a of abos.splice(0)) try { a(); } catch (e) {}
      await A.signOut(auth);
      try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch (e) {}
      try { for (const k of ['mfinv.ich']) localStorage.removeItem(k); } catch (e) {}
      location.hash = ''; location.reload();
    },
    async mitglied(mail) {
      const s = await F.getDoc(F.doc(db, 'team', mail));
      return s.exists() ? s.data() : null;
    },
    async setupDa() { return (await F.getDoc(F.doc(db, 'meta', 'setup'))).exists(); },
    async einrichten(mail, name) {
      const b = F.writeBatch(db);
      b.set(F.doc(db, 'team', mail), { rolle: 'admin', aktiv: true, name, seit: Date.now(), von: mail });
      b.set(F.doc(db, 'meta', 'setup'), { am: Date.now(), von: mail });
      await b.commit();
    },
    // Alle Sammlungen live halten. Löst auf, sobald jede Sammlung einmal geliefert hat (aus dem Netz oder aus der Gerätekopie).
    abonnieren(opt, f, fehler) {
      for (const a of abos.splice(0)) try { a(); } catch (e) {}
      const namen = SAMML.filter(n => n !== 'werte' || opt.admin);
      return new Promise(res => {
        const offen = new Set(namen); let fertig = false;
        const done = n => { offen.delete(n); if (!offen.size && !fertig) { fertig = true; res(); } };
        setTimeout(() => { if (!fertig) { fertig = true; res(); } }, 9000); // ohne Netz und ohne Kopie nicht ewig warten
        for (const n of namen) {
          if (n === 'meta') { // nur das Dokument meta/inv; eine Abfrage über die ganze Sammlung ließen die Regeln nicht zu
            abos.push(F.onSnapshot(F.doc(db, 'meta', 'inv'), s => { f('meta', [{ typ: s.exists() ? 'mod' : 'del', id: 'inv', data: s.data() || {} }]); done(n); }, e => { console.error(n, e); done(n); fehler && fehler(e); }));
            continue;
          }
          const q = n === 'ev' ? F.query(F.collection(db, 'ev'), F.orderBy('ts', 'desc'), F.limit(EV_GRENZE)) : F.collection(db, n);
          abos.push(F.onSnapshot(q, { includeMetadataChanges: false }, snap => {
            const l = snap.docChanges().map(ch => ({ typ: ch.type === 'removed' ? 'del' : ch.type === 'added' ? 'add' : 'mod', id: ch.doc.id, data: ch.doc.data() }));
            if (l.length) f(n, l);
            done(n);
          }, e => { console.error(n, e); done(n); fehler && fehler(e); }));
        }
      });
    },
    // Schreiben in Stapeln. Ohne Netz landet es in der Gerätekopie und geht später raus.
    schreiben(ops) {
      for (let k = 0; k < ops.length; k += 400) {
        const b = F.writeBatch(db);
        for (const o of ops.slice(k, k + 400)) {
          const ref = F.doc(db, o.c, o.id);
          if (o.typ === 'del') b.delete(ref);
          else if (o.typ === 'set') b.set(ref, o.data);
          else { const d = {}; for (const [x, v] of Object.entries(o.data)) d[x] = v && v.loesch ? F.deleteField() : v; b.set(ref, d, { merge: true }); }
        }
        wartend++; melde();
        b.commit().then(() => { wartend--; melde(); }, e => { wartend--; melde(); console.error(e); window.dispatchEvent(new CustomEvent('mf-schreibfehler', { detail: e })); });
      }
    },
    async foto(k) { const s = await F.getDoc(F.doc(db, 'fotos', k)); return s.exists() ? s.data().d : null; },
    fotoSchreiben(k, d) {
      if (!d || d.length > 950000) return; // eine Firestore-Seite fasst knapp 1 MB
      wartend++; melde();
      F.setDoc(F.doc(db, 'fotos', k), { d, ts: Date.now() }).then(() => { wartend--; melde(); }, e => { wartend--; melde(); console.error(e); });
    }
  };
  return api;
}
