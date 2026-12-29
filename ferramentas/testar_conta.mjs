// Confere excluir a própria conta (firebase/conta.js) com um Firebase de mentira: confirma quem é, apaga o cadastro e só então o login.
// Uso: node ferramentas/testar_conta.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
globalThis.passos = []; globalThis.falha = null;
const falso = `
const p = (s) => { if (falha === s) throw new Error(s); passos.push(s); };
export const getAuth = () => ({ currentUser: { email: "Pessoa@Exemplo.com" } });
export class GoogleAuthProvider { static credential = (t) => t; }
export const reauthenticateWithCredential = async () => p("confirma"), deleteUser = async () => p("login");
export const doc = (a, ...c) => c.join("/");
export const writeBatch = () => { const l = []; return { delete: (x) => l.push(x), commit: async () => p("apaga " + l.sort().join(" ")) }; };
const n = () => null; export const getApps = () => [];
export { n as initializeApp, n as initializeFirestore, n as getFirestore, n as onAuthStateChanged, n as signInWithCredential, n as signOut, n as getDoc, n as getDocs,
  n as setDoc, n as updateDoc, n as deleteDoc, n as addDoc, n as collection, n as serverTimestamp, n as onSnapshot, n as query, n as orderBy, n as limit, n as runTransaction, n as snapshotEqual };`;
registerHooks({
  resolve: (e, c, prox) => (e.startsWith("https://www.gstatic.com/") ? { url: "data:text/javascript," + encodeURIComponent(falso), shortCircuit: true } : prox(e, c)),
  load: (u, c, prox) => (/\/firebase\/[\w-]+\.js$/.test(u) ? prox(u, { ...c, format: "module" }) : prox(u, c)),
});
const el = { style: {}, setAttribute() {} };
Object.assign(globalThis, { document: { getElementById: () => el }, location: { pathname: "/" }, addEventListener() {}, window: globalThis });
const { excluirMinhaConta } = await import("../firebase/conta.js");
const APAGA = "apaga acessos/pessoa@exemplo.com solicitacoes/pessoa@exemplo.com usuarios/pessoa@exemplo.com";
await excluirMinhaConta("t");
assert.deepEqual(passos, ["confirma", APAGA, "login"]);
passos.length = 0; falha = "confirma";                       // outra conta ou janela fechada: nada é apagado
await assert.rejects(excluirMinhaConta("t")); assert.deepEqual(passos, []);
console.log("ok");
