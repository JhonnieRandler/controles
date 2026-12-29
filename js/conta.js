/* Botão Entrar / conta no topo e a janela de login com o Google. Usado por todos os controles.
   Login único: os controles da obra ficam no mesmo endereço (jhonnierandler.github.io), então a sessão do
   Firebase é a mesma; a marca "dragagem.conta" avisa a outra página que há alguém logado neste navegador.
   O botão é o oficial do Google (accounts.google.com/gsi/client), baixado só quando alguém clica em
   Entrar; o módulo de login do Firebase (firebase/conta.js) só vem para quem clica ou já entrou antes
   neste navegador. Entrar e sair recarregam a página no modo certo. */
import { esquecer, marcar, PERFIS, verComo } from "./sessao.js";

const URL_CONTROLES = new URL("../", import.meta.url).href;   // este arquivo mora em controles/js: um nível acima é a página de controles
const URL_PRIV = URL_CONTROLES + "privacidade.html";
const VERSAO = new URL(import.meta.url).searchParams.get("v") || "local";   // o ?v= do index.html de cada site
const EMAIL_PROBLEMAS = "";   // vazio: "Relatar problema" leva ao contato da Política de Privacidade
/** "Relatar problema" abre um e-mail já com o que ajuda a achar o erro; montado no clique, com a aba em que a pessoa está. */
function ligarRelatar() {
  const a = document.querySelector("[data-relatar]");
  if (EMAIL_PROBLEMAS) a.addEventListener("click", () => {
    const aba = document.querySelector(".abas button.on")?.textContent.trim();
    const texto = ["O que aconteceu:", "", "", "O que você esperava:", "", "", "(Se puder, anexe um print da tela.)", "",
      `Página: ${location.href}`, ...(aba ? [`Aba: ${aba}`] : []), `Versão: ${VERSAO}`, `Navegador: ${navigator.userAgent}`].join("\r\n");
    a.href = `mailto:${EMAIL_PROBLEMAS}?subject=${encodeURIComponent(`Problema em ${document.title}`)}&body=${encodeURIComponent(texto)}`;
  });
}
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const fb = () => import("../firebase/conta.js");
const NOME_PAPEL = { admin: "administrador", gestao: "gestão", campo: "produção", fiscal: "fiscal" };
const PAPEL_LONGO = { admin: "Administrador (edita tudo e gerencia acessos)", gestao: "Gestão (vê tudo, inclusive a tendência e o planejamento, sem editar)", campo: "Produção (lança o que estiver marcado: estacas, armação, concretagem e/ou pré-moldados)", fiscal: "Fiscal (vê o executado e as medidas, sem planejamento nem texto interno)" };
const LEGADO = { editor: "admin", cronograma: "gestao", gerente: "gestao", producao: "campo" };   // pedidos antigos
const longo = (p) => PAPEL_LONGO[LEGADO[p] || p] || p;
const DESC_PAPEL = { admin: "Edita tudo e gerencia os acessos.", gestao: "Vê tudo, inclusive a tendência e o planejamento, sem editar.", campo: "Lança o que estiver marcado no seu acesso.", fiscal: "Vê o executado e as medidas, sem o planejamento." };
const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = { controles: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", acessos: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  sair: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9", ver: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", seta: "m9 6 6 6-6 6" };
const PEDIVEIS = ["campo", "gestao", "admin"];   // os perfis não são uma escada: o pedido troca o acesso atual
const GSI_URL = "https://accounts.google.com/gsi/client";

const ERROS = {
  "auth/network-request-failed": "Sem conexão com o servidor de login.",
  "auth/operation-not-allowed": "O login com o Google não está ativado no Firebase (Authentication › Método de login).",
  "auth/invalid-credential": "O Google não confirmou o login. Tente de novo.",
  "auth/user-disabled": "Esta conta foi desativada no Firebase.",
  "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
  "auth/user-mismatch": "Esta não é a conta que está aberta aqui. Escolha a mesma conta Google.",
  "permission-denied": "Sem permissão para esta alteração.",
};
const msgErro = (e) => ERROS[e?.code] || e?.message || String(e);

const HTML = `
<dialog id="dlgConta" class="dlgConta">
  <form id="fConta" method="dialog">
    <div class="head"><h2 id="contaTit">Entrar</h2><button class="btn" value="x" formnovalidate aria-label="Fechar">×</button></div>
    <div id="contaSub" class="sub"></div>
    <div id="gBotao" class="gBotao"></div>
    <label data-c="nome">Seu nome <span class="ctNome"><input name="nome" maxlength="80" autocomplete="name"><button class="btn primary" id="btnContaOk" value="ok" hidden>Salvar</button></span></label>
    <div id="contaPedido" class="contaPedido" hidden></div>
    <p id="contaAviso" class="sub ctAviso">Ao entrar, guardamos seu nome, e-mail, foto e a data do último acesso, só para controlar quem vê e edita. <a href="${URL_PRIV}">Política de Privacidade</a></p>
    <details id="contaPriv" class="contaPedido ctPriv" hidden><summary>Privacidade e meus dados</summary>
      <p class="sub">Veja na <a href="${URL_PRIV}">Política de Privacidade</a> o que é guardado e por quê.</p>
      <div class="acoes"><button type="button" class="btn" id="btnMeusDados">Baixar meus dados</button><button type="button" class="btn" id="btnExcluirConta">Excluir minha conta</button></div>
      <div id="excConfirma" hidden></div></details>
    <div class="resImp" id="contaRes" role="status"></div>
    <button type="button" class="ctLin ctSair" id="contaSair" hidden>${icone(IC.sair)}<span>Sair da conta</span></button>
  </form>
</dialog>`;

let gsi = null;                                           // carrega o script do Google uma vez só
const carregarGsi = () => gsi || (gsi = new Promise((ok, erro) => {
  if (window.google?.accounts?.id) return ok(window.google.accounts.id);
  const s = document.createElement("script");
  s.src = GSI_URL; s.async = true;
  s.onload = () => (window.google?.accounts?.id ? ok(window.google.accounts.id) : erro(new Error("botão do Google indisponível")));
  s.onerror = () => { gsi = null; erro(new Error("não foi possível falar com accounts.google.com (rede ou bloqueador)")); };
  document.head.appendChild(s);
}));

/** entrar: texto da janela de login; semAcesso: o que vê quem não tem perfil. */
export function montar(ses, {
  entrar = "Entre com a sua conta Google. O Painel é aberto a todos; o login libera o que o seu acesso permite (o administrador cadastra o seu e-mail em Acessos, na página de controles).",
  semAcesso = "só o Painel" } = {}) {
  // acabamento: a logo leva à página de controles, o título volta ao topo; no celular o cabeçalho some ao rolar para baixo e volta ao rolar para cima
  const marca = document.querySelector("header .marca"), cab = marca?.closest("header");
  if (marca) {
    const logo = marca.querySelector(".logo");
    if (logo && !document.getElementById("telaAcessos")) {        // na própria página de controles não há para onde voltar
      const a = Object.assign(document.createElement("a"), { className: "volta", href: URL_CONTROLES, title: "Todos os controles" });
      a.setAttribute("aria-label", "Todos os controles"); a.innerHTML = icone("m15 5-7 7 7 7"); logo.before(a); a.append(logo);
    }
    marca.addEventListener("click", (ev) => { if (!ev.target.closest("a")) scrollTo({ top: 0, behavior: "smooth" }); });
    let y0 = scrollY;
    addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - y0) < 6) return; cab.classList.toggle("esconde", y > y0 && y > cab.offsetHeight); y0 = y; }, { passive: true });
  }
  if (!document.querySelector(".rodPriv")) document.body.insertAdjacentHTML("beforeend", `<footer class="rodPriv"><span>Consórcio Santa Dulce</span><span>Versão ${VERSAO}</span><a href="${URL_PRIV}#contato" data-relatar>Relatar problema</a><a href="${URL_PRIV}">Política de Privacidade</a></footer>`);   // em controles/index.html já vem escrito na página
  ligarRelatar();
  const el = document.getElementById("conta");
  if (!el) return;
  document.body.insertAdjacentHTML("beforeend", HTML);
  // administrador vendo como outro perfil: faixa no topo para lembrar e voltar
  if (ses.verComo) {
    document.body.insertAdjacentHTML("afterbegin", `<div class="faixaVerComo">Você está vendo o app como <b>${esc(PERFIS[ses.verComo].nome)}</b> <button type="button" class="btn sec sm" id="btnVoltarAdmin">Voltar a administrador</button></div>`);
    document.getElementById("btnVoltarAdmin").onclick = () => verComo(null);
  }
  const dlg = document.getElementById("dlgConta"), f = document.getElementById("fConta"), res = document.getElementById("contaRes");
  const btnOk = document.getElementById("btnContaOk"), gBotao = document.getElementById("gBotao"), elsNome = f.querySelectorAll('[data-c="nome"]');
  const elPed = document.getElementById("contaPedido");
  const mostrarNome = (sim) => elsNome.forEach((e) => (e.hidden = !sim));

  const elSair = document.getElementById("contaSair");
  f.elements.nome.addEventListener("input", (ev) => (btnOk.hidden = ev.target.value.trim() === ev.target.defaultValue));   // só aparece se o nome mudou

  /** Botão do Google em alvo; aoConfirmar(C, idToken) roda depois que a pessoa escolhe a conta. */
  async function botaoGoogle(alvo, aoConfirmar) {
    res.textContent = "Carregando o botão do Google…";
    try {
      const [id, C] = await Promise.all([carregarGsi(), fb()]);
      id.initialize({
        client_id: C.GOOGLE_CLIENT_ID, ux_mode: "popup", auto_select: false, cancel_on_tap_outside: true, itp_support: true,
        callback: async (r) => { try { await aoConfirmar(C, r.credential); } catch (err) { res.innerHTML = `<span class="erro">${esc(msgErro(err))}</span>`; } },
      });
      alvo.innerHTML = "";
      const escuro = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      id.renderButton(alvo, { type: "standard", theme: escuro ? "filled_black" : "outline", size: "large", text: "signin_with", shape: "pill", locale: "pt-BR", width: 280 });
      res.textContent = "";
    } catch (err) { res.innerHTML = `<span class="erro">${esc(msgErro(err))}</span>`; }
  }

  const elPriv = document.getElementById("contaPriv"), elAviso = document.getElementById("contaAviso"), elExc = document.getElementById("excConfirma");
  document.getElementById("btnMeusDados").onclick = async () => {
    try {
      const d = await (await fb()).meusDados(), txt = JSON.stringify(d, (k, v) => (v && typeof v.seconds === "number" ? new Date(v.seconds * 1000).toISOString() : v), 2);
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([txt], { type: "application/json" })), download: "meus-dados-controles.json" });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
      res.innerHTML = `<span class="ok">Arquivo baixado.</span>`;
    } catch (err) { res.innerHTML = `<span class="erro">${esc(msgErro(err))}</span>`; }
  };
  document.getElementById("btnExcluirConta").onclick = () => {
    elExc.hidden = false;
    if ((ses.papelReal || ses.papel) === "admin") { elExc.innerHTML = `<p class="sub">Você é administrador. Peça a outro administrador para mudar o seu acesso antes de excluir a conta.</p>`; return; }
    elExc.innerHTML = `<p class="sub">Seu nome, e-mail, foto, acesso e pedidos serão apagados, e isso não pode ser desfeito. O histórico do que você lançou continua, só para o administrador. Para confirmar, escolha a sua conta:</p><div class="gBotao"></div>`;
    botaoGoogle(elExc.lastChild, async (C, token) => {
      res.textContent = "Excluindo…";
      await C.excluirMinhaConta(token);
      esquecer(ses.email); marcar(false); location.reload();
    });
  };

  async function abrirEntrar() {
    dlg.classList.remove("ctPerfil"); elSair.hidden = true; elPriv.hidden = true; elAviso.hidden = false;
    document.getElementById("contaTit").textContent = "Entrar";
    document.getElementById("contaSub").textContent = entrar;
    mostrarNome(false); elPed.hidden = true; gBotao.hidden = false;
    if (!dlg.open) dlg.showModal();
    await botaoGoogle(gBotao, async (C, token) => { res.textContent = "Entrando…"; await C.entrarComGoogle(token); marcar(true); location.reload(); });
  }

  function abrirPerfil() {
    const nome = ses.nome || ses.nomeGoogle || ses.email, real = ses.papelReal || ses.papel;
    dlg.classList.add("ctPerfil"); elSair.hidden = false; elSair.onclick = sair; elPriv.hidden = false; elPriv.open = false; elExc.hidden = true; elAviso.hidden = true;
    document.getElementById("contaTit").textContent = "Sua conta";
    document.getElementById("contaSub").innerHTML = `<div class="ctEu">${ses.foto ? `<img src="${esc(ses.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="ctIni" aria-hidden="true">${esc(nome[0].toUpperCase())}</span>`}
        <div><b class="ctQuem">${esc(nome)}</b><span class="ctMail">${esc(ses.email)}</span></div></div>
      <p class="ctPapel"><b class="contaPapel${ses.papel ? "" : " pedir"}">${esc(ses.papel ? NOME_PAPEL[ses.papel] : "sem acesso")}</b> ${esc(ses.papel ? DESC_PAPEL[ses.papel] : `Você vê ${semAcesso}.`)}</p>
      <div class="ctLista">`
      + (document.getElementById("telaAcessos") ? "" : `<a class="ctLin" href="${URL_CONTROLES}">${icone(IC.controles)}<span>Todos os controles</span>${icone(IC.seta)}</a>`
        + (ses.papel === "admin" ? `<a class="ctLin" href="${URL_CONTROLES}#acessos">${icone(IC.acessos)}<span>Gerenciar acessos</span>${icone(IC.seta)}</a>` : ""))
      + (real === "admin" ? `<label class="ctLin">${icone(IC.ver)}<span>Ver como<small>Só nesta aba</small></span>
        <select id="selVerComo">${[["", "Administrador"], ...Object.entries(PERFIS).map(([v, p]) => [v, p.nome])]
          .map(([v, n]) => `<option value="${v}"${(ses.verComo || "") === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : "") + `</div>`;
    document.getElementById("selVerComo")?.addEventListener("change", (ev) => verComo(ev.target.value));
    mostrarNome(!!ses.papel); gBotao.hidden = true; res.textContent = "";
    f.elements.nome.value = f.elements.nome.defaultValue = ses.nome || ses.nomeGoogle || ""; btnOk.hidden = true;
    desenharPedido();
    if (!dlg.open) dlg.showModal();
  }

  /* ---------- pedido de acesso ---------- */
  const fDt = (t) => (t && typeof t.toDate === "function" ? t.toDate().toLocaleDateString("pt-BR") : "");
  function desenharPedido() {
    if (ses.papelReal) { elPed.hidden = true; return; }   // administrador vendo como outro perfil: sem pedido de acesso
    const acima = ses.papel === "admin" ? [] : PEDIVEIS.filter((k) => k !== ses.papel);
    const p = ses.pedido;
    if (!acima.length && p?.status !== "pendente") { elPed.hidden = true; return; }
    elPed.hidden = false;
    if (p?.status === "pendente") {
      elPed.innerHTML = `<h3>Pedido de acesso</h3><p class="pedEstado pend">Você pediu <b>${esc(longo(p.papel))}</b>${fDt(p.em) ? ` em ${fDt(p.em)}` : ""}. Aguardando um administrador.</p>
        <div class="acoes" style="justify-content:flex-end"><button type="button" class="btn" id="btnPedCancelar">Cancelar pedido</button></div>`;
      document.getElementById("btnPedCancelar").onclick = async (e) => {
        const b = e.currentTarget; b.disabled = true;
        try { await (await fb()).cancelarPedido(); ses.pedido = null; desenharPedido(); atualizarTopo(); res.innerHTML = `<span class="ok">Pedido cancelado.</span>`; }
        catch (err) { res.innerHTML = `<span class="erro">${esc(msgErro(err))}</span>`; b.disabled = false; }
      };
      return;
    }
    const ant = p
      ? `<p class="pedEstado ${p.status === "aceita" ? "ok" : "rec"}">Seu pedido de <b>${esc(longo(p.papel))}</b> foi ${p.status === "aceita" ? "aceito" : "recusado"}${fDt(p.respondido) ? ` em ${fDt(p.respondido)}` : ""}${p.resposta ? `: “${esc(p.resposta)}”` : "."}</p>` : "";
    elPed.innerHTML = `${ses.papel ? `${ant}<details><summary>Pedir outro acesso</summary><p class="sub">O novo acesso substitui o atual.</p>` : `<h3>Pedir acesso</h3>${ant}`}
      <label>Acesso <select id="pedPapel">${acima.map((k) => `<option value="${k}">${esc(longo(k))}</option>`).join("")}</select></label>
      ${ses.papel ? "" : `<label>Seu nome <input id="pedNome" maxlength="80" autocomplete="name" value="${esc(ses.nomeGoogle || "")}"></label>`}
      <label>Para quê? <span class="sub">(opcional)</span><textarea id="pedMotivo" rows="2" maxlength="500" placeholder="Ex.: sou do planejamento e acompanho o cronograma"></textarea></label>
      <div class="acoes" style="justify-content:flex-end"><button type="button" class="btn primary" id="btnPedir">Enviar pedido</button></div>${ses.papel ? "</details>" : ""}`;
    document.getElementById("btnPedir").onclick = async (e) => {
      const b = e.currentTarget, papel = document.getElementById("pedPapel").value;
      const nome = document.getElementById("pedNome")?.value ?? ses.nome ?? ses.nomeGoogle;
      b.disabled = true; b.textContent = "Enviando…";
      try {
        await (await fb()).solicitarAcesso(papel, document.getElementById("pedMotivo").value, nome);
        ses.pedido = { papel, status: "pendente" }; desenharPedido(); atualizarTopo();
        res.innerHTML = `<span class="ok">Pedido enviado. Um administrador vai aceitar ou recusar; quando aceitar, recarregue a página.</span>`;
      } catch (err) { res.innerHTML = `<span class="erro">${esc(msgErro(err))}</span>`; b.disabled = false; b.textContent = "Enviar pedido"; }
    };
  }

  f.addEventListener("submit", async (e) => {
    if (e.submitter?.value !== "ok") return;
    e.preventDefault();
    btnOk.disabled = true; res.textContent = "Salvando…";
    try { await (await fb()).salvarMeuNome(f.elements.nome.value); location.reload(); }
    catch (err) { res.innerHTML = `<span class="erro">${esc(msgErro(err))}</span>`; }
    finally { btnOk.disabled = false; }
  });

  const sair = async () => {
    try { window.google?.accounts?.id?.disableAutoSelect(); await (await fb()).sair(); }
    finally { esquecer(ses.email); marcar(false); location.reload(); }
  };

  // ---------- topo da página ----------
  if (ses.erro) {                                   // a leitura do acesso falhou: não é "sem acesso"
    document.body.insertAdjacentHTML("afterbegin", `<div class="faixaVerComo" role="alert">Falha de conexão ao conferir o seu acesso: a página abriu como visitante. <button type="button" class="btn sec sm" id="btnTentar">Tentar de novo</button></div>`);
    document.getElementById("btnTentar").onclick = () => location.reload();
    el.innerHTML = ses.email ? `<button class="btn" id="btnSair">Sair</button>` : `<button class="btn" id="btnEntrar">Entrar</button>`;
    el.firstChild.onclick = ses.email ? sair : abrirEntrar;
    return;
  }
  if (!ses.email) {
    el.innerHTML = `<button class="btn" id="btnEntrar">Entrar</button>`;
    document.getElementById("btnEntrar").onclick = abrirEntrar;
    return;
  }
  const foto = ses.foto ? `<img class="contaFoto" src="${esc(ses.foto)}" alt="" referrerpolicy="no-referrer">` : "";
  function atualizarTopo() {
    const pend = ses.pedido?.status === "pendente";
    const papel = ses.papel ? NOME_PAPEL[ses.papel] : pend ? "acesso pedido" : "pedir acesso";
    el.innerHTML = `<button class="lnk contaEu" id="btnPerfil" title="${esc(ses.email)} — ${ses.papel ? "seu nome e pedido de mais acesso" : "pedir acesso ao cronograma ou à edição"}">${foto}<span class="contaNome">${esc(ses.nome || ses.nomeGoogle || ses.email)}</span><b class="contaPapel${ses.papel ? "" : " pedir"}">${esc(papel)}</b></button>`
      + `<button class="btn" id="btnSair">Sair</button>`;
    document.getElementById("btnSair").onclick = sair;
    document.getElementById("btnPerfil").onclick = abrirPerfil;
  }
  atualizarTopo();
  // resposta nova do administrador: mostra uma vez
  const p = ses.pedido;
  if (p && p.status !== "pendente") {
    const chave = `dragagem.pedido:${ses.email}:${p.status}:${p.respondido?.toMillis?.() || ""}`;
    let visto = false; try { visto = localStorage.getItem(chave) === "1"; localStorage.setItem(chave, "1"); } catch (e) {}
    if (!visto) abrirPerfil();
  }
}
