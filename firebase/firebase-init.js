/* Firebase do projeto otws-csd — inicialização única, reutilizável por qualquer controle/aplicação.
   Uma cópia só, usada por todos os sites (../controles/firebase/); cada controle tem o seu módulo
   próprio (como dragagem.js) com o mapeamento dos dados.
   A apiKey do Firebase Web é pública por natureza: quem protege os dados são as regras do Firestore
   (firestore.rules). */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { initializeFirestore, getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

export const VERSAO_SDK = "13.4.0";
export const firebaseConfig = {
  apiKey: "AIzaSyBiTReqdLq8HfzmCq4gjkbhdc1OJLuN4Cc",
  authDomain: "otws-csd.firebaseapp.com",
  projectId: "otws-csd",
  storageBucket: "otws-csd.firebasestorage.app",
  messagingSenderId: "1052837386070",
  appId: "1:1052837386070:web:ff732925661b9800b968f7",
};

export const app = getApps()[0] || initializeApp(firebaseConfig);

// Banco "(default)" do Cloud Firestore. Campos undefined são ignorados em vez de dar erro.
export const db = (() => {
  try { return initializeFirestore(app, { ignoreUndefinedProperties: true }); }
  catch (e) { return getFirestore(app); }      // já inicializado por outro módulo
})();

// Sem Google Analytics (LGPD). shortcut: função vazia só para páginas antigas ainda em cache; apagar depois de 2027-01.
export const ligarAnalytics = async () => null;
