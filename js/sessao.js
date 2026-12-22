/* Começo comum das páginas: sessão de login e carga de scripts. Usado por todos os controles
   (os sites ficam no mesmo endereço, então ../controles/ é o repositório "controles"). */
// marca de que alguém já entrou neste navegador; as duas chaves valem em todos os controles
const MARCAS = ["dragagem.conta", "otws.conta"];
export const jaEntrou = () => { try { return MARCAS.some((k) => localStorage.getItem(k) === "1"); } catch (e) { return false; } };
export const marcar = (sim) => { try { MARCAS.forEach((k) => (sim ? localStorage.setItem(k, "1") : localStorage.removeItem(k))); } catch (e) {} };

/** Sessão atual. Quem nunca entrou neste navegador não baixa o módulo de login. */
export async function lerSessao() {
  const vazia = { email: null, papel: null, verificado: false };
  if (!jaEntrou()) return vazia;
  try { return await (await import("../firebase/conta.js")).sessao(); }
  catch (e) { console.warn("Login:", e); return { ...vazia, erro: e }; }
}

/** Carrega um script comum (não módulo) uma vez só; se falhar, a próxima chamada tenta de novo. */
const scripts = new Map();
export function script(src) {
  if (!scripts.has(src)) scripts.set(src, new Promise((ok, erro) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => { scripts.delete(src); erro(new Error("não foi possível carregar " + src)); };
    document.body.appendChild(s);
  }));
  return scripts.get(src);
}

/** Leitor de planilhas (SheetJS), baixado só na hora de usar. Uma cópia para todos os controles. */
export const carregarXLSX = () => script(new URL("./xlsx-0.20.3.full.min.js", import.meta.url).href).then(() => window.XLSX);
/** Vista 3D (three.js): baixada depois que a página abre, para não atrasar a abertura. */
export const carregar3D = () => script("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js")
  .then(() => script("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"));
