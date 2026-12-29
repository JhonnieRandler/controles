/* Começo comum das páginas: sessão de login e carga de scripts. Usado por todos os controles
   (os sites ficam no mesmo endereço, então ../controles/ é o repositório "controles"). */
// marca de que alguém já entrou neste navegador; as duas chaves valem em todos os controles
const MARCAS = ["dragagem.conta", "otws.conta"];
export const jaEntrou = () => { try { return MARCAS.some((k) => localStorage.getItem(k) === "1"); } catch (e) { return false; } };
export const marcar = (sim) => { try { MARCAS.forEach((k) => (sim ? localStorage.setItem(k, "1") : localStorage.removeItem(k))); if (!sim) localStorage.removeItem("otws.gerencial"); } catch (e) {} };

// o Google Analytics foi desligado (LGPD): apaga os cookies que ele deixou em quem já visitou os sites
for (const c of document.cookie.split("; ")) { const n = c.split("=")[0];
  if (/^_ga(_|$)/.test(n)) for (const d of ["", `;domain=${location.hostname}`]) document.cookie = `${n}=;max-age=0;path=/${d}`; }
/** Esquece neste aparelho as marcas que levam o e-mail da pessoa. */
export const esquecer = (email) => { try { Object.keys(localStorage).filter((k) => k.includes(email)).forEach((k) => localStorage.removeItem(k)); } catch (e) {} };

/** Perfis que o administrador pode simular ("Ver como", na janela da conta). Vale em todos os controles, só nesta aba do
    navegador: o que aparece, o que é lido e os botões de gravar seguem o perfil escolhido. */
const VER_COMO = "otws.verComo";
export const PERFIS = {
  gestao: { nome: "Gestão", papel: "gestao" },
  gerencia: { nome: "Gestão com o Gerencial", papel: "gestao", gerencial: true },
  campo: { nome: "Produção (tudo)", papel: "campo", pode: ["estacas", "armacao", "concretagem", "premoldados"] },
  "campo-arm": { nome: "Produção (armação e concretagem)", papel: "campo", pode: ["armacao", "concretagem"] },
  fiscal: { nome: "Fiscal", papel: "fiscal" },
  publico: { nome: "Público (sem login)", papel: null },
};
/** Aplica o perfil simulado à sessão. Só para administrador: para os demais a marca não muda nada. */
export function comoPerfil(ses) {
  let v = null; try { v = sessionStorage.getItem(VER_COMO); } catch (e) {}
  if (ses.papel !== "admin" || !Object.hasOwn(PERFIS, v || "")) return ses;
  const { papel, pode = [], gerencial = false } = PERFIS[v];
  return { ...ses, papelReal: "admin", verComo: v, papel, pode, gerencial };
}
export function verComo(v) {
  try { v ? sessionStorage.setItem(VER_COMO, v) : sessionStorage.removeItem(VER_COMO); } catch (e) {}
  location.reload();
}

/** Sessão atual. Quem nunca entrou neste navegador não baixa o módulo de login. */
export async function lerSessao() {
  const vazia = { email: null, papel: null, verificado: false };
  if (!jaEntrou()) return vazia;
  try { return comoPerfil(await (await import("../firebase/conta.js")).sessao()); }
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
