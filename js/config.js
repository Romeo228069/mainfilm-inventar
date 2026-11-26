/* Mainfilm Inventar · Verbindung zur Datenbank.
   Firebase-Projekt „Mainfilm Inventar“ (mainfilm-inventar) unter der Organisation mainfilm.tv, angelegt am 26.11.2026.
   Die Webkonfiguration ist öffentlich und darf hier stehen, den Schutz übernehmen die Regeln in firestore.rules.
   Ohne apiKey läuft die App als Vorschau ohne Datenbank (Speicher nur im Browser). */
window.MF_VERSION = '43';
window.MF_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyBCAN8ojE6hBezFePzExiEcqWHP3pVPb2s',
    authDomain: 'mainfilm-inventar.firebaseapp.com',
    projectId: 'mainfilm-inventar',
    storageBucket: 'mainfilm-inventar.firebasestorage.app',
    messagingSenderId: '1005092982997',
    appId: '1:1005092982997:web:083bb81717250de617525c'
  }
};
