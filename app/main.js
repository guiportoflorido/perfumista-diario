// main.js — orquestra as telas: Hoje, Registrar e Ajustes (Coleção, Playbook e Histórico entram na fase 4).
import { rodar, avaliar, vivoAte, porque, sprays, CFG, FAIXAS, FAIXAS_CURTAS, OCASIOES, fmtH } from "../engine/index.js";
import { ajustes, salvarAjustes, AJUSTES_PADRAO, estadoDia, salvarDia, hojeISO } from "./store.js";
import { buscarPrevisao, buscarMetar, derivarClima, horaNum } from "./clima.js";
import { montarEntrada, OCAS_DIA, OCAS_NOITE, AMBIENTES, EXTRAS } from "./entrada.js";
import { configurado, chamar } from "./api.js";
import { fila, adicionar, descartar, enviar, planilhaCache, baixarPlanilha, limiteEdicao, editarRegistro, removerRegistro, exportarDiario } from "./registro.js";
import { lerTiers, lerDiario, aplicarTiers, aplicarMedicoes, MEDICOES_PADRAO, diarioUnificado, nomesRegistraveis } from "./planilha.js";
import { janelasPorFrasco, ajustarSprays, ehUso, usoPorDia, notaPorFrascoFaixa, sobrevivencia, resumoMes } from "./estatisticas.js";
import { telaColecao, telaPlaybook, telaHistorico, telaAnalises, idRegistro, periodo } from "./telas.js";
import { telaRoda } from "./roda.js";
import { deLinhasColecao, juntarFichas } from "./colecao.js";
import { gerarPlaybook, comparar } from "./playbook.js";
import { renomearFrascos, renomearFichas, renomearPlaybook } from "./nomes.js";
import { telaMapa } from "./mapa.js";
import { ROT_OC, OCAS_REGISTRO, OCAS_DO_SLOT, ordsDe, tocarOrd, mudarOrds, slotNome, slotBase, slotIcone, opcoesSlot, slotExpandido, listaFiltro } from "./util.js";
import { definirCores, arqTag, arqIcone, corArq, humorDoSlot, humorSVG } from "./icones.js";
import { ceuHTML, abrirRoleta, animarSpray, nomeDoDia, definirMateriais, ativarChacoalho, pedirMovimento, movimentoPedePermissao } from "./diversao.js";
import { chave as mercadoChave, telaMercado, fichaEditavel, camposAlterados, baseComTiers, deLinhas, linhasParaCriar, cachePlanilha, baixarMercado, criarNaPlanilha, editarNaPlanilha, adicionarNaPlanilha, removerNaPlanilha, fotoNoCache } from "./mercado.js";
import { contagens } from "./estatisticas.js";
import { decantesDaColecao, fichaAmostra, deLinhas as amostrasDeLinhas, juntar, semRegistro, camposAmostra, camposAvaliacaoMexidos, cacheAmostras, baixarAmostras,
  adicionarAmostra, editarAmostra, removerAmostra, novoId } from "./amostras.js";
import { ler, gravar } from "./store.js";
import { storiesDoMes, abrirWrapped, MESES } from "./wrapped.js";
import { fotoFicha, iconeFicha, fotoMini, fotoIcone, reduzirImagem, subirFoto, removerFotoPlanilha, iniciarFotos, prebaixarFotos } from "./fotos.js";

import { cena, reagirNota } from "./movimento.js";
import { telaDNA } from "./dna.js";
const dna = { dias: 90, mala: 5 };
import { aprender, personalizar, observar, painel, semana } from "./inteligencia.js";
import { universo, montarUniverso } from "./universo.js";
import { simular } from "./afinidade.js";
import { momentosDoDia, recentesDoMomento, somarDias } from "./momentos.js";
export const APP_VERSAO = "6.2";  // sobe a cada publicação: confere no topo da tela se o celular pegou a versão nova
const S = { motionOk: !movimentoPedePermissao() && "DeviceMotionEvent" in globalThis, aba: "hoje", frascos: [], frascosAtivos: [], frascosBia: [], avisosTiers: null, medidos: [], fichas: {}, versao: {}, prev: null, prevOffline: false,
  prevErro: null, metar: null, metarMotivo: null, clima: null, resultado: null, erroMotor: null, entrada: "", carregandoClima: true,
  sync: { estado: "ocioso", msg: "" }, hr: ler("hr", { preset: "tudo" }), tokenNovo: null, playbook: null, janelas: new Map(),
  filtro: ler("filtro", {}), pbFaixa: null, arquetipos: [], gaps: [], sub: carregarSub(), exp: ler("exp", "tudo"), sim: null, verGaps: false,
  mercadoBase: null, mercadoErro: null, mf: (({ ver, ...r }) => r)(ler("mf", {})), mfLimite: 60, mercadoBaixado: false, criandoMercado: false, salvandoMercado: false,
  mdPer: ler("mdPer", "tudo"),   // mandala da aba Análises: tudo | M (Dia) | N (Noite)
  mdOc: ler("mdOc", ""),
  suArq: ler("suArq", []),
  muArq: ler("muArq", []),   // Análises › Ranking de mais uso: arquétipos marcados ([] = todos)   // Análises › Dias sem uso: arquétipos marcados ([] = todos)   // mandala: ocasião combinada com o período ("" = todas)
  pbFonte: ler("pbFonte", "gerado"), mapaVista: ler("mapaVista", "td"), mapaVer: ler("mapaVer", "tudo"), usoVer: ler("usoVer", "tudo"), usoNomes: ler("usoNomes", false), mapaRot: ler("mapaRot", "todos"),
  rodaVer: ler("rodaVer", ler("rodaCusto", true) ? "tudo" : "grade"),   // migra o antigo liga/desliga da camada custo
  am: ler("am", {}), amBaixando: false, amBaixadas: false, amErro: null };
const ajSpray = () => ler("sprays_ajuste", { ativo: false, geral: 0, por: {} });

// ───────────────────────── 6 abas na barra (Análises é aba própria); S.aba continua com os valores de sempre ─────────────────────────
// Grupos com sub-abas: Coleção (Roda · Lista · Playbook) · Mercado (Mercado · Amostras) · Mais (Histórico · Ajustes).
// S.sub guarda a última sub-aba de cada grupo (reabre nela). Coleção absorve o antigo colModo (roda/lista).
const SUBS = { colecao: [["roda", "Roda"], ["universo", "Universo 3D"], ["lista", "Lista"], ["mapa", "Mapa"], ["playbook", "Playbook"]],
  mais: [["historico", "Histórico"], ["ajustes", "Ajustes"]] };
function carregarSub() {
  const s = ler("sub", null);
  if (s && s.colecao && s.mercado && s.mais) return ["duelo", "ranking"].includes(s.colecao) ? { ...s, colecao: "roda" } : s;   // Duelo e Ranking saíram (16/dez/2026)
  const antigo = ler("colModo", "roda");                       // migração única do colModo antigo
  const novo = { colecao: antigo === "lista" ? "lista" : "roda", mercado: "mercado", mais: "historico" };
  gravar("sub", novo);
  return novo;
}
function grupoDe(aba) {
  return { colecao: "colecao", playbook: "colecao", mercado: "mercado", amostras: "mercado", historico: "mais", ajustes: "mais" }[aba] || aba;
}
function abaDe(grupo, sub) {
  if (grupo === "colecao") return sub === "playbook" ? sub : "colecao";
  if (grupo === "mercado") return "mercado";   // Amostras virou o filtro “Amostras” dentro do Mercado
  if (grupo === "mais") return SUBS[grupo].some(([v]) => v === sub) ? sub : SUBS[grupo][0][0];
  return grupo;
}
/** Vai para uma aba (valor de S.aba) e lembra a sub-aba do grupo dela. */
function irPara(aba) {
  if (aba === "amostras") aba = "mercado";   // antiga sub-aba Amostras: agora tudo fica na lista do Mercado
  S.aba = aba;
  const g = grupoDe(aba);
  if (SUBS[g] && aba !== "colecao") { S.sub = { ...S.sub, [g]: aba }; gravar("sub", S.sub); }
  else if (aba === "colecao" && S.sub.colecao === "playbook") { S.sub = { ...S.sub, colecao: "roda" }; gravar("sub", S.sub); }
}
/** Controle segmentado logo abaixo do h2 das telas agrupadas. */
function segmentosGrupo(grupo) {
  const atual = S.sub[grupo];
  return `<div class="segmentos" role="tablist" aria-label="Seções de ${grupo}">${SUBS[grupo].map(([v, r]) =>
    `<button role="tab" data-sub-grupo="${grupo}" data-sub="${v}" aria-selected="${atual === v}">${r}</button>`).join("")}</div>`;
}
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const AMB = { rua: "rua", ac: "AC", casa: "casa" };
let toastT;
function toast(msg) {
  let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3800);
}
const faixaHTML = idx => `<span class="pinta f${idx}" aria-hidden="true"></span>${FAIXAS[idx]}`;
const nf = x => (x == null || x === "" ? "—" : Number(x).toLocaleString("pt-BR", { maximumFractionDigits: 1 }));
const virg = x => String(x).replace(".", ",");
const tierHTML = t => `<span class="tier ${esc(t)}" title="Tier ${esc(t)}">${esc(t)}</span>`;

// ───────────────────────── dados ─────────────────────────
async function carregarDados() {
  const [fr, fi, pb, aq] = await Promise.all(["frascos", "fichas", "playbook", "arquetipos"].map(n => fetch(`data/${n}.json`).then(r => r.json())));
  // dados da cadeia com os nomes de hoje (nomes.js): a planilha já usa o nome completo do Mercado
  const frN = renomearFrascos(fr.frascos), fiN = renomearFichas(fi.fichas), pbN = renomearPlaybook(pb);
  S.frascosJson = frN; S.fichasJson = fiN; S.frascos = frN; S.versao = fr.versao; S.fichas = fiN; S.playbook = pbN; S.playbookOficial = pbN; S.janelas = janelasPorFrasco(pbN);
  S.arquetipos = aq.arquetipos; S.gaps = aq.gaps; definirCores(aq.arquetipos); definirMateriais(aq.arquetipos);
  $("#versao").textContent = `${fr.versao.playbook.replace("playbook_", "").replace(".md", "")} · app ${APP_VERSAO}`;
  aplicarPlanilha();
}

function planilha() {
  const p = planilhaCache();
  return { tiers: lerTiers(p?.tiers), diario: lerDiario(p?.diario), colecao: p?.colecao || null, lido: p?.lido || null };
}
// tiers da planilha e depois as medições na pele: Hoje, Testar, ficha, Coleção e Playbook veem o mesmo frasco
const opcoesMedicoes = () => ({ ...MEDICOES_PADRAO, ...(ajustes().medicoes || {}) });
/** Nomes (normalizados) dos decants de 10+ ml em mãos na aba Amostras; null se a aba ainda não foi lida. */
function decantesEmMaos() {
  const c = cacheAmostras();
  if (!c?.existe) return null;
  return new Set(decantesDaColecao(amostrasDeLinhas(c.linhas)).map(a => a.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()));
}
/** Base de frascos: a aba Coleção da planilha, se existir e tiver linha válida; senão os JSON gerados de spec/. */
function baseColecao() {
  if (!S.frascosJson) return;
  const c = planilha().colecao;
  const r = c ? deLinhasColecao(c, { janelas: S.janelas }) : null;
  S.colecaoAba = r ? { avisos: r.avisos, inativos: r.inativos, n: r.frascos.length } : null;
  if (r?.frascos.length) { S.frascos = r.frascos; S.fichas = juntarFichas(S.fichasJson, r.fichas); }
  else { S.frascos = S.frascosJson; S.fichas = S.fichasJson; }
}
function aplicarPlanilha() {
  baseColecao();
  const r = aplicarTiers(S.frascos, planilha().tiers, { decantes: decantesEmMaos() });
  const semBia = fs => fs.filter(f => f.camada !== "bia");
  // playbook: com a aba Coleção, gerado da coleção ativa (regras do v60); senão (ou se ele escolher) o oficial da cadeia
  if (S.playbookOficial) {
    S.playbookGerado = S.colecaoAba?.n ? gerarPlaybook(semBia(r.frascos), S.fichas, S.playbookOficial) : null;
    S.playbook = S.playbookGerado && S.pbFonte !== "oficial" ? S.playbookGerado : S.playbookOficial;
    S.janelas = janelasPorFrasco(S.playbook);
    if (S.colecaoAba?.n) {
      const comJan = f => (f.camada === "grade" ? { ...f, janelas: (S.janelas.get(f.nome) || []).length || null } : f);
      S.frascos = S.frascos.map(comJan); r.frascos = r.frascos.map(comJan);
    }
  }
  // frascos da Bia: só Coleção (lista, roda e mapa) — fora do motor, playbook e estatísticas
  S.frascosBia = r.frascos.filter(f => f.camada === "bia");
  const m = aplicarMedicoes(r.frascos.filter(f => f.camada !== "bia"), historico(), opcoesMedicoes());
  S.frascosAtivos = m.frascos; S.medidos = m.medidos; S.avisosTiers = r.aplicado ? r.avisos : null;
}
const historico = () => diarioUnificado(planilha().diario, fila());

async function sincronizar({ silencioso = false } = {}) {
  if (!configurado()) { S.sync = { estado: "sem_config", msg: "" }; return; }
  S.sync = { estado: "sincronizando", msg: "Sincronizando com a planilha…" }; if (!silencioso) render();
  const env = await enviar();
  let msg = "";
  try { await baixarPlanilha(); aplicarPlanilha(); S.sync = { estado: "ok", msg: "" }; }
  catch (e) { S.sync = { estado: "erro", msg: e.message }; }
  atualizarMercado();   // a cópia da aba Mercado traz a versão das fotos: sem ela, foto nova não aparece fora do Mercado
  if (env.enviadas) msg = `${env.enviadas} registro${env.enviadas > 1 ? "s" : ""} gravado${env.enviadas > 1 ? "s" : ""} na planilha.`;
  if (env.conflitos) msg += ` ${env.conflitos} com slot já ocupado: veja em Registrar.`;
  if (env.erro && !env.rede) msg += ` Planilha recusou: ${env.erro}`;
  if (msg) toast(msg.trim());
  recalcular();
}

async function atualizarClima() {
  const aj = ajustes();
  S.carregandoClima = true; render();
  const [p, m] = await Promise.all([buscarPrevisao(aj.lat, aj.lon), buscarMetar()]);
  S.prev = p.prev; S.prevOffline = p.offline; S.prevErro = p.erro || null;
  S.metar = m.metar; S.metarMotivo = m.motivo || null;
  S.carregandoClima = false; S.dataClima = estadoDia().data;
  recalcular();
}

function recalcular() {
  aplicarPlanilha();   // registro novo (vivo/fraco/morto, NotaDia) já entra nas medições
  const aj = ajustes(), dia = estadoDia(), data = dia.data;
  S.clima = derivarClima({ prev: S.prev, metar: S.metar, override: dia.override, data, aplico: aj.aplico,
    noite: dia.soUm ? null : aj.noite, tiro: aj.tiro, metarHoras: aj.metar_horas, metarTol: aj.metar_tol });
  const h = historico().filter(r => r.data <= data);
  const manha = h.filter(r => r.data === data && slotBase(r.slot) === "M").at(-1);   // depois de troca ou 2ª aplicação, vale a última
  const diario = usoPorDia(h).slice(-150).reverse();   // rotação: Dia e Noite, inclusive 2ª aplicação, e Praia (Esportes não entra)
  S.entrada = dia.textoManual ?? montarEntrada({ data, clima: S.clima, aj, dia, manha: manha?.perfume, diario });
  S.memoria = aprender(h, S.frascosAtivos, data);
  S.semana = null;
  S.slide = 0;
  try {
    S.resultado = rodar(S.entrada, S.frascosAtivos);
    personalizar(S.resultado, ler("adaptarDNA", true) ? S.memoria : []);
    S.erroMotor = null;
  }
  catch (e) { S.resultado = null; S.erroMotor = e.message; }
  render();
}

// ───────────────────────── telas ─────────────────────────
// erro numa tela aparece na própria tela (com versão e navegador) em vez de deixá-la em branco
function erroHTML(e, onde) {
  const linha = String(e?.stack || "").split("\n").find(l => /\.js/.test(l)) || "";
  return `<h2>Ops</h2><div class="bloco"><p class="erro-txt"><b>Erro na tela ${esc(onde)}:</b> ${esc(e?.message || e)}</p>
    <p class="nota">${esc(linha.trim())}<br>app ${APP_VERSAO} · ${esc(navigator.userAgent.match(/OS [\d_]+/)?.[0]?.replace(/_/g, ".") || navigator.userAgent.slice(0, 80))}</p>
    <p class="nota">Mande um print desta tela.</p></div>`;
}
window.addEventListener("error", e => toast(`Erro: ${e.message}`));
window.addEventListener("unhandledrejection", e => toast(`Erro: ${e.reason?.message || e.reason}`));

/** Perfumes da aba Mercado (cópia local) por casa+nome, para fotos fora das abas Mercado/Amostras. Refeito a cada render. */
let mercadoPorChave = null;
function doMercado(casa, nome) {
  if (!mercadoPorChave) {
    const c = cachePlanilha();
    mercadoPorChave = new Map(c?.existe ? deLinhas(c.linhas, planilha().tiers).map(p => [mercadoChave(p.casa, p.nome), p]) : []);
  }
  return mercadoPorChave.get(mercadoChave(casa, nome)) || null;
}

function abrirRoletaSlot(slot) {
  const so = S.resultado.slots.find(x => (x.nome === "Dia" ? "M" : "N") === slot);
  abrirRoleta($("#folha"), so.nome, so.top, t => abrirRegistro({ perfume: t.nome, slot, sprays: ajustarSprays(t.r.f, t.sprays, ajSpray()), sugerido: t.sprays, ocasiao: ocasiaoDominante(so) }),
    (t, tam) => iconeFrasco(t.r?.f || t, tam));
}

// chacoalhar o iPhone em Hoje abre a roleta do slot da hora; fora de Hoje o ouvinte sai (não dispara na Coleção)
let desligarChacoalho = null;
function cuidarChacoalho() {
  const quer = S.aba === "hoje" && S.motionOk && ler("chacoalhar", true);
  if (quer && !desligarChacoalho) desligarChacoalho = ativarChacoalho(() => {
    if ($(".roleta") || $("#folha .folha") || S.aba !== "hoje") return;
    const so = slotHoraRes(), cod = slotDaHora();
    if (!so || so.top.length < 2 || historico().some(r => r.data === estadoDia().data && slotBase(r.slot) === cod)) return;
    abrirRoletaSlot(cod);
  });
  else if (!quer && desligarChacoalho) { desligarChacoalho(); desligarChacoalho = null; }
}

/** Foto do perfume (aba Mercado) no lugar do ícone do arquétipo, sempre que houver; sem foto, o ícone. */
function iconeFrasco(f, tam = 24) {
  if (!f) return "";
  return fotoIcone(doMercado(f.casa, f.nome), tam) || arqIcone(f.arquetipo, tam);
}
const frascoDe = nome => S.frascosAtivos.find(f => f.nome === nome) || S.frascos.find(f => f.nome === nome);
const iconeNome = (nome, tam) => iconeFrasco(frascoDe(nome), tam);

function render() {
  cuidarChacoalho();
  mercadoPorChave = null;
  const selo = $("#seloGrade");
  if (selo) selo.hidden = !(S.aba === "hoje" && S.avisosTiers?.divergentes?.length);
  const grupo = grupoDe(S.aba);
  const anterior = $("#abas [aria-current]");
  const vista = S.aba === "colecao" ? S.sub.colecao : S.aba;
  const mudouVista = vista !== S.vistaAnimada;
  const destaque = S.aba === "hoje" ? ".capa" : S.aba === "mercado" ? ".kpis" : null;
  const aguardando = destaque && !$(destaque, $("#tela"));
  S.vistaAnimada = vista;
  document.querySelectorAll("#abas button").forEach(b => {
    if (b.dataset.aba === grupo) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  const foco = document.activeElement?.id;
  const trocouAba = S.abaRenderizada !== S.aba; S.abaRenderizada = S.aba;
  const arqDe = new Map(S.frascos.map(f => [f.nome, f.arquetipo]));
  const ctx = { fichas: S.fichas, arqTag, arqIcone, arqDe, hr: S.hr, arquetipos: S.arquetipos, mdPer: S.mdPer, mdOc: S.mdOc,
    frascos: S.frascosAtivos, hist: historico(), hoje: hojeISO(), janelas: S.janelas, filtro: S.filtro, playbook: S.playbook,
    faixaSel: S.pbFaixa ?? S.clima?.faixaDia?.idx ?? 2, fila: fila(), ajSpray: ajSpray(), limiteEdicao: limiteEdicao(hojeISO()), exp: S.exp,
    wrapped: S.aba === "historico" ? blocoWrapped() : "",
    amostras: S.aba === "colecao" ? amostrasEmMaos() : null, multiAberto: S.multiAberto };
  // mesma aba: guarda rolagem da página, das tabelas e painéis abertos para restaurar depois de redesenhar
  const antes = trocouAba ? null : {
    y: window.scrollY,
    tabelas: [...document.querySelectorAll("#tela .tabelao")].map(t => [t.scrollTop, t.scrollLeft]),
    abertos: [...document.querySelectorAll("#tela details")].map(d => d.open),
  };
  try {
    let html = ({ hoje: telaHoje, registrar: telaRegistrar, ajustes: telaAjustes,
      colecao: () => telaColecaoTudo(ctx), mercado: telaMercadoAba, playbook: () => telaPlaybook({ ...ctx, iconeNome, fonte: fontePlaybookHTML() }), historico: () => telaHistorico(ctx), dna: () => telaDNA({ ...ctx, inteligencia: painel(ctx.hist, S.memoria || []) }, dna), analises: () => telaAnalises({ ...ctx, iconeNome, usoVer: S.usoVer, usoNomes: S.usoNomes, suArq: S.suArq, muArq: S.muArq }) }[S.aba])();
    // telas agrupadas: segmentos (sub-abas) logo abaixo do 1º h2; o h2 continua com o nome da sub-aba
    if (SUBS[grupo]) html = html.replace("</h2>", `</h2>${segmentosGrupo(grupo)}`);
    S.desmontar?.();
    S.desmontar = null;
    $("#tela").innerHTML = html;
    if ($(".cosmos")) S.desmontar = montarUniverso($(".cosmos"), S.galaxia);
  } catch (e) { $("#tela").innerHTML = erroHTML(e, S.aba); console.error(e); }
  if (trocouAba) { const t = $("#tela"); t.classList.remove("entra"); void t.offsetWidth; t.classList.add("entra"); }
  else if (antes) {
    $("#tela").classList.remove("entra");
    const ds = document.querySelectorAll("#tela details");
    if (ds.length === antes.abertos.length) ds.forEach((d, i) => { d.open = antes.abertos[i]; });
    document.querySelectorAll("#tela .tabelao").forEach((t, i) => { const p = antes.tabelas[i]; if (p) { t.scrollTop = p[0]; t.scrollLeft = p[1]; } });
    window.scrollTo(0, antes.y);
  }
  const chegou = aguardando && $(destaque, $("#tela"));
  cena($("#tela"), anterior, trocouAba || mudouVista || chegou, S.filtroAnimado);
  S.filtroAnimado = null;
  if (foco && document.getElementById(foco) && S.aba !== "hoje") {
    const el = document.getElementById(foco); el.focus();
    if (el.type === "search") { const n = el.value.length; try { el.setSelectionRange(n, n); } catch { /* sem seleção */ } }
  }
}

function blocoSync() {
  const pend = fila().filter(r => r.estado === "pendente" || r.estado === "erro").length;
  const conf = fila().filter(r => r.estado === "conflito").length;
  if (S.sync.estado === "sem_config") return pend ? `<p class="nota"><span class="selo aviso">só no aparelho</span> ${pend} registro${pend > 1 ? "s" : ""} aguardando a planilha ser configurada em Ajustes.</p>` : "";
  const p = planilha();
  const partes = [];
  if (S.sync.estado === "sincronizando") partes.push("Sincronizando…");
  else if (S.sync.estado === "erro") partes.push(`<span class="erro-txt">Planilha indisponível: ${esc(S.sync.msg)}</span>${p.lido ? ` · usando a cópia de ${new Date(p.lido).toLocaleString("pt-BR")}` : ""}`);
  else if (p.lido) partes.push(`Planilha lida às ${new Date(p.lido).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`);
  if (pend) partes.push(`<span class="selo aviso">${pend} na fila</span>`);
  if (conf) partes.push(`<span class="selo aviso">${conf} conflito${conf > 1 ? "s" : ""}</span>`);
  return partes.length ? `<p class="nota">${partes.join(" · ")} <button class="btn sec peq" data-acao="sync">Sincronizar</button></p>` : "";
}

function blocoAvisosTiers() {
  const a = S.avisosTiers;
  if (!a) return "";
  const itens = [];
  if (a.divergentes.length) itens.push(`<li><b>Grade desatualizada — rodar o gerador.</b> Tier na planilha diferente do JSON (o app usa o da planilha): ${a.divergentes.map(d => `${esc(d.nome)} ${d.json}→${d.planilha}`).join(", ")}.</li>`);
  if (a.sem_posse.length) itens.push(`<li>Fora da recomendação por posse na aba Tiers: ${a.sem_posse.map(d => `${esc(d.nome)} (${esc(d.posse)})`).join(", ")}.</li>`);
  if (a.sem_linha.length) itens.push(`<li>Sem linha na aba Tiers (usando o tier do JSON): ${a.sem_linha.map(esc).join(", ")}.</li>`);
  return itens.length ? `<div class="bloco" id="avisosTiers"><h3>Dados · aba Tiers × grade</h3><ul class="avisos">${itens.join("")}</ul></div>` : "";
}

// A capa usa a mesma recomendação e o mesmo formulário dos cartões detalhados.
function capa(dia) {
  const cod = slotDaHora(dia), slot = slotHoraRes(dia);
  const uso = historico().filter(r => r.data === dia.data && slotBase(r.slot) === cod).at(-1);
  const opcoes = slot?.top.slice(0,3) || [];
  // Entre as duas alternativas, destaca como surpresa o arquétipo menos habitual.
  const frequencia = t => S.memoria?.find(x=>x.nome===t.arquetipo && x.slot===cod)?.n || 0;
  if (opcoes.length===3 && frequencia(opcoes[1])<frequencia(opcoes[2])) [opcoes[1],opcoes[2]]=[opcoes[2],opcoes[1]];
  const indice = uso || !opcoes[S.slide] ? 0 : S.slide;
  const top = opcoes[indice];
  if (!uso && top) observar(dia.data,cod,slot,historico());
  const f = uso ? S.frascos.find(x => x.nome === uso.perfume) : top;
  const nome = uso?.perfume || f?.nome;
  if (!nome) return "";
  const foto = f && fotoMini(doMercado(f.casa, nome), "capa-foto");
  const periodo = cod === "M" ? "dia" : "noite";
  const sprays = uso ? uso.sprays : ajustarSprays(top.r.f, top.sprays, ajSpray());
  const rotulo = uso ? "Registrado" : cod === "M" ? "Escolha do dia" : "Escolha da noite";
  const clima = S.clima?.chuva?.v ? "chuvoso" : (new Date().getHours() >= 18 || new Date().getHours() < 6) ? "estrelado" : "solar";
  const modos = ["Seguro", "A jogada", "Surpreenda-me"];
  const sinal = S.memoria?.find(x=>x.slot===cod && x.nome===f?.arquetipo);
  return `<section class="capa ${periodo} ${clima}" aria-label="${rotulo}">
    <div class="vitrine" aria-hidden="true">
      <svg viewBox="0 0 120 176" fill="none" stroke="currentColor" stroke-width="1.4">
        <rect x="36" y="12" width="48" height="23" rx="3" fill="currentColor"/>
        <path d="M44 35v12h32V35M15 65h90M15 148h90M23 149v6h74v-6"/>
        <rect x="15" y="47" width="90" height="114" rx="10"/>
        <rect x="30" y="80" width="60" height="54" rx="1"/>
        <path d="M48 91h24M48 123h24"/>
        <text x="60" y="115" fill="currentColor" stroke="none" font-family="Georgia,serif" font-size="24" text-anchor="middle">P</text>
      </svg>${foto || ""}
    </div>
    <div class="edicao">${rotulo}</div>
    ${!uso && opcoes.length>1 ? `<div class="modos">${opcoes.map((t,i)=>`<button data-slide="${i}" aria-pressed="${i===indice}">${modos[i]}</button>`).join("")}</div>` : ""}
    <h2>${esc(nome)}</h2>
    ${f ? `<div class="capa-casa">${esc(f.casa)} · ${esc(f.arquetipo)}</div>` : ""}
    <div class="dose">${sprays ? esc(String(sprays)) + " sprays" : ""}${uso ? (uso.pendente ? " · na fila" : "") : " · até " + vivoTxt(top)}</div>
    <div class="atalhos">
      ${uso ? '<button data-atalho="historico">Histórico</button>' :
      `<button data-usei="${esc(nome)}" data-slot="${cod}" data-sprays="${top.sprays}" data-ajustado="${sprays}">Usei este</button>`}
      ${slot ? `<button data-opcoes="${cod}">Ver opções ↓</button>` : ""}
    </div>
    <div class="pista">${sinal ? `${esc(sinal.nome)} · ${sinal.n} usos ${cod==="M"?"de dia":"à noite"} nos últimos 180 dias${top?.ajuste && !uso ? ` · ajuste ${nf(top.ajuste*100)}%` : ""}` : f ? `Sem usos anteriores de ${esc(f.arquetipo)} neste período do dia nos últimos 180 dias.` : ""}
    </div>
  </section>`;
}

const normalizarBusca = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "");
function instalarBusca() {
  document.addEventListener("error", e => {
    if (e.target.matches?.(".capa-foto, .achado img")) e.target.remove();
  }, true);
  const dialog = $("#busca"), campo = $("#consulta"), lista = $("#resultados");
  function listar() {
    const termos = normalizarBusca(campo.value.trim()).split(/\s+/);
    const itens = S.frascosAtivos.filter(f => {
      const texto = normalizarBusca([f.nome, f.casa, f.arquetipo].join(" "));
      return termos.every(t => texto.includes(t));
    }).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    $("#totalBusca").textContent = itens.length === 1 ? "1 perfume" : itens.length + " perfumes";
    lista.innerHTML = itens.map(f => `<div class="achado">
      <button data-ficha="${esc(f.nome)}" ${S.fichas[f.nome] ? "" : "disabled"}>
        ${fotoMini(doMercado(f.casa, f.nome)) || arqIcone(f.arquetipo, 28)}
        <span><strong>${esc(f.nome)}</strong><small>${esc(f.casa)} · ${esc(f.arquetipo)}</small></span>
      </button>
      <button class="btn sec peq" data-rapido="${esc(f.nome)}" aria-label="Registrar ${esc(f.nome)}">Registrar</button>
    </div>`).join("") || '<p class="nota">Nenhum perfume encontrado. Tente outra casa ou arquétipo.</p>';
    lista.scrollTop = 0;
  }
  function abrir() {
    if (!S.frascosAtivos?.length || $("#folha").firstElementChild || document.querySelector("dialog[open]")) return;
    campo.value = "";
    listar();
    dialog.showModal();
    campo.focus();
  }
  $("#lupa").onclick = abrir;
  campo.oninput = listar;
  dialog.onclick = e => {
    const b = e.target.closest("button");
    if (!b && e.target !== dialog) return;
    e.stopPropagation();
    dialog.close();
    if (b?.dataset.ficha) {
      abrirFicha(b.dataset.ficha);
      $("#folha button")?.focus({ preventScroll: true });
    }
    if (b?.dataset.rapido) {
      const perfume = b.dataset.rapido, slot = slotDaHora();
      abrirRegistro({ perfume, slot, sugerido: sugeridoHoje(slot, perfume) });
    }
  };
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      abrir();
    }
  });
}
instalarBusca();

function saudacao() {
  const hora = new Date().getHours();
  return hora<6 || hora>=18 ? "Boa noite" : hora<12 ? "Bom dia" : "Boa tarde";
}

function telaHoje() {
  const dia = estadoDia(), c = S.clima;
  const t0 = new Date(dia.data + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const titulo = t0.charAt(0).toUpperCase() + t0.slice(1);
  if (S.carregandoClima && !c) return `<h2 class="data-hoje">${esc(titulo)}</h2><p class="nota">Buscando a previsão para ${esc(ajustes().local)}…</p>`;
  const nome = nomeHoje(dia, c);
  return `
  <h2 class="data-hoje">${saudacao()} · ${esc(titulo)}</h2>
  ${nome ? `<p class="nome-dia">${esc(nome)}</p>` : ""}
  ${capa(dia)}
  ${bannerWrapped()}
  ${blocoSync()}
  ${blocoClima(c, dia)}
  ${blocoContexto(dia)}
  ${S.semana ??= semana(S.prev,ajustes(),dia.data,S.frascosAtivos,historico(),S.prevOffline)}
  ${S.erroMotor && (!c || (c.Tmin && c.Tmax)) ? `<div class="bloco"><p class="erro-txt">Não consegui rodar a recomendação: ${esc(S.erroMotor)}</p></div>` : ""}
  ${S.resultado ? (() => {
    const slots = S.resultado.slots;
    if (slots.length < 2) return slots.map(s => blocoSlot(s, true)).join("");   // "Só um perfume hoje": um slot só, sempre aberto
    const exp = slotDaHora(dia);
    return slots.map(s => blocoSlot(s, (s.nome === "Dia" ? "M" : "N") === exp)).join("");
  })() : ""}
  ${S.resultado && S.resultado.avisos.length ? `<details class="bloco premissas"><summary>Premissas do modelo (${S.resultado.avisos.length})</summary><ul class="avisos">${S.resultado.avisos.map(a => `<li>${esc(a)}</li>`).join("")}</ul></details>` : ""}
  ${blocoAvancado(dia)}`;
}

/** Slot da hora ("M" | "N"): o expandido em Hoje. Com um slot só, "M". */
function slotDaHora(dia = estadoDia()) {
  if ((S.resultado?.slots.length ?? 2) < 2) return "M";
  const usou = cod => historico().some(r => r.data === dia.data && slotBase(r.slot) === cod);
  const agora = new Date();
  return slotExpandido({ agoraH: agora.getHours() + agora.getMinutes() / 60, noiteH: horaNum(ajustes().noite), usadoM: usou("M"), usadoN: usou("N") });
}
/** Resultado do slot da hora (o item de S.resultado.slots). */
const slotHoraRes = (dia = estadoDia()) => S.resultado?.slots[slotDaHora(dia) === "N" ? 1 : 0] || null;

/** Nome do dia em Hoje: material do top 1 do slot da hora (se ainda não usado) e clima desse slot. */
function nomeHoje(dia, c) {
  if (!c) return "";
  const cod = slotDaHora(dia), so = slotHoraRes(dia), f = cod === "N" ? c.faixaNoite : c.faixaDia;
  const usado = historico().some(r => r.data === dia.data && slotBase(r.slot) === cod);
  return nomeDoDia({ data: dia.data, faixaIdx: f?.idx ?? null, T: f?.T ?? null, chuva: c.chuva?.v ?? null, td: c.Td?.v ?? null,
    top1: usado ? null : so?.top[0] ?? null });
}

function blocoClima(c, dia) {
  if (!c) return "";
  const fx = (f, rot, tipo) => `<div class="faixa-slot" ${f ? `data-f="${f.idx}"` : ""}>${ceuHTML(tipo, c.chuva?.v ?? 0, f?.idx ?? 2)}<span class="rot">${rot}</span>${f ? `<span class="graus">${nf(f.T)}°</span><span class="fx">${FAIXAS[f.idx]}</span><span class="t">${esc(f.fonte)}</span>` : `<span class="graus">—</span><span class="t">sem dado</span>`}</div>`;
  const sel = f => (f.fonte.startsWith("manual") ? `<span class="selo manual">manual</span>` : f.tipo === "previsto" ? `<span class="selo">previsto</span>` : f.tipo === "observado" ? `<span class="selo">observado</span>` : "");
  const td = c.Td;
  return `<section class="bloco" aria-label="Clima">
    <div class="clima-faixas">${fx(c.faixaDia, "☀︎ Dia", "dia")}${dia.soUm ? "" : fx(c.faixaNoite, "☾ Noite", "noite")}</div>
    ${c.avisos.length ? `<ul class="avisos">${c.avisos.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
    ${!c.Tmin || !c.Tmax ? '<div class="linha-flex"><button class="btn" data-temperatura>Informar temperaturas</button><button class="btn sec" data-acao="clima">Tentar novamente</button></div>' : ""}
    <details class="clima-mais" ${Object.keys(dia.override).length ? "open" : ""}><summary>Detalhes do clima e ajuste manual</summary>
    <dl class="fontes">
      <dt>Temperatura</dt><dd>${c.Tmin ? `${nf(c.Tmin.v)}→${nf(c.Tmax.v)} °C, pico ${c.pico?.v ?? "—"}h${c.noite23 ? `, 23h ${nf(c.noite23.v)} °C` : ""} <span class="nota">· ${esc(c.Tmax.fonte)}</span>${c.Tmax.fonte === "manual" ? `<span class="selo manual">manual</span>` : ""}` : `<span class="erro-txt">sem dado</span>`}</dd>
      <dt>Ponto de orvalho</dt><dd>${td.v == null ? "indisponível — sem modificador de Td" : `${nf(td.v)} °C · ar ${td.banda}`} ${td.fonte === "manual" ? "" : `<span class="nota">· ${esc(td.fonte)}</span>`}${sel(td)}</dd>
      <dt>Chuva</dt><dd>${["seco", "pancadas", "contínua"][c.chuva.v]} <span class="nota">· ${esc(c.chuva.fonte)}${c.chuva.detalhe ? ` (${esc(c.chuva.detalhe)})` : ""}</span>${c.chuva.fonte === "manual" ? `<span class="selo manual">manual</span>` : ""}</dd>
    </dl>
    ${S.prevOffline ? `<p class="nota"><span class="selo aviso">offline</span> ${S.prev ? `Previsão guardada de ${new Date(S.prev.obtido).toLocaleString("pt-BR")}.` : ""} ${esc(S.prevErro || "")}</p>` : ""}
    ${!S.metar && S.metarMotivo ? `<p class="nota">Td observado (Congonhas): ${esc(S.metarMotivo)}.</p>` : ""}
    <details id="ajClima" ${Object.keys(dia.override).length ? "open" : ""}><summary>Ajustar clima (o que você digitar vence a previsão)</summary>
      <div class="campos" style="margin-top:10px">
        ${campo("Tmin", "Mínima °C", dia.override.Tmin)}${campo("Tmax", "Máxima °C", dia.override.Tmax)}
        ${campo("pico", "Hora do pico", dia.override.pico)}${campo("noite23", "Temp. às 23h °C", dia.override.noite23)}
        ${campo("Tnoite", "Temp. 20–22h °C", dia.override.Tnoite)}${campo("Td", "Td °C (ou nd)", dia.override.Td)}
        <label>Chuva<select data-ov="chuva"><option value="">previsão</option>${["seco", "pancadas", "contínua"].map((x, i) => `<option value="${i}" ${String(dia.override.chuva) === String(i) ? "selected" : ""}>${x}</option>`).join("")}</select></label>
      </div>
      <div class="linha-flex" style="margin-top:10px"><button class="btn sec peq" data-acao="limpar-ov">Voltar à previsão</button><button class="btn sec peq" data-acao="clima">Atualizar previsão</button></div>
    </details>
    </details>
  </section>`;
}
const campo = (k, rot, v) => `<label>${rot}<input data-ov="${k}" type="text" inputmode="decimal" value="${esc(v ?? "")}" autocomplete="off"></label>`;

/** NotaDia em chips 1–5 (fit do slot). O valor fica num campo escondido; tocar de novo no mesmo chip limpa.
 *  Nota antiga fora de 1–5 (ex.: "8,5") aparece como chip extra e é mantida se ninguém mexer. */
function chipsNota(id, atual = "") {
  const v = String(atual ?? "").trim();
  const extra = v && !["1", "2", "3", "4", "5"].includes(v) ? [[v, v]] : [];
  return `<div class="chips nota-chips" role="group" aria-label="NotaDia de 1 a 5" data-nota-alvo="${id}">
    ${[...[1, 2, 3, 4, 5].map(n => [String(n), String(n)]), ...extra].map(([k, r]) => `<button type="button" class="chip" data-nota="${esc(k)}" aria-pressed="${v === k}">${esc(r)}</button>`).join("")}
    <input type="hidden" id="${id}" value="${esc(v)}"></div>`;
}

/** No registro da Noite: como estava o perfume da manhã do mesmo dia (opcional, sem padrão). Some se não houver manhã. */
function blocoVivo(prefixo, data, slot, atual = "") {
  const manha = slot === "N" ? historico().filter(r => r.data === data && slotBase(r.slot) === "M").at(-1) : null;
  if (!manha) return `<input type="hidden" id="${prefixo}-vivo" value="">`;
  const v = String(atual || "");
  return `<div class="campo largo"><span>O <b>${esc(manha.perfume)}</b> da manhã ainda estava:</span>
    <div class="chips" role="group" data-vivo-alvo="${prefixo}-vivo">${[["vivo", "Vivo"], ["fraco", "Fraco"], ["morto", "Morto"]].map(([k, r]) =>
      `<button type="button" class="chip" data-vivo="${k}" aria-pressed="${v === k}">${r}</button>`).join("")}
    <input type="hidden" id="${prefixo}-vivo" value="${esc(v)}"></div></div>`;
}

function chips(nome, opcoes, atual) {
  return `<div class="chips rolagem" role="group">${opcoes.map(([v, r]) => `<button class="chip" data-chip="${nome}" data-v="${v}" aria-pressed="${atual === v}">${r}</button>`).join("")}</div>`;
}

function blocoContexto(dia) {
  return `<section class="grupo" aria-label="Extras do dia">
    <div class="grupo"><span class="rot">Extras do dia</span><div class="chips rolagem" role="group">${EXTRAS.map(([v, r]) => `<button class="chip" data-extra="${v}" aria-pressed="${dia.extras.includes(v)}">${r}</button>`).join("")}
      <button class="chip" data-acao="soUm" aria-pressed="${dia.soUm}">Só um perfume hoje</button></div></div>
  </section>`;
}

function ocasiaoDominante(so) {
  const horas = new Map(); for (const p of so.passos) horas.set(p.ocas, (horas.get(p.ocas) || 0) + 1);
  return [...horas.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
}

function spraysHTML(t) {
  const adj = ajustarSprays(t.r.f, t.sprays, ajSpray());
  const nota = t.nota ? ` <span class="nota">(${esc(t.nota)})</span>` : "";
  if (adj === t.sprays) return `<span><b>${t.sprays}</b> spray${t.sprays > 1 ? "s" : ""}${nota}</span>`;
  return `<span><b>${adj}</b> sprays <span class="selo manual">seu ajuste</span> <span class="nota">modelo ${t.sprays}${t.nota ? `, ${esc(t.nota)}` : ""}</span></span>`;
}

// ───────────────────────── "por que este?" ─────────────────────────
const n2 = x => Number(x).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vivoTxt = t => (t.vivo_fim ? "o fim" : "~" + fmtH(t.vivo_ate));
const seloMedido = f => (f.perf_origem === "medido" ? ` <span class="nota">(medido, n=${f.longev_n})</span>` : "");
/** A linha do porquê vira um <details>: tocar abre a decomposição do score (componentes do avaliar() do engine). */
function porqueHTML(t) {
  const r = t.r, f = r.f, linhas = [];
  const L = (k, v) => linhas.push(`<tr><th>${k}</th><td>${v}</td></tr>`);
  L("Térmico", n2(r.termico));
  L("Td", n2(r.td_mod));
  if (r.chuva_eff) L("Chuva", n2(r.chuva_eff));
  L("Clima (w_clima)", `${n2(r.clima)} × ${n2(CFG.w_clima)} = ${n2(r.clima * CFG.w_clima)}`);
  L("Aptidão", `${n2(r.apt)}${f.apt_original ? ` <span class="nota">ajustado por NotaDia</span>` : ""}`);
  if (r.fech) L("Fechado", n2(r.fech));
  L("Contexto (w_ctx)", `${n2(r.ctx)} × ${n2(CFG.w_ctx)} = ${n2(r.ctx * CFG.w_ctx)}`);
  L("Base", n2(r.base));
  L("Tier", `${esc(f.tier)} → ×${n2(r.tier_mult)}`);
  L("Rotação", `×${n2(r.rot)} · ${r.dias === "45+" ? "45+" : r.dias != null ? `usado há ${r.dias}d` : "sem histórico"}${r.adapt ? " · adaptação" : ""}`);
  if (r.res_txt) L("Resíduo", `${esc(r.res_txt)}${r.residuo !== 1 ? ` · ×${n2(r.residuo)}` : ""}`);
  if (r.intent !== 1) L("Intenção", `×${n2(r.intent)}`);
  L("Vivo até", vivoTxt(t) + seloMedido(f));
  if (t.ajuste) L("Scent Intelligence", `${nf(t.ajuste*100)}% sobre ${nf(t.scoreOriginal)}`);
  L("<b>Score</b>", `<b>${t.score.toFixed(0)}</b>`);
  return `<details class="pq"><summary>${esc(t.porque)}</summary><table class="pq-tab"><tbody>${linhas.join("")}</tbody></table></details>`;
}

/** Item do dia (com r) de um frasco num slot: top, camada custo, "testar" ou, se só está no ranking, avaliado de novo
 *  com o mesmo frasco, os mesmos passos e a mesma entrada (dá o mesmo número que o engine deu). */
function itemDoDia(so, nome) {
  const t = so.top.find(x => x.nome === nome) || so.custo?.find(x => x.nome === nome) || (so.testar?.r && so.testar.nome === nome ? so.testar : null);
  if (t) return t;
  if (!so.ranking.some(x => x.nome === nome)) return null;
  const f = S.frascosAtivos.find(x => x.nome === nome), d = S.resultado.entrada, slot = { nome: so.nome, ini: so.ini, fim: so.fim };
  const r = f && avaliar(f, so.passos, d, slot);
  if (!r) return null;
  const va = vivoAte(r, slot), [sp, nota] = sprays(r, d, d.extra.includes("vento"));
  return { nome, score: r.score, sprays: sp, nota, vivo_ate: va, vivo_fim: va >= slot.fim, porque: porque(r, d, new Set(so.passos.map(p => p.ocas))), r };
}

/** Um slot da tela Hoje. `expandido` falso: o bloco inteiro vai dentro de um <details> recolhido, com o top 3 (ou o
 *  perfume já usado) no resumo. A restauração de <details> abertos do render() mantém o que ele abrir. */
function blocoSlot(s, expandido = true) {
  const dia = estadoDia();
  const slotCod = s.nome === "Dia" ? "M" : "N";
  const usado = historico().filter(r => r.data === dia.data && slotBase(r.slot) === slotCod).at(-1);
  const card = (t, i, custo = false) => {
    const ja = usado && usado.perfume === t.nome;
    const hero = i === 0 && !custo, fotoHero = hero ? fotoIcone(doMercado(t.casa, t.nome), 44) : "";
    const humor = hero && slotCod === slotDaHora(dia) ? humorDoSlot(s, S.clima?.chuva?.v ?? 0) : null;
    return `<article class="card ${hero ? "top1" : ""}" style="--i:${i};--cor:${corArq(t.arquetipo)}">
      ${hero ? `<span class="pos pos-hero${fotoHero ? " com-foto" : ""}">${fotoHero ? fotoHero + humorSVG(humor) : arqIcone(t.arquetipo, 30, humor)}<span class="n1">1</span></span>` : `<span class="pos">${i + 1}</span>`}
      <div style="min-width:0" class="card-tx">${hero ? "" : fotoMini(doMercado(t.casa, t.nome), "foto-mini")}<button class="nome" data-ficha="${esc(t.nome)}">${esc(t.nome)}</button>${tierHTML(t.tier)}<div class="casa">${esc(t.casa)} · ${arqTag(t.arquetipo, 13)}</div></div>
      <span class="score" title="Score">${t.score.toFixed(0)}</span>
      <div class="meta">${spraysHTML(t)}<span>vivo até <b>${vivoTxt(t)}</b>${seloMedido(t.r.f)}</span></div>
      ${porqueHTML(t)}
      <div class="acoes"><span class="esp"></span><button class="btn ${hero ? "" : "peq"} ${ja ? "feito" : hero ? "" : "sec"}" data-usei="${esc(t.nome)}" data-slot="${slotCod}" data-sprays="${t.sprays}" data-ajustado="${ajustarSprays(t.r.f, t.sprays, ajSpray())}" ${usado ? "disabled" : ""}>${ja ? "✓ Registrado" : "Usei este"}</button></div>
    </article>`;
  };
  const segs = (S.resultado.segs || []).filter(g => g.fim > s.ini && g.ini < s.fim).map(g => `${fmtH(Math.max(g.ini, s.ini))}–${fmtH(Math.min(g.fim, s.fim))} ${ROT_OC[g.ocas]} (${AMB[g.amb]}${g.fechado ? ", fechado" : ""})`);
  const estadoUso = u => (u.pendente ? (u.estado === "conflito" ? " · conflito na planilha" : " · na fila para a planilha") : " · na planilha");
  const bloco = `<section class="grupo" data-periodo="${slotCod}" tabindex="-1" aria-label="Slot ${s.nome}">
    <div class="slot-cab"><h2>${s.nome === "Dia" ? "☀︎ Dia" : "☾ Noite"}</h2><span class="t">${fmtH(s.ini)}→${fmtH(s.fim)}</span><span class="esp"></span>${s.top.length > 1 && !usado ? `${slotCod === slotDaHora(dia) && ler("chacoalhar", true) && !S.motionOk && movimentoPedePermissao() ? `<button class="chip chip-peq" data-acao="ativar-chacoalho">🎲 ativar chacoalhar</button>` : ""}<button class="btn sec peq roleta-btn" data-roleta-slot="${slotCod}">🎰 Me surpreenda</button>` : ""}</div>
    ${s.nome === "Dia" ? chips("ocDia", OCAS_DIA, dia.ocDia) + chips("ambDia", AMBIENTES, dia.ambDia) : chips("ocNoite", OCAS_NOITE, dia.ocNoite) + chips("ambNoite", AMBIENTES, dia.ambNoite)}
    <p class="nota">${esc(segs.join(" · "))}</p>
    ${usado ? `<p class="nota">Registrado hoje: <b>${esc(usado.perfume)}</b>${estadoUso(usado)}.${usado.pendente && usado.estado !== "enviado" ? ` <button class="btn sec peq" data-descartar="${esc(usado.id)}">Desfazer</button>` : ""}</p>` : ""}
    <p class="onde">🧴 ${esc(s.onde)}</p>
    ${s.testar ? `<p class="onde">★ ${s.testar.nao_encontrado ? `“${esc(s.testar.nao_encontrado)}” não está na base.` : s.testar.fora ? `Testar ${esc(s.testar.nome)}: reprovado neste slot — ${esc(s.testar.fora)}.` : `Testar <b>${esc(s.testar.nome)}</b>: passa nos filtros · ${s.testar.sprays} sprays · score ${s.testar.score.toFixed(0)}${s.testar.pos ? ` (#${s.testar.pos})` : ""}`}</p>${s.testar.r ? porqueHTML(s.testar) : ""}` : ""}
    <div class="lista">${s.top.length ? s.top.slice(0, 3).map((t, i) => card(t, i)).join("") : `<p class="vazio">Nenhum frasco passa nos filtros deste slot.</p>`}</div>
    ${s.top.length > 3 ? `<details class="mais-opcoes"><summary>Ver mais ${s.top.length - 3} opç${s.top.length - 3 > 1 ? "ões" : "ão"}</summary><div class="lista">${s.top.slice(3).map((t, i) => card(t, i + 3)).join("")}</div></details>` : ""}
    ${s.custo ? `<div class="bloco"><h3>Camada custo · corrida/academia</h3>${s.custo.length ? `<div class="lista">${s.custo.map((t, i) => card(t, i, true)).join("")}</div>` : `<p class="nota">Nenhum frasco da camada passa nos filtros.</p>`}</div>` : ""}
    ${s.fora_sa.length ? `<details class="fora"><summary>S/A fora neste slot (${s.fora_sa.length})</summary><ul>${s.fora_sa.map(f => `<li><b>${esc(f.nome)}</b> (${f.tier}): ${esc(f.motivo)}</li>`).join("")}</ul></details>` : ""}
  </section>`;
  if (expandido) return bloco;
  const resumo = usado ? `usado: <b>${esc(usado.perfume)}</b>` : `Top 3: ${s.top.slice(0, 3).map(t => esc(t.nome)).join(" · ") || "—"}`;
  return `<details class="slot-recolhido"><summary><span class="sr-tit">${s.nome === "Dia" ? "☀︎ Dia" : "☾ Noite"}</span><span class="sr-res">${resumo}</span></summary>${bloco}</details>`;
}

function blocoAvancado(dia) {
  return `<details class="bloco" id="avancado"><summary>Modo avançado</summary>
    <div class="campos">
      <label class="largo">Testar um frasco<input id="testar" value="${esc(dia.testar)}" list="lista-frascos" placeholder="Nome do frasco" autocomplete="off"></label>
      <label class="largo">Roupa<input id="roupa" value="${esc(dia.roupa)}" placeholder="ex.: camisa manga longa, paletó" autocomplete="off"></label>
    </div>
    <datalist id="lista-frascos">${S.frascosAtivos.filter(f => f.camada === "grade" && f.tier !== "D").map(f => `<option value="${esc(f.nome)}">`).join("")}</datalist>
    <label class="campo">Entrada do modelo ${dia.textoManual != null ? `<span class="selo manual">editada à mão</span>` : ""}
      <textarea id="entrada" rows="12" spellcheck="false">${esc(S.entrada)}</textarea></label>
    <p class="nota">Mesmo formato do modelo_diario: segmentos em “Dia: 8-18 ti ac fechado; 18-19:30 rua; 19:30-23 cn casa”.</p>
    <div class="linha-flex"><button class="btn peq" data-acao="usar-texto">Rodar este texto</button>${dia.textoManual != null ? `<button class="btn sec peq" data-acao="soltar-texto">Voltar ao automático</button>` : ""}</div>
  </details>`;
}

// ───────────────────────── coleção: roda · lista · mercado ─────────────────────────
/** Seletor “Gerado da aba Coleção · Oficial v60” no topo do Playbook, com quanto o gerado bate com o oficial. */
function fontePlaybookHTML() {
  if (!S.playbookGerado) return "";
  const c = comparar(S.playbookGerado, S.playbookOficial), atual = S.pbFonte === "oficial" ? "oficial" : "gerado";
  return `<div class="segmentos mf-ver" role="tablist" aria-label="Fonte do playbook">
    <button role="tab" data-pb-fonte="gerado" aria-selected="${atual === "gerado"}">Gerado da aba Coleção</button>
    <button role="tab" data-pb-fonte="oficial" aria-selected="${atual === "oficial"}">Oficial (cadeia)</button></div>
  <p class="nota">O gerado aplica as regras do playbook oficial à coleção da planilha: frasco novo ganha janelas sozinho. Hoje ${c.iguais} de ${c.total} janelas do oficial são iguais no gerado (${Math.round(100 * c.iguais / Math.max(1, c.total))}%); Seguros e Jogadas do oficial ficam onde continuam elegíveis.</p>`;
}

function telaColecaoTudo(ctx) {
  lerAmostras();
  if (S.sub.colecao === "universo") {
    garantirMercado();
    const u = universo(ctx, listaMercado().lista, S.candidato);
    if (typeof u === "string") return "<h2>Coleção</h2>" + u;
    S.galaxia = u;
    return "<h2>Coleção</h2>" + u.html;
  }
  ctx = { ...ctx, frascos: [...ctx.frascos, ...(S.frascosBia || [])] };   // Bia entra na Coleção (lista, roda e mapa)
  let corpo;
  if (S.sub.colecao === "lista") corpo = telaColecao(ctx);
  else if (S.sub.colecao === "mapa") corpo = telaMapa({ frascos: ctx.frascos, arquetipos: S.arquetipos, vista: S.mapaVista, rotulos: S.mapaRot, ver: S.mapaVer,
    hoje: { T: S.clima?.faixaDia?.T ?? S.clima?.Tmax?.v, Td: S.clima?.Td?.v } });
  else {
    const usosPor = new Map([...contagens(ctx.hist, ctx.frascos, ctx.hoje, { todos: true }).por.values()].map(c => [c.f.nome, c.n30]));
    corpo = telaRoda({ frascos: ctx.frascos, arquetipos: S.arquetipos, gaps: S.gaps, verGaps: S.verGaps, usosPor, ver: S.rodaVer });
  }
  // decant de 10+ ml em mãos sem ficha no app: avisa (a ficha técnica é o que põe o frasco no motor)
  const comFicha = new Set(S.frascos.map(f => f.nome.toLowerCase()));
  const c = cacheAmostras(), semFicha = c?.existe ? decantesDaColecao(amostrasDeLinhas(c.linhas)).filter(a => !comFicha.has(a.nome.toLowerCase())) : [];
  const ca = S.colecaoAba;
  return `<h2>Coleção</h2>
  <p class="nota">${ca?.n ? `Lida da aba <b>Coleção</b> da planilha (${ca.n} frascos ativos${ca.inativos.length ? `, ${ca.inativos.length} inativo${ca.inativos.length > 1 ? "s" : ""}` : ""}). Para incluir, tirar ou mudar um frasco, edite a aba e sincronize.` : `Minha coleção · ${S.frascosAtivos.length} perfumes`}</p>
  ${ca?.avisos.length ? `<div class="bloco destaque"><p class="nota"><b>Linhas da aba Coleção que não entraram:</b></p><ul class="nota" style="padding-left:18px;margin:4px 0 0">${ca.avisos.map(a => `<li>${esc(a)}</li>`).join("")}</ul></div>` : ""}
  ${semFicha.length ? `<div class="bloco destaque"><p class="nota">Decant de 10 ml sem ficha técnica ainda: <b>${esc(semFicha.map(a => `${a.nome} (${a.casa})`).join(", "))}</b>. Peça a ficha ao Claude para ele entrar na coleção e nas sugestões.</p></div>` : ""}
  ${corpo}`;
}

function listaMercado() {
  const c = cachePlanilha(), tiers = planilha().tiers;
  if (c?.existe) return { lista: deLinhas(c.linhas, tiers), fonte: "planilha" };
  return { lista: S.mercadoBase && baseComTiers(S.mercadoBase, tiers), fonte: "app" };
}

/** Base do Mercado (JSON do app) e cópia da aba Mercado da planilha: usadas pelas abas Mercado e Amostras. */
function garantirMercado() {
  if (!S.mercadoBase && !S.mercadoErro) carregarMercado();
  if (configurado() && !S.mercadoBaixado) atualizarMercado({ avisar: true });
}

/** Baixa de novo a cópia da aba Mercado (fichas e versão das fotos) e redesenha a tela, em segundo plano. */
function atualizarMercado({ avisar = false } = {}) {
  if (!configurado()) return;
  S.mercadoBaixado = true;
  const antes = JSON.stringify(cachePlanilha()?.linhas || null);
  baixarMercado().then(m => {
    if (JSON.stringify(m?.linhas || null) !== antes) render();
    // depois que as fotos da tela atual saíram, as demais vêm em segundo plano e ficam no aparelho
    if (m?.existe) setTimeout(() => prebaixarFotos(deLinhas(m.linhas, planilha().tiers)).catch(() => {}), 1500);
  }).catch(e => { S.mercadoBaixado = false; if (avisar) toast(`Aba Mercado: ${e.message}`); });
}

function telaMercadoAba() {
  garantirMercado();
  lerAmostras();
  const { lista, fonte } = listaMercado();
  const ams = configurado() && cacheAmostras() ? listaAmostras() || [] : null;
  let porPerfume = null;
  if (ams) {
    porPerfume = new Map();
    for (const a of ams) {
      if (!a.m) continue;
      const k = mercadoChave(a.m.casa, a.m.nome);
      if (!porPerfume.has(k)) porPerfume.set(k, []);
      porPerfume.get(k).push(a);
    }
  }
  return `<h2>Mercado</h2>
  ${S.amErro && configurado() ? `<p class="nota erro-txt">Não consegui ler a aba Amostras (${esc(S.amErro)})${cacheAmostras() ? ": mostrando a última cópia." : "."}</p>` : ""}
  ${S.mercadoErro && !lista ? `<div class="bloco"><p class="erro-txt">Não consegui carregar a base: ${esc(S.mercadoErro)}</p></div>`
    : telaMercado({ lista, fonte, arquetipos: S.arquetipos, filtro: S.mf, limite: S.mfLimite, amostras: porPerfume,
      podeCriar: configurado() && cachePlanilha()?.existe === false, criando: S.criandoMercado,
      foraMercado: ams ? ams.filter(a => !a.m) : [], sem: ams && lista ? semRegistro(ams, lista) : [],
      nAmostras: nAmostrasEmMaos(), podeAmostra: configurado() })}`;
}

/** Amostras lançadas de um perfume do Mercado (para a ficha). null se a aba Amostras não foi lida. */
function amostrasDoPerfume(p) {
  if (!configurado() || !cacheAmostras()) return null;
  const k = mercadoChave(p.casa, p.nome);
  return (listaAmostras() || []).filter(a => a.m && mercadoChave(a.m.casa, a.m.nome) === k);
}
const nAmostrasEmMaos = () => { const c = cacheAmostras(); return c?.existe ? amostrasDeLinhas(c.linhas).filter(a => a.status !== "Esgotado").length : null; };

async function carregarMercado() {
  try { const j = await fetch("data/mercado.json").then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }); S.mercadoBase = j.perfumes; }
  catch (e) { S.mercadoErro = e.message; }
  if (S.aba === "mercado" || (S.aba === "colecao" && S.sub.colecao === "universo")) render();
}

// ───────────────────────── amostras ─────────────────────────
/** Amostras em mãos (não esgotadas) por perfume: chave → Set("Gui"/"Bia"). null se a aba Amostras ainda não foi lida. */
function amostrasEmMaos() {
  const c = cacheAmostras();
  if (!c?.existe) return null;
  const m = new Map();
  for (const a of amostrasDeLinhas(c.linhas)) {
    if (a.status === "Esgotado") continue;
    const k = mercadoChave(a.casa, a.nome);
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(a.dono || "Gui");
  }
  return m;
}

function listaAmostras() {
  const c = cacheAmostras();
  if (!c) return null;
  return juntar(c.existe ? amostrasDeLinhas(c.linhas) : [], listaMercado().lista || []);
}

async function lerAmostras({ forcar = false } = {}) {
  if (!configurado() || S.amBaixando || (S.amBaixadas && !forcar)) return;
  S.amBaixando = true;
  try { await baixarAmostras(); S.amErro = null; S.amBaixadas = true; }
  catch (e) { S.amErro = e.message; }
  S.amBaixando = false;
  const antes = S.frascosAtivos.map(f => f.nome).join("|");
  aplicarPlanilha();   // decants de 10 ml entram/saem da coleção conforme a aba Amostras
  if (S.frascosAtivos.map(f => f.nome).join("|") !== antes) { recalcular(); return; }
  if (["mercado", "colecao"].includes(S.aba)) render();   // Coleção e Mercado usam as amostras no filtro "Amostra"
}

/** Usos no Diário por amostra: pelo "Nome no diário" da aba Tiers ou pelo próprio nome. Lê planilha e diário uma vez só. */
function contadorUsos() {
  const porNome = new Map();
  for (const r of historico().filter(ehUso)) porNome.set(r.perfume, (porNome.get(r.perfume) || 0) + 1);
  const tiers = new Map(planilha().tiers.map(t => [mercadoChave(t.casa, t.perfume), t]));
  const memo = new Map();
  return a => {
    const k = mercadoChave(a.casa, a.nome);
    if (!memo.has(k)) { const t = tiers.get(k); memo.set(k, [...new Set([a.nome, t?.nomeDiario, t?.perfume].filter(Boolean))].reduce((s, n) => s + (porNome.get(n) || 0), 0)); }
    return memo.get(k);
  };
}
const usosAmostra = a => contadorUsos()(a);

function abrirAmostra(id, { prefixo = null, confirmarRemover = false } = {}) {
  if (id !== null) reabrirFicha = () => abrirAmostra(id);
  const novo = id === null;
  let a;
  if (novo) {
    const [casa, nome] = prefixo ? prefixo.split("||") : ["", ""];
    a = { casa, nome, m: (listaMercado().lista || []).find(p => p.casa === casa && p.nome === nome) || null };
  } else a = (listaAmostras() || []).find(x => x.id === id);
  if (!a) return;
  S.amAberta = novo ? null : a;
  const merc = listaMercado().lista || [];
  $("#folha").innerHTML = `<div class="veu" data-fechar><div class="folha" role="dialog" aria-modal="true" aria-labelledby="fichaT">${fichaAmostra(a, {
    arquetipos: S.arquetipos, nomes: [...new Set(merc.map(p => p.nome))], novo, podeAvaliar: Boolean(cachePlanilha()?.existe),
    confirmarRemover, usos: novo ? 0 : usosAmostra(a) })}</div></div>`;
  (novo && !a.nome ? $("#am-nome") : $("#folha .folha button[data-fechar]"))?.focus();
}

/** Ao digitar o perfume numa entrada nova: completa a casa e mostra a avaliação atual do Mercado (sem marcar como mexida). */
function preencherDoMercado({ completarCasa = true } = {}) {
  const form = $("#formAmostra"); if (!form) return;
  const nome = $("#am-nome").value.trim(), casa = $("#am-casa").value.trim();
  const merc = listaMercado().lista || [];
  const cands = merc.filter(p => mercadoChave("", p.nome) === mercadoChave("", nome));
  if (completarCasa && !casa && cands.length === 1) $("#am-casa").value = cands[0].casa;   // só ao digitar o perfume: apagar a casa não a reescreve
  const m = merc.find(p => mercadoChave(p.casa, p.nome) === mercadoChave($("#am-casa").value, nome));
  const add = $("#av-add")?.closest("label");
  if (add) add.hidden = Boolean(m);
  if (!$("#av-tier")) return;
  const pos = { "av-tier": m?.tier || "", "av-arq": m?.arquetipo || "", "av-resumo": m?.resumo || "", "av-notas": m?.notas || "" };
  for (const [id, v] of Object.entries(pos)) { const el = $("#" + id); if (!el.dataset.mexido) el.value = v; }
  const w = $("#av-wish"); if (!w.dataset.mexido) w.checked = Boolean(m?.wish);
  const ps = $("#av-posse"), atual = m?.posse || "";
  if (ps.dataset.mexido !== "eu") {
    if (form.dataset.novo && (!atual || atual === "Avaliado")) { ps.value = "Amostra"; ps.dataset.mexido = "1"; }
    else { if (![...ps.options].some(o => o.value === atual)) ps.add(new Option(atual, atual)); ps.value = atual; delete ps.dataset.mexido; }
  }
}

async function salvarAmostra(form) {
  const novo = Boolean(form.dataset.novo), velho = novo ? null : S.amAberta, v = id => $("#" + id, form);
  const dados = { casa: v("am-casa").value.trim(), nome: v("am-nome").value.trim(), tipo: v("am-tipo-f").value, ml: v("am-ml").value.trim().replace(".", ","),
    status: v("am-status").value,
    impressao: v("am-impressao").value, obs: v("am-obs").value, dono: v("am-dono").value };
  if (!dados.casa || !dados.nome) { toast("Preencha perfume e casa."); return; }
  const campos = camposAmostra(velho, dados);
  // avaliação: só os campos que você mexeu; perfume fora do Mercado entra nele se a caixa estiver marcada
  const merc = listaMercado().lista || [], m = merc.find(p => mercadoChave(p.casa, p.nome) === mercadoChave(dados.casa, dados.nome)) || null;
  let aval = {}, addMerc = false;
  if (v("av-tier")) {
    const mexidos = [...form.querySelectorAll("[id^=av-][data-mexido]")].map(el => el.id.slice(3));
    aval = camposAvaliacaoMexidos(m, { tier: v("av-tier").value, arq: v("av-arq").value, posse: v("av-posse").value, resumo: v("av-resumo").value,
      notas: v("av-notas").value, wish: v("av-wish").checked }, mexidos);
    addMerc = !m && Boolean(v("av-add")?.checked);
  }
  if (!novo && !Object.keys(campos).length && !Object.keys(aval).length && !addMerc) { toast("Nada mudou."); return; }
  const btn = form.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Salvando…";
  const feito = [];
  try {
    if (novo) { await adicionarAmostra({ ID: novoId(), ...campos }); feito.push("entrada lançada"); }
    else if (Object.keys(campos).length) { await editarAmostra(velho.id, campos); feito.push(`amostra: ${Object.keys(campos).join(", ")}`); }
  } catch (e) { btn.disabled = false; btn.textContent = novo ? "Lançar entrada" : "Salvar"; toast(`Não salvou: ${e.message}`); return; }
  let tiersMudou = false;
  try {
    if (addMerc) { const r = await adicionarNaPlanilha({ Casa: dados.casa, Perfume: dados.nome, ...aval }); tiersMudou = Boolean(r.tiers); feito.push("perfume adicionado à aba Mercado"); }
    else if (m && Object.keys(aval).length) { const r = await editarNaPlanilha(m.casa, m.nome, aval); tiersMudou = Boolean(r.tiers); feito.push(`avaliação: ${Object.keys(aval).join(", ")}`); }
  } catch (e) { feito.push(`avaliação NÃO salva (${e.message})`); }
  fecharFolha();
  toast(`${dados.nome}: ${feito.join(" · ")}.`);
  await lerAmostras({ forcar: true });
  if (tiersMudou) { await baixarPlanilha().catch(() => {}); aplicarPlanilha(); recalcular(); } else render();
}

async function mudarStatusAmostra(el, id, status) {
  const a = (listaAmostras() || []).find(x => x.id === id);
  if (!a || a.status === status) return;
  const campos = camposAmostra(a, { ...a, status });
  el.disabled = true;
  try {
    await editarAmostra(id, campos);
    toast(`${a.nome}: ${status}.`);
    await lerAmostras({ forcar: true });
  } catch (e) { toast(`Não salvou: ${e.message}`); render(); }
}

async function mudarDonoAmostra(el, id, dono) {
  const a = (listaAmostras() || []).find(x => x.id === id);
  if (!a || a.dono === dono) return;
  el.disabled = true;
  try { await editarAmostra(id, { Dono: dono }); toast(`${a.nome}: amostra ${dono === "Bia" ? "da Bia" : dono === "Gui" ? "sua" : "sem dono"}.`); await lerAmostras({ forcar: true }); }
  catch (e) { toast(`Não salvou: ${e.message}`); render(); }
}

async function excluirAmostra() {
  const a = S.amAberta;
  if (!a) return;
  if (!S.confirmandoRemocao) { S.confirmandoRemocao = true; abrirAmostra(a.id, { confirmarRemover: true }); return; }
  S.confirmandoRemocao = false;
  try { await removerAmostra(a.id); fecharFolha(); toast(`Lançamento de ${a.nome} excluído.`); await lerAmostras({ forcar: true }); }
  catch (e) { toast(`Não excluiu: ${e.message}`); }
}

// ───────────────────────── registrar ─────────────────────────
function formRegistro(p) {
  const hoje = hojeISO(), data = p.data || hoje, slot = p.slot;
  const nomes = nomesRegistraveis(planilha().tiers, S.frascosAtivos);
  return `<form class="bloco" id="formRegistro" autocomplete="off" novalidate>
    <div class="campos">
      <label>Sprays reais<input id="rg-sprays" inputmode="numeric" value="${esc(p.sprays ?? "")}" placeholder="${p.sugerido ? `sugerido ${esc(p.sugerido)}` : ""}"></label>
      <label>Ocasião<select id="rg-ocasiao"><option value="">—</option>${OCAS_REGISTRO.map(o => `<option value="${o}" ${(p.ocasiao || OCAS_DO_SLOT[slot] || "") === o ? "selected" : ""}>${ROT_OC[o]}</option>`).join("")}</select></label>
      <div class="campo largo"><span>NotaDia (fit do slot, 1–5)</span>${chipsNota("rg-nota")}</div>
      <div class="largo" id="rg-vivo-box" style="display:contents">${blocoVivo("rg", data, slot)}</div>
    </div>
    <details class="mais-campos"><summary>Data, slot, perfume e observação</summary><div class="campos">
      <label>Data<input type="date" id="rg-data" value="${esc(data)}" max="${hoje}"></label>
      <label>Slot<select id="rg-slot">${opcoesSlot(slot)}</select></label>
      <label class="largo">Perfume<input id="rg-perfume" list="rg-nomes" value="${esc(p.perfume)}" placeholder="Nome no diário"></label>
      <label class="largo">Obs<input id="rg-obs" value=""></label>
    </div></details>
    <datalist id="rg-nomes">${nomes.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
    <input type="hidden" id="rg-sugerido" value="${esc(p.sugerido ?? "")}">
    <p class="nota">${data === hoje ? "Temp e Td entram sozinhos (Td só se observado em Congonhas)." : "Registro retroativo: fica sem clima."}</p>
    <div class="linha-flex"><button class="btn" type="submit">Registrar</button><button class="btn sec" type="button" data-fechar>Cancelar</button></div>
  </form>`;
}

const dataLonga = d => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
/** Dia aberto em Registrar: hoje, a menos que as setas tenham escolhido outro (dentro do prazo de edição). */
function diaRegistro() {
  const hoje = hojeISO();
  return S.regDia && S.regDia < hoje && S.regDia >= limiteEdicao(hoje) ? S.regDia : hoje;
}
/** Foto do perfume, ou ícone do arquétipo, também para decants e amostras fora da coleção. */
function iconeRegistro(nome, tam) {
  const f = frascoDe(nome) || (listaMercado().lista || []).find(p => p.nome === nome);
  return iconeFrasco(f, tam);
}

function cartaoMomento({ slot, reg: r }) {
  const rotulo = `<span class="mm-rot"><span aria-hidden="true">${slotIcone(slot)}</span> ${esc(slotNome(slot))}</span>`;
  if (!r) return `<button class="mm vazio-mm" data-mm-slot="${slot}"><span class="mm-ic" aria-hidden="true">+</span><span class="mm-txt">${rotulo}<b>Qual você usou?</b></span></button>`;
  const det = [r.ocasiao && slot !== "E" && slot !== "P" && (ROT_OC[r.ocasiao] || r.ocasiao), r.sprays && `${r.sprays} spray${r.sprays === "1" ? "" : "s"}`, r.notaDia ? `nota ${r.notaDia}` : "sem nota", r.pendente && "na fila"].filter(Boolean);
  return `<div class="mm"><span class="mm-ic">${iconeRegistro(r.perfume, 52)}</span><span class="mm-txt">${rotulo}<b>${esc(r.perfume)}</b><small>${esc(det.join(" · "))}</small></span>
    <button class="mm-ed" data-editar-reg="${esc(idRegistro(r))}" aria-label="Editar ${esc(r.perfume)}, ${esc(slotNome(slot))}">editar</button></div>`;
}

function blocoMomentos() {
  const hoje = hojeISO(), data = diaRegistro(), hr = new Date().getHours();
  const { cartoes, extras } = momentosDoDia(historico(), data);
  const titulo = data === hoje ? (hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite") : data === somarDias(hoje, -1) ? "Ontem" : `Há ${Math.round((Date.parse(hoje) - Date.parse(data)) / 86400000)} dias`;
  return `<section class="bloco momentos" aria-label="Registros do dia">
    <div class="mm-topo"><div><span class="mm-data">${esc(dataLonga(data).replace(/^./, c => c.toUpperCase()))}</span><h2>${titulo}</h2></div>
      <div class="mm-nav"><button class="btn sec peq" data-mm-dia="${somarDias(data, -1)}" aria-label="Dia anterior" ${data <= limiteEdicao(hoje) ? "disabled" : ""}>‹</button><button class="btn sec peq" data-mm-dia="${somarDias(data, 1)}" aria-label="Dia seguinte" ${data >= hoje ? "disabled" : ""}>›</button></div></div>
    ${cartoes.map(cartaoMomento).join("")}
    <div class="mm-extras">${extras.map(s => `<button data-mm-slot="${s}">+ ${esc(slotNome(s))}</button>`).join("")}${data !== hoje ? `<button data-mm-dia="${hoje}">Voltar para hoje</button>` : ""}</div>
  </section>`;
}

/** Folha “Qual você usou?”: sugestões de hoje, recentes daquele momento e busca em tudo o que dá para registrar. */
function abrirEscolha(slot) {
  const data = diaRegistro();
  S.escolha = { slot, data };
  $("#folha").innerHTML = `<div class="veu" data-fechar><div class="folha escolha" role="dialog" aria-modal="true" aria-labelledby="mmT">
    <div class="linha-flex"><div><span class="mm-data">${slotIcone(slot)} ${esc(slotNome(slot))} · ${data === hojeISO() ? "hoje" : esc(dataLonga(data))}</span><h2 id="mmT">Qual você usou?</h2></div><span class="esp"></span><button class="btn sec peq" data-fechar>Fechar</button></div>
    <input id="mm-q" type="search" placeholder="Buscar por nome, casa ou arquétipo" aria-label="Buscar perfume" autocomplete="off">
    <div id="mm-lista">${listaEscolha("")}</div></div></div>`;
}
function listaEscolha(q) {
  const { slot, data } = S.escolha, base = slotBase(slot);
  const nomes = nomesRegistraveis(planilha().tiers, S.frascosAtivos), validos = new Set(nomes);
  const merc = new Map((listaMercado().lista || []).map(p => [p.nome, p]));
  const linha = nome => {
    const f = frascoDe(nome) || merc.get(nome), sub = [f?.casa, f?.arquetipo].filter(Boolean).join(" · ");
    return `<button class="mm-op" data-mm-nome="${esc(nome)}"><span class="mm-ic">${iconeRegistro(nome, 36)}</span><span><b>${esc(nome)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button>`;
  };
  const grupo = (t, ns) => (ns.length ? `<h3>${t}</h3><div class="mm-ops">${ns.map(linha).join("")}</div>` : "");
  const termos = normalizarBusca(q).split(/\s+/).filter(Boolean);
  if (termos.length) {
    const achados = nomes.filter(n => { const f = frascoDe(n) || merc.get(n), t = normalizarBusca([n, f?.casa, f?.arquetipo].filter(Boolean).join(" ")); return termos.every(x => t.includes(x)); })
      .sort((a, b) => a.localeCompare(b, "pt-BR"));
    return achados.length ? grupo(achados.length === 1 ? "1 perfume" : `${achados.length} perfumes`, achados.slice(0, 60)) : `<p class="nota">Nenhum perfume encontrado. Tente outra casa ou arquétipo.</p>`;
  }
  // sugestão só para hoje: é a lista da tela Hoje. Esportes usa a camada custo; Praia não tem sugestão do motor.
  const slots = data === hojeISO() ? S.resultado?.slots || [] : [];
  const sug = (base === "E" ? slots.find(x => x.custo?.length)?.custo : slots.find(x => (x.nome === "Dia" ? "M" : x.nome === "Noite" ? "N" : "") === base)?.top) || [];
  const sugeridos = sug.map(t => t.nome).filter(n => validos.has(n)).slice(0, 5);
  const recentes = recentesDoMomento(historico(), slot, 11).filter(n => validos.has(n) && !sugeridos.includes(n)).slice(0, 6);
  const vistos = new Set([...sugeridos, ...recentes]);
  return grupo("Sugestões de hoje", sugeridos) + grupo(`Recentes · ${esc(slotNome(base))}`, recentes)
    + grupo("Coleção", S.frascosAtivos.map(f => f.nome).filter(n => !vistos.has(n)).sort((a, b) => a.localeCompare(b, "pt-BR")))
    + `<p class="nota">Decants e amostras: use a busca.</p>`;
}
function escolherPerfume(perfume) {
  const { slot, data } = S.escolha, hoje = data === hojeISO();
  const so = hoje && S.resultado?.slots.find(x => (x.nome === "Dia" ? "M" : "N") === slot);
  abrirRegistro({ perfume, slot, data, sugerido: hoje ? sugeridoHoje(slot, perfume) : "", ocasiao: so ? ocasiaoDominante(so) : "" });
}

function telaRegistrar() {
  const fl = fila();
  const abertos = fl.filter(r => ["pendente", "erro", "conflito"].includes(r.estado)).sort((a, b) => (a.data < b.data ? 1 : -1));
  const h = historico().slice(-14).reverse();
  return `<h2>Registrar uso</h2>
  ${blocoSync()}
  ${blocoMomentos()}
  ${abertos.length ? `<div class="bloco"><h3>Na fila · ${abertos.length}</h3><div class="lista">${abertos.map(r => `
    <div class="card"><span class="pos" title="${esc(slotNome(r.slot))}">${slotIcone(r.slot)}</span><div style="min-width:0"><b>${esc(r.perfume)}</b><div class="casa">${esc(r.data)} · ${slotNome(r.slot)}${r.sprays ? ` · ${esc(r.sprays)} sprays` : ""}</div></div><span></span>
      <div class="pq">${r.estado === "conflito" ? (r.slot === "M" || r.slot === "N" ? `Na planilha já existe <b>${esc(r.existente)}</b> neste slot. Foi uma 2ª aplicação ou uma troca?` : `Na planilha já existe <b>${esc(r.existente)}</b> neste slot. Foi uma troca?`) : r.estado === "erro" ? `<span class="erro-txt">${esc(r.erro)}</span>` : configurado() ? "Aguardando envio." : "Configure a planilha em Ajustes para enviar."}</div>
      <div class="acoes"><span class="esp"></span>${r.estado === "conflito" && (r.slot === "M" || r.slot === "N") ? `<button class="btn peq" data-troca="${esc(r.id)}" data-tipo="segunda">2ª aplicação</button>` : ""}${r.estado === "conflito" ? `<button class="btn peq" data-troca="${esc(r.id)}" data-tipo="troca">Troca</button>` : ""}<button class="btn sec peq" data-descartar="${esc(r.id)}">Descartar</button></div>
    </div>`).join("")}</div></div>` : ""}
  <div class="bloco"><h3>Últimos registros</h3>${h.length ? `<div class="lista">${h.map(r => `
    <div class="card"><span class="pos" title="${esc(slotNome(r.slot))}">${slotIcone(r.slot)}</span><div style="min-width:0"><b>${esc(r.perfume)}</b><div class="casa">${esc(r.data)}${r.slot !== "M" && r.slot !== "N" ? ` · ${esc(slotNome(r.slot))}` : ""}${r.ocasiao ? ` · ${esc(ROT_OC[r.ocasiao] || r.ocasiao)}` : ""}${r.sprays ? ` · ${esc(r.sprays)} sprays` : ""}${r.pendente ? " · na fila" : ""}</div></div><span></span></div>`).join("")}</div>` : `<p class="vazio">Nenhum registro ainda.</p>`}</div>`;
}

function abrirRegistro(p) {
  $("#folha").innerHTML = `<div class="veu" data-fechar><div class="folha" role="dialog" aria-modal="true" aria-label="Registrar uso">
    <div class="linha-flex mm-cab"><span class="mm-ic">${iconeRegistro(p.perfume, 52)}</span><div><span class="mm-data">${slotIcone(p.slot)} ${esc(slotNome(p.slot))}${p.data && p.data !== hojeISO() ? ` · ${esc(dataLonga(p.data))}` : ""}</span><h2>Usei ${esc(p.perfume)}</h2></div></div>${formRegistro(p)}</div></div>`;
  $("#rg-sprays").focus();
}

function sugeridoHoje(slot, perfume) {
  const so = S.resultado?.slots.find(x => (x.nome === "Dia" ? "M" : "N") === slotBase(slot));
  const t = so && [...so.top, ...(so.custo || [])].find(x => x.nome === perfume);
  return t ? String(t.sprays) : "";
}

async function salvarRegistro() {
  const data = $("#rg-data").value, slot = $("#rg-slot").value, perfume = $("#rg-perfume").value.trim();
  if (!data || !perfume) { toast("Preencha data e perfume."); return; }
  if (data > hojeISO()) { toast("A data não pode ser no futuro."); return; }
  const nomes = nomesRegistraveis(planilha().tiers, S.frascosAtivos);
  if (planilha().tiers.length && !nomes.includes(perfume)) { toast(`“${perfume}” não está na aba Tiers. Use o nome exato da lista.`); return; }
  if (historico().some(r => r.data === data && r.slot === slot && r.perfume === perfume)) { toast("Esse registro já existe."); return; }
  const hoje = data === hojeISO(), c = S.clima;
  const f = !c ? null : slot === "M" || slot === "P" ? c.faixaDia : c.faixaNoite;
  const reg = { data, slot, perfume, ocasiao: $("#rg-ocasiao").value, sprays: $("#rg-sprays").value.trim(),
    notaDia: virg($("#rg-nota").value.trim()), obs: $("#rg-obs").value.trim(), vivo: $("#rg-vivo")?.value || "", sugerido: $("#rg-sugerido").value || (hoje ? sugeridoHoje(slot, perfume) : ""),
    temp: hoje && f ? virg(f.T) : "", td: hoje && c && (c.Td.tipo === "observado" || c.Td.tipo === "manual") && c.Td.v != null ? virg(c.Td.v) : "" };
  adicionar(reg);
  fecharFolha();
  const arq = S.frascos.find(f => f.nome === perfume)?.arquetipo || (listaMercado().lista || []).find(p => p.nome === perfume)?.arquetipo || "";
  await animarSpray({ sprays: reg.sprays || reg.sugerido || 1, nome: perfume, arquetipo: arq });
  toast(`Registrado: ${perfume} · ${data} · ${slotNome(slot)}${configurado() ? "" : " (só no aparelho)"}.`);
  recalcular();
  if (configurado()) await sincronizar({ silencioso: true });
}

// ───────────────────────── editar / apagar registro (Histórico) ─────────────────────────
let regEditando = null;
function abrirEdicaoRegistro(id) {
  const r = historico().find(x => idRegistro(x) === id);
  if (!r) { toast("Registro não encontrado: sincronize e tente de novo."); return; }
  regEditando = r; S.confirmandoRemocao = false;
  desenharEdicaoRegistro();
}
function desenharEdicaoRegistro(salvando = "") {
  const r = regEditando, hoje = hojeISO(), lim = limiteEdicao(hoje);
  const nomes = nomesRegistraveis(planilha().tiers, S.frascosAtivos);
  const naFila = Boolean(r.id && r.pendente);
  $("#folha").innerHTML = `<div class="veu" data-fechar><div class="folha" role="dialog" aria-modal="true" aria-labelledby="edRegT">
    <div class="linha-flex"><h2 id="edRegT">Editar registro</h2><span class="esp"></span><button class="btn sec peq" data-fechar>Fechar</button></div>
    <form class="bloco" id="formEditarReg" autocomplete="off">
      <div class="campos">
        <label>Data<input type="date" id="ed-data" value="${esc(r.data)}" min="${lim}" max="${hoje}" required></label>
        <label>Slot<select id="ed-slot">${opcoesSlot(r.slot)}</select></label>
        <label class="largo">Perfume<input id="ed-perfume" list="ed-nomes" value="${esc(r.perfume)}" required></label>
        <label>Ocasião<select id="ed-ocasiao"><option value="">—</option>${OCAS_REGISTRO.map(o => `<option value="${o}" ${r.ocasiao === o ? "selected" : ""}>${ROT_OC[o]}</option>`).join("")}</select></label>
        <label>Sprays<input id="ed-sprays" inputmode="numeric" value="${esc(r.sprays || "")}"></label>
        <div class="campo largo"><span>NotaDia (1–5)</span>${chipsNota("ed-nota", r.notaDia || "")}</div>
        <div class="largo" id="ed-vivo-box" style="display:contents">${blocoVivo("ed", r.data, r.slot, r.vivo)}</div>
        <label>Temp (°C)<input id="ed-temp" inputmode="decimal" value="${esc(r.temp || "")}"></label>
        <label>Td (°C)<input id="ed-td" inputmode="decimal" value="${esc(r.td || "")}"></label>
        <label class="largo">Obs<input id="ed-obs" value="${esc(r.obs || "")}"></label>
      </div>
      <datalist id="ed-nomes">${nomes.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
      <p class="nota">${naFila ? "Ainda na fila (não enviado): a mudança fica no aparelho e vai para a planilha no próximo envio."
        : "Já está na planilha: salvar ou apagar muda a linha na aba Diário."}</p>
      <div class="linha-flex"><button class="btn" type="submit" ${salvando ? "disabled" : ""}>${salvando === "salvar" ? "Salvando…" : "Salvar"}</button>
        <button class="btn sec" type="button" data-acao="apagar-reg" ${salvando ? "disabled" : ""}>${salvando === "apagar" ? "Apagando…" : S.confirmandoRemocao ? "Confirmar: apagar" : "Apagar registro"}</button>
        <button class="btn sec" type="button" data-fechar>Cancelar</button></div>
      ${S.confirmandoRemocao && !salvando ? `<p class="nota erro-txt">Apagar não tem desfazer. Toque de novo em “Confirmar: apagar”.</p>` : ""}
    </form></div></div>`;
}

async function salvarEdicaoRegistro() {
  const r = regEditando; if (!r) return;
  const hoje = hojeISO(), lim = limiteEdicao(hoje);
  const campos = { data: $("#ed-data").value, slot: $("#ed-slot").value, perfume: $("#ed-perfume").value.trim(), ocasiao: $("#ed-ocasiao").value,
    temp: virg($("#ed-temp").value.trim()), td: virg($("#ed-td").value.trim()), sprays: $("#ed-sprays").value.trim(),
    notaDia: virg($("#ed-nota").value.trim()), obs: $("#ed-obs").value.trim(), vivo: $("#ed-vivo")?.value || "" };
  if (!campos.data || !campos.perfume) { toast("Preencha data e perfume."); return; }
  if (campos.data < lim || campos.data > hoje) { toast(`A data precisa ficar entre ${campos.data < lim ? lim.split("-").reverse().join("/") : "hoje"} e hoje.`); return; }
  const nomes = nomesRegistraveis(planilha().tiers, S.frascosAtivos);
  if (planilha().tiers.length && !nomes.includes(campos.perfume)) { toast(`“${campos.perfume}” não está na aba Tiers. Use o nome exato da lista.`); return; }
  if (Object.keys(campos).every(k => String(campos[k]) === String(r[k] ?? ""))) { fecharFolha(); return; }
  if ((campos.data !== r.data || campos.slot !== r.slot)) {
    const ocup = historico().find(x => x !== r && idRegistro(x) !== idRegistro(r) && x.data === campos.data && x.slot === campos.slot);
    if (ocup) { toast(`Nesse dia e slot já existe ${ocup.perfume}: apague ou edite aquele registro primeiro.`); return; }
  }
  desenharEdicaoRegistro("salvar");
  try {
    const j = await editarRegistro(r, campos);
    fecharFolha(); regEditando = null;
    toast(j.local ? "Registro da fila alterado." : "Registro alterado na planilha.");
    recalcular();
    if (configurado()) await sincronizar({ silencioso: true });
  } catch (e) { toast(`Não salvei: ${e.message}`); desenharEdicaoRegistro(); }
}

async function apagarRegistroEditando() {
  const r = regEditando; if (!r) return;
  if (!S.confirmandoRemocao) { S.confirmandoRemocao = true; desenharEdicaoRegistro(); return; }
  S.confirmandoRemocao = false;
  desenharEdicaoRegistro("apagar");
  try {
    const j = await removerRegistro(r);
    fecharFolha(); regEditando = null;
    toast(j.local ? `Registro da fila apagado: ${r.perfume}.` : `Registro apagado da planilha: ${r.perfume} · ${r.data.split("-").reverse().join("/")}.`);
    recalcular();
    if (configurado()) await sincronizar({ silencioso: true });
  } catch (e) { toast(`Não apaguei: ${e.message}`); desenharEdicaoRegistro(); }
}

// ───────────────────────── ajustes ─────────────────────────
// ───────────────────────── Wrapped do mês ─────────────────────────
const mesAnterior = (hoje = hojeISO()) => { const [a, m] = hoje.split("-").map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`; };
const nomeMes = am => { const [a, m] = am.split("-").map(Number); return `${MESES[m - 1]} ${a}`; };
function storiesDe(am) {
  const [a, m] = am.split("-").map(Number);
  return storiesDoMes(resumoMes(historico(), S.frascosAtivos, a, m), a, m,
    (nome, tam) => fotoIcone(doMercado(frascoDe(nome)?.casa, nome), tam));
}
function abrirWrappedMes(am) {
  const st = storiesDe(am);
  if (!st.length) { toast(`Sem registros de Dia/Noite em ${nomeMes(am)}.`); return; }
  if (am === mesAnterior()) gravar("wrappedVisto", am);
  abrirWrapped($("#folha"), st, nomeMes(am).replace(/^./, c => c.toUpperCase()));
}
/** Hoje: nos dias 1 a 3, convite para o Wrapped do mês anterior (até ele abrir). */
function bannerWrapped() {
  const hoje = hojeISO(), am = mesAnterior(hoje);
  if (Number(hoje.slice(8)) > 3 || ler("wrappedVisto", "") === am) return "";
  if (!historico().some(r => r.data.startsWith(am) && ehUso(r))) return "";
  return `<button class="banner-wrapped" data-acao="wrapped" data-mes="${am}">Seu Wrapped de ${MESES[Number(am.slice(5)) - 1]} está pronto ✨</button>`;
}
/** Histórico: escolher o mês e reabrir qualquer Wrapped. */
function blocoWrapped() {
  const meses = [...new Set(historico().filter(ehUso).map(r => r.data.slice(0, 7)))].sort().reverse();
  if (!meses.length) return "";
  const sel = meses.includes(S.wrMes) ? S.wrMes : meses.includes(mesAnterior()) ? mesAnterior() : meses[0];
  return `<div class="bloco"><h3>Wrapped</h3>
    <div class="linha-flex"><select id="wr-mes" aria-label="Mês do Wrapped" style="width:auto">${meses.map(m => `<option value="${m}" ${m === sel ? "selected" : ""}>${nomeMes(m)}</option>`).join("")}</select>
    <button class="btn peq" data-acao="wrapped" data-mes="${sel}">Ver Wrapped de ${MESES[Number(sel.slice(5)) - 1]}</button></div></div>`;
}

/** Copia o diário do período escolhido; sem permissão de área de transferência (iOS), mostra o texto selecionado. */
async function copiarDiario() {
  const { de, ate } = periodo(S.exp, hojeISO());
  const txt = exportarDiario(historico(), { desde: de, ate });
  const n = txt.split("\n").length - 1, msg = `${n} registro${n === 1 ? "" : "s"} copiado${n === 1 ? "" : "s"}`;
  try { await navigator.clipboard.writeText(txt); toast(msg + "."); }
  catch {
    const box = $("#expSaida"); if (!box) return;
    box.innerHTML = `<p class="nota">Não consegui copiar direto: o texto está selecionado abaixo, use Copiar.</p><textarea readonly rows="8" spellcheck="false">${esc(txt)}</textarea>`;
    const ta = box.querySelector("textarea"); ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length);
  }
}

function telaAjustes() {
  const a = ajustes();
  const c = (k, rot, extra = "") => `<label>${rot}<input id="aj-${k}" type="text" value="${esc(a[k])}" ${extra} autocomplete="off"></label>`;
  return `<h2>Ajustes</h2>
  <div class="bloco"><h3>Aparência</h3>
    <div class="segmentos">${[["claro", "Branco e azul"], ["escuro", "Escuro"], ["auto", "Igual ao iPhone"]].map(([v, r]) => `<button data-tema="${v}" aria-selected="${ler("tema", "claro") === v}">${r}</button>`).join("")}</div>
    <label class="linha-flex" style="margin-top:10px"><input type="checkbox" id="aj-chacoalhar" ${ler("chacoalhar", true) ? "checked" : ""} style="width:auto"> Chacoalhar para sortear (em Hoje, abre a roleta do slot da hora)</label>
  </div>
  <form class="bloco" id="formAjustes">
    <h3>Local do clima</h3>
    <div class="campos">${c("local", "Nome")}${c("lat", "Latitude", 'inputmode="decimal"')}${c("lon", "Longitude", 'inputmode="decimal"')}</div>
    <h3>Rotina</h3>
    <div class="campos">${c("aplico", "Aplicação manhã")}${c("noite", "Aplicação noite")}${c("tiro", "Fim do dia")}${c("ac", "AC padrão °C", 'inputmode="decimal"')}</div>
    <h3>Td observado (METAR Congonhas)</h3>
    <div class="campos">${c("metar_horas", "Validade (horas)", 'inputmode="decimal"')}${c("metar_tol", "Tolerância vs previsão °C", 'inputmode="decimal"')}</div>
    <h3>Planilha (Apps Script)</h3>
    <div class="campos"><label class="largo">URL do App da Web<input id="aj-backend" type="url" value="${esc(a.backend)}" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></label>
      <label class="largo">Token<input id="aj-token" type="password" value="${esc(a.token)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>
    <div class="linha-flex"><button class="btn sec peq" type="button" data-acao="ver-token">Mostrar token</button><span class="nota">${a.token ? `${a.token.length} caracteres, termina em …${esc(a.token.slice(-4))}` : "sem token"}</span></div>
    <p class="nota">O token fica só neste aparelho e vai no corpo da chamada, nunca na URL.</p>
    <div class="linha-flex"><button class="btn" type="submit">Salvar</button><button class="btn sec" type="button" data-acao="testar">Testar conexão</button></div>
    <p class="nota" id="testeMsg"></p>
  </form>
  <details class="bloco"><summary>Como instalar o Apps Script na planilha</summary>
    <ol class="nota" style="padding-left:18px;margin:0">
      <li>No computador, abra a planilha “Diário de Uso — Perfumes” → <b>Extensões → Apps Script</b>.</li>
      <li>Apague o conteúdo de <code>Code.gs</code>, cole o código de <a href="https://raw.githubusercontent.com/guiportoflorido/perfumista-diario/main/backend/Code.gs" target="_blank" rel="noopener">backend/Code.gs</a> e salve (⌘S).</li>
      <li><b>Implantar → Nova implantação</b> → engrenagem → <b>App da Web</b> · Executar como <b>Eu</b> · Quem pode acessar <b>Qualquer pessoa</b> → Implantar e autorizar com sua conta.</li>
      <li>No topo do editor, escolha a função <b>configurar</b> e clique em <b>Executar</b>. O registro de execução mostra a <b>URL</b> e o <b>Token</b>.</li>
      <li>Copie cada linha no Mac e cole aqui no iPhone (pode colar a linha inteira, com “Token:”; o app limpa). Salvar → <b>Testar conexão</b>.</li>
    </ol>
  </details>
  <div class="bloco"><h3>Dados</h3><dl class="kv">
    <dt>Frascos</dt><dd>${S.frascos.length} (grade ${S.frascos.filter(f => f.camada === "grade" && f.tier !== "D").length}) · ativos agora ${S.frascosAtivos.length}</dd>
    ${Object.entries(S.versao).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}
    <dt>Planilha</dt><dd>${planilha().lido ? `lida em ${new Date(planilha().lido).toLocaleString("pt-BR")} · ${planilha().tiers.length} linhas em Tiers · ${planilha().diario.length} no Diário` : "ainda não lida"}
      ${S.sync.estado === "erro" ? `<br><span class="erro-txt">Última tentativa falhou: ${esc(S.sync.msg)}</span>` : ""}</dd>
  </dl>
  <div class="linha-flex"><button class="btn sec peq" data-acao="ler-planilha">Ler planilha agora</button></div>
  <p class="nota" id="lerMsg"></p></div>
  ${blocoMedicoes()}
  ${blocoSprays()}
  ${blocoAvisosTiers()}`;
}

/** Ajustes › Sprays: soma opcional ao número de sprays do modelo (saiu de Análises em 5.77). */
function blocoSprays() {
  const a = ajSpray();
  return `<div class="bloco" id="sprays"><h3>Sprays · ajuste opcional</h3>
    <label class="linha-flex"><input type="checkbox" id="spr-ativo" ${a.ativo ? "checked" : ""} style="width:auto"> Somar sprays ao número do modelo</label>
    <div class="campos">
      <label>Geral (+N)<input id="spr-geral" inputmode="numeric" value="${esc(a.geral ?? 0)}"></label>
      <label class="largo">Por frasco (um por linha: Nome = N)<textarea id="spr-por" rows="3" placeholder="Odéon = 1">${esc(Object.entries(a.por || {}).map(([k, v]) => `${k} = ${v}`).join("\n"))}</textarea></label>
    </div>
    <p class="nota">Desligado por padrão. O número do modelo continua visível; o ajuste nunca passa do teto do frasco (EDP/extrait 4, EDT 5, beasts com teto próprio) e não mexe no Désobéissant (6–7).</p>
    <div class="linha-flex"><button class="btn peq" data-acao="salvar-spr">Salvar ajuste</button><button class="btn sec peq" data-acao="spr-sugerir">Usar o desvio medido</button></div>
  </div>`;
}

/** Ajustes › Medições na pele: liga/desliga a correção de longevidade e aptidão e mostra o que já foi corrigido. */
function blocoMedicoes() {
  const o = opcoesMedicoes(), h = x => `${virg(x)} h`;
  const linha = m => [esc(m.nome), m.longev ? `longev ${h(m.longev.de)} → ${h(m.longev.para)} (${m.longev.n} noites)` : "",
    ...m.apt.map(a => `${ROT_OC[a.ocasiao]} apt ${a.de} → ${a.para} (média ${nf(a.media)} em ${a.n} usos)`)].filter(Boolean).join(" · ");
  return `<div class="bloco" id="medicoes"><h3>Medições na pele</h3>
    <p class="nota">Corrige, por frasco, a longevidade (vivo/fraco/morto respondido na Noite: vivo 12 h · fraco 8 h · morto 5 h) e a aptidão por ocasião (NotaDia: média ≥ 4,5 sobe 1, ≤ 2,5 desce 1). Entra antes do modelo, como os tiers da planilha.</p>
    <label class="linha-flex"><input type="checkbox" id="med-ativo" ${o.ativo ? "checked" : ""} style="width:auto"> Usar medições para corrigir o modelo</label>
    <div class="campos">
      <label>Mínimo de noites para longevidade<input id="med-sobrev" inputmode="numeric" value="${esc(o.minSobrev)}"></label>
      <label>Mínimo de usos por ocasião para aptidão<input id="med-nota" inputmode="numeric" value="${esc(o.minNota)}"></label>
    </div>
    <div class="linha-flex"><button class="btn peq" data-acao="salvar-medicoes">Salvar</button></div>
    <h3 style="margin-top:6px">O que já foi corrigido</h3>
    ${!o.ativo ? `<p class="nota">Desligado: o modelo usa só a ficha.</p>` : S.medidos.length ? `<ul class="nota" style="padding-left:18px;margin:0">${S.medidos.map(m => `<li>${linha(m)}</li>`).join("")}</ul>` : `<p class="nota">Ainda sem frasco com dados suficientes.</p>`}
  </div>`;
}

// ───────────────────────── ficha ─────────────────────────
let reabrirFicha = null;   // reabre a ficha aberta depois de enviar/remover foto
function abrirFicha(nome) {
  reabrirFicha = () => abrirFicha(nome);
  const f = S.frascosAtivos.find(x => x.nome === nome) || S.frascos.find(x => x.nome === nome), fi = S.fichas[nome];
  if (!f || !fi) return;
  const usos = historico().filter(r => r.perfume === nome && ehUso(r));
  const ult = usos[usos.length - 1];
  $("#folha").innerHTML = `<div class="veu" data-fechar><div class="folha" role="dialog" aria-modal="true" aria-labelledby="fichaT">
    <div class="linha-flex">${iconeFicha(doMercado(f.casa, nome), arqIcone(f.arquetipo, 34))}<h2 id="fichaT">${esc(nome)}</h2>${tierHTML(f.tier)}<span class="esp"></span><button class="btn sec peq" data-fechar>Fechar</button></div>
    ${(() => { const m = doMercado(f.casa, nome); return fotoFicha(m || { nome }, { editavel: Boolean(m && configurado()), id: m ? m.casa + "||" + m.nome : "",
      motivo: m ? "" : "Para pôr foto, o frasco precisa estar na aba Mercado da planilha com a mesma casa e nome." }); })()}
    <p class="nota ficha-sub">${esc(f.casa)} · ${esc(fi.conc)} · ${arqTag(f.arquetipo)}</p>
    <dl class="kv">
      <dt>Pirâmide</dt><dd>${esc(fi.perfil)} <span class="nota">· fonte: ${esc(S.versao.fichas)}</span></dd>
      <dt>Aptidão</dt><dd>${f.apt_original ? `${OCASIOES.filter(o => o in f.apt).map(o => f.apt[o] !== f.apt_original[o]
        ? `${o} <b>${f.apt[o]}</b> <span class="nota">(${f.apt_original[o]})</span>` : `${o} ${f.apt[o]}`).join(" · ")} <span class="selo">ajustado por NotaDia</span>` : esc(fi.aptidao)}</dd>
      <dt>Eixo · doçura · peso</dt><dd>${esc(fi.eixo)} · ${esc(fi.doc)} · ${esc(fi.peso)}</dd>
      <dt>Td</dt><dd>${{ C: "sobe no ar carregado", S: "sobe no ar seco", N: "indiferente" }[f.td]}</dd>
      <dt>Sprays-base</dt><dd>${esc(fi.sprays_base)}</dd>
      <dt>Janelas</dt><dd>${esc(fi.janelas)}${janelasHTML(nome)}</dd>
      ${(() => { const nt = notaPorFrascoFaixa(historico(), S.frascosAtivos.length ? S.frascosAtivos : S.frascos).get(nome);
        return nt ? `<dt>NotaDia</dt><dd>média ${nf(nt.media)} em ${nt.n} uso${nt.n > 1 ? "s" : ""}</dd>` : ""; })()}
      <dt>Performance</dt><dd>${f.perf_origem === "medido" ? `Longevidade: ${virg(f.longev)} h medida em ${f.longev_n} noites (estimativa era ${virg(f.longev_estimada_original)} h)<br>` : `~${f.longev} h · `}projeção ${f.proj}/5 · curva ${{ S: "saída manda", L: "linear", F: "fundo manda" }[f.curva]}${f.perf_origem === "medido" ? `<span class="selo">medido</span>` : f.perf_estimada ? `<span class="selo aviso">estimado por regra</span>` : `<span class="selo">da leitura da ficha</span>`}${(() => {
        const sv = sobrevivencia(historico(), S.frascos).get(nome);
        return sv ? `<br>Na pele: ${sv.vivo} vivo · ${sv.fraco} fraco · ${sv.morto} morto <span class="nota">(${sv.n} noite${sv.n > 1 ? "s" : ""})</span>` : ""; })()}</dd>
      ${(() => { const its = (S.resultado?.slots || []).map(so => [so, itemDoDia(so, nome)]).filter(([, t]) => t);
        return its.length ? `<dt>Hoje</dt><dd class="ficha-pq">${its.map(([so, t]) => { const pos = so.ranking.findIndex(x => x.nome === nome) + 1;
          return `${so.nome === "Dia" ? "☀︎ Dia" : "☾ Noite"}${pos ? ` · #${pos}` : ""} · score <b>${t.score.toFixed(0)}</b>${porqueHTML(t)}`; }).join("")}</dd>` : ""; })()}
      <dt>Vizinhos</dt><dd>${esc(fi.vizinhos)}</dd>
      <dt>Leitura</dt><dd>${esc(fi.leitura)}</dd>
      <dt>Uso</dt><dd>${ult ? `último em ${esc(ult.data)} (${slotNome(ult.slot)}) · ${usos.length} registro${usos.length > 1 ? "s" : ""} no diário` : "sem registro no diário"}</dd>
    </dl>
  </div></div>`;
  $("#folha .folha button[data-fechar]").focus();
}
function janelasHTML(nome) {
  const js = S.janelas.get(nome) || [];
  if (!js.length) return "";
  const porFaixa = new Map(); for (const j of js) { if (!porFaixa.has(j.faixaIdx)) porFaixa.set(j.faixaIdx, []); porFaixa.get(j.faixaIdx).push(j); }
  return `<ul class="janelas">${[...porFaixa.entries()].sort((a, b) => a[0] - b[0]).map(([i, l]) => `<li>${faixaHTML(i)}: ${l.map(j => `${ROT_OC[j.ocasiao]}${j.papel !== "Também" ? ` <b>(${j.papel})</b>` : ""}`).join(", ")}</li>`).join("")}</ul>`;
}
function abrirMercado(id, { confirmarRemover = false } = {}) {
  if (id !== null) reabrirFicha = () => abrirMercado(id);
  const novo = id === null;
  const p = novo ? {} : (listaMercado().lista || []).find(x => x.casa + "||" + x.nome === id);
  if (!p) return;
  S.mercadoAberto = novo ? null : p;
  $("#folha").innerHTML = `<div class="veu" data-fechar><div class="folha" role="dialog" aria-modal="true" aria-labelledby="fichaT">${fichaEditavel(p, { arquetipos: S.arquetipos, editavel: Boolean(cachePlanilha()?.existe) && configurado(), novo, confirmarRemover, amostras: novo ? null : amostrasDoPerfume(p) })}</div></div>`;
  if (!novo && !confirmarRemover) {
    const ficha = $("#folha .folha .linha-flex");
    ficha.insertAdjacentHTML("afterend", '<button type="button" class="btn" data-simular>Simular compra</button>');
  }
  (novo ? $("#me-casa") : $("#folha .folha button[data-fechar]"))?.focus();
}

function lerFormMercado(form) {
  const v = id => form.querySelector("#" + id);
  return { "me-casa": v("me-casa").value, "me-nome": v("me-nome").value, "me-notas": v("me-notas").value, "me-tier": v("me-tier").value, "me-posse": v("me-posse").value,
    "me-arq": v("me-arq").value, "me-nariz": v("me-nariz").value, "me-resumo": v("me-resumo").value, "me-topo": v("me-topo").value,
    "me-coracao": v("me-coracao").value, "me-base": v("me-base").value, "me-wish": v("me-wish").checked };
}

async function salvarMercado(form) {
  const novo = Boolean(form.dataset.novo), p = novo ? {} : S.mercadoAberto;
  const campos = camposAlterados(p, lerFormMercado(form));
  if (novo && (!campos.Casa || !campos.Perfume)) { toast("Preencha casa e perfume."); return; }
  if (!Object.keys(campos).length) { toast("Nada mudou."); return; }
  const btn = form.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Salvando…";
  try {
    const r = novo ? await adicionarNaPlanilha(campos) : await editarNaPlanilha(p.casa, p.nome, campos);
    fecharFolha();
    toast(novo ? `${campos.Perfume} adicionado à base${r.tiers ? " e à aba Tiers" : ""}.`
      : `Salvo: ${Object.keys(campos).join(", ")}${r.tiers ? (r.tiers.nova ? " (linha nova na aba Tiers)" : " (aba Tiers atualizada)") : ""}.`);
    if (r.tiers) { await baixarPlanilha().catch(() => {}); aplicarPlanilha(); recalcular(); } else render();
  } catch (e) { btn.disabled = false; btn.textContent = novo ? "Adicionar à base" : "Salvar na planilha"; toast(`Não salvou: ${e.message}`); }
}

async function removerMercado() {
  const p = S.mercadoAberto;
  if (!p) return;
  if (!S.confirmandoRemocao) { S.confirmandoRemocao = true; abrirMercado(p.casa + "||" + p.nome, { confirmarRemover: true }); return; }
  S.confirmandoRemocao = false;
  try { await removerNaPlanilha(p.casa, p.nome); fecharFolha(); toast(`${p.nome} removido da base do Mercado.`); render(); }
  catch (e) { toast(`Não removeu: ${e.message}`); }
}

/** Edição direto na tabela do Mercado: grava um campo e atualiza a tela; tier/posse também vão para a aba Tiers. */
async function editarCelula(el, p, campo, valor) {
  const cel = el.closest("td"); cel?.classList.add("salvando");
  try {
    const r = await editarNaPlanilha(p.casa, p.nome, { [campo]: valor });
    toast(`${p.nome}: ${campo === "Wishlist" ? (valor ? "na wishlist ★" : "fora da wishlist") : `${campo} → ${valor || "—"}`}`);
    if (r.tiers) { baixarPlanilha().then(() => { aplicarPlanilha(); recalcular(); }).catch(() => {}); }
  } catch (e) { toast(`Não salvou: ${e.message}`); }
  render();
}

async function criarMercado() {
  if (!S.mercadoBase) { toast("A base ainda está carregando; tente de novo em instantes."); return; }
  S.criandoMercado = true; render();
  try {
    const n = await criarNaPlanilha(linhasParaCriar(S.mercadoBase, planilha().tiers));
    await baixarMercado();
    toast(`Aba Mercado criada na planilha com ${n} perfumes.`);
  } catch (e) { toast(`Não criei a aba: ${e.message}`); }
  S.criandoMercado = false; render();
}

function fecharFolha() { $("#folha").innerHTML = ""; }

// ───────────────────────── fotos ─────────────────────────
async function enviarFoto(input) {
  const arq = input.files?.[0], [casa, nome] = input.dataset.foto.split("||");
  if (!arq) return;
  const rot = input.closest("label"); if (rot) rot.firstChild.textContent = "Enviando…";
  try {
    fotoNoCache(casa, nome, await subirFoto(casa, nome, await reduzirImagem(arq)));
    toast(`Foto de ${nome} salva na planilha (aba Fotos).`);
  } catch (e) { toast(`Foto não salva: ${e.message}`); }
  render(); reabrirFicha?.();
}

async function removerFoto(id) {
  const [casa, nome] = id.split("||");
  try { await removerFotoPlanilha(casa, nome); fotoNoCache(casa, nome, ""); toast(`Foto de ${nome} apagada da planilha.`); }
  catch (e) { toast(`Não removi: ${e.message}`); }
  render(); reabrirFicha?.();
}

// ───────────────────────── eventos ─────────────────────────
function mudarDia(fn) { const d = estadoDia(); fn(d); salvarDia(d); recalcular(); }

let gestoCapa;
document.addEventListener("touchstart", e => {
  gestoCapa = e.target.closest(".capa") && e.touches.length===1 ? e.touches[0] : null;
}, {passive:true});
document.addEventListener("touchend", e => {
  if (!gestoCapa) return;
  const dx=e.changedTouches[0].clientX-gestoCapa.clientX, dy=e.changedTouches[0].clientY-gestoCapa.clientY;
  gestoCapa=null;
  const opcoes=document.querySelectorAll("[data-slide]");
  if (opcoes.length && Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5)
    opcoes[(S.slide+(dx<0?1:-1)+opcoes.length)%opcoes.length]?.click();
}, {passive:true});

document.addEventListener("click", async e => {
  if (e.target.closest("label.ed, select[data-ed], select[data-am-status], select[data-am-dono]")) return;   // seletores na linha: não abrir a ficha
  if (e.target.closest("label")?.querySelector("input[data-foto]")) return;   // seletor de foto: o navegador abre a câmera/galeria
  if (S.multiAberto && !e.target.closest("details.multi")) { S.multiAberto = null; document.querySelectorAll("details.multi[open]").forEach(d => { d.open = false; }); }
  const b = e.target.closest("button, [data-fechar], [data-ficha], [data-merc], [data-amostra]");
  if (!b) return;
  if (b.hasAttribute("data-aprender")) {
    gravar("adaptarDNA", !ler("adaptarDNA", true)); recalcular(); return;
  }
  if (b.hasAttribute("data-slide")) {
    S.slide = Number(b.dataset.slide);
    $(".capa").outerHTML = capa(estadoDia());
    $(".modos [aria-pressed=true]")?.focus({preventScroll:true});
    return;
  }
  if (b.hasAttribute("data-simular")) {
    const atual = $("#folha .bb");
    if (atual) { atual.remove(); b.textContent="Simular compra"; return; }
    b.insertAdjacentHTML("afterend", simular(S.mercadoAberto, {frascos:S.frascosAtivos, fichas:S.fichas, hoje:hojeISO(), hist:historico()}, listaMercado().lista));
    b.textContent="Recolher simulação";
    return;
  }
  if (b.hasAttribute("data-orbita")) {
    const form = $("#formMercado");
    if (configurado() && form && Object.keys(camposAlterados(S.mercadoAberto,lerFormMercado(form))).length) {
      toast("Salve as alterações da ficha antes de abrir o Universo."); return;
    }
    S.candidato = S.mercadoAberto;
    fecharFolha(); irPara("colecao"); S.sub.colecao="universo"; render(); window.scrollTo(0,0); return;
  }
  if (b.hasAttribute("data-voltar-bb")) {
    const p = S.candidato;
    S.candidato=null;
    irPara("mercado"); render(); abrirMercado(p.casa+"||"+p.nome);
    $("[data-simular]")?.click(); return;
  }
  if (b.dataset.multiLimpar === "su-arq") { S.suArq = []; S.multiAberto = null; gravar("suArq", S.suArq); render(); return; }
  if (b.dataset.multiLimpar === "mu-arq") { S.muArq = []; S.multiAberto = null; gravar("muArq", S.muArq); render(); return; }
  if (b.dataset.multiLimpar) {   // "Limpar" dentro de um filtro de múltipla escolha (col-casa → campo casa)
    const k = b.dataset.multiLimpar.replace(/^col-/, "");
    S.filtro = { ...S.filtro, [k]: [] }; S.multiAberto = null; gravar("filtro", S.filtro); render(); return;
  }
  if (b.dataset.atalho === "historico") { irPara("historico"); render(); window.scrollTo(0, 0); return; }
  if (b.hasAttribute("data-temperatura")) {
    $(".clima-mais").open = $("#ajClima").open = true;
    $('[data-ov="Tmin"]').focus();
    return;
  }
  if (b.dataset.opcoes) {
    const alvo = document.querySelector('[data-periodo="' + b.dataset.opcoes + '"]');
    const detalhes = alvo?.closest("details");
    if (detalhes) detalhes.open = true;
    alvo?.focus({ preventScroll: true });
    alvo?.scrollIntoView({ block: "start" });
    return;
  }
  if (b.id === "seloGrade") { irPara("ajustes"); render(); window.scrollTo(0, 0); setTimeout(() => $("#avisosTiers")?.scrollIntoView({ block: "center" }), 50); return; }
  if (b.dataset.dna) {
    const campo = b.dataset.dna;
    if (campo === "registro") { irPara("registrar"); render(); window.scrollTo(0, 0); return; }
    if (campo === "dias" || campo === "mala") {
      S.filtroAnimado = campo;
      dna[campo] = Number(b.dataset.valor);
      render();
      document.querySelector('[data-dna="' + campo + '"][aria-pressed="true"]')?.focus({ preventScroll: true });
    }
    return;
  }
  if (b.closest("#abas")) { S.candidato = null; const g = b.dataset.aba; S.aba = abaDe(g, S.sub[g]); S.regDia = null; render(); window.scrollTo(0, 0); return; }
  if (b.dataset.subGrupo) { S.candidato = null;   // trocar de sub-aba sem rolar para o topo
    const g = b.dataset.subGrupo; S.sub = { ...S.sub, [g]: b.dataset.sub }; gravar("sub", S.sub);
    S.aba = abaDe(g, b.dataset.sub); render(); return;
  }
  if (b.hasAttribute("data-fechar") && (e.target === b || b.tagName === "BUTTON")) { fecharFolha(); return; }
  if (b.dataset.ficha) { abrirFicha(b.dataset.ficha); return; }
  if (b.dataset.vivo && b.closest("[data-vivo-alvo]")) {
    const g = b.closest("[data-vivo-alvo]"), alvo = document.getElementById(g.dataset.vivoAlvo);
    const novo = alvo.value === b.dataset.vivo ? "" : b.dataset.vivo;   // tocar de novo limpa (é opcional)
    alvo.value = novo;
    g.querySelectorAll("button[data-vivo]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.vivo === novo)));
    return;
  }
  if (b.dataset.nota !== undefined && b.closest("[data-nota-alvo]")) {
    const g = b.closest("[data-nota-alvo]"), alvo = document.getElementById(g.dataset.notaAlvo);
    const novo = alvo.value === b.dataset.nota ? "" : b.dataset.nota;
    if (novo) reagirNota(b);
    alvo.value = novo;
    g.querySelectorAll("button[data-nota]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.nota === novo && novo !== "")));
    return;
  }
  if (b.dataset.mmSlot) { abrirEscolha(b.dataset.mmSlot); return; }
  if (b.dataset.mmNome) { escolherPerfume(b.dataset.mmNome); return; }
  if (b.dataset.mmDia) { S.regDia = b.dataset.mmDia; render(); return; }
  if (b.dataset.editarReg) { abrirEdicaoRegistro(b.dataset.editarReg); return; }
  if (b.dataset.colOrd) { S.filtro = { ...S.filtro, ords: tocarOrd(ordsDe(S.filtro, "tier"), b.dataset.colOrd) }; gravar("filtro", S.filtro); render(); return; }
  if (b.dataset.ordDir) { mudarOrdem(b.dataset.ordDir, Number(b.dataset.n), { inverter: true }); return; }
  if (b.dataset.dia) { const el = $("#calInfo"); if (el) el.innerHTML = b.dataset.info; document.querySelectorAll(".cal .dia.sel").forEach(x => x.classList.remove("sel")); b.classList.add("sel"); return; }
  if (b.dataset.exp) { S.exp = b.dataset.exp; gravar("exp", S.exp); render(); return; }
  if (b.dataset.acao === "copiar-diario") { copiarDiario(); return; }
  if (b.dataset.acao === "salvar-medicoes") {
    const n = id => Math.max(3, Math.round(Number($(id).value.replace(",", "."))) || 3);
    const med = { ativo: $("#med-ativo").checked, minSobrev: n("#med-sobrev"), minNota: n("#med-nota") };
    salvarAjustes({ ...ler("ajustes", {}), medicoes: med });
    recalcular();
    toast(`Medições ${med.ativo ? "ligadas" : "desligadas"}${med.ativo ? ` · ${S.medidos.length} frasco${S.medidos.length === 1 ? "" : "s"} corrigido${S.medidos.length === 1 ? "" : "s"}` : ""}.`);
    return;
  }
  if (b.dataset.hr) { S.filtroAnimado = "periodo"; S.hr = { ...S.hr, preset: b.dataset.hr }; gravar("hr", S.hr); render(); return; }
  if (b.dataset.edWish) { const p = (listaMercado().lista || []).find(x => x.casa + "||" + x.nome === b.dataset.edWish); if (p) editarCelula(b, p, "Wishlist", p.wish ? "" : "✓"); return; }
  if (b.dataset.merc) { S.confirmandoRemocao = false; abrirMercado(b.dataset.merc); return; }
  if (b.dataset.fotoRemover) { removerFoto(b.dataset.fotoRemover); return; }
  if (b.dataset.amostra) { S.confirmandoRemocao = false; abrirAmostra(b.dataset.amostra); return; }
  if (b.dataset.amNova) { S.confirmandoRemocao = false; abrirAmostra(null, { prefixo: b.dataset.amNova }); return; }
  if (b.dataset.am) { S.am = { ...S.am, [b.dataset.am]: b.dataset.v }; gravar("am", S.am); render(); return; }
  if (b.dataset.amOrd) { S.am = { ...S.am, ords: tocarOrd(ordsDe(S.am, "status"), b.dataset.amOrd) }; gravar("am", S.am); render(); return; }
  if (b.dataset.mfOrd) { S.mf = { ...S.mf, ords: tocarOrd(ordsDe(S.mf, "tier"), b.dataset.mfOrd) }; gravar("mf", S.mf); render(); return; }
  if (b.dataset.mf) { S.mf = { ...S.mf, [b.dataset.mf]: b.dataset.v }; S.mfLimite = 60; gravar("mf", S.mf); render(); return; }
  if (b.dataset.mfArq) { S.mf = { ...S.mf, arq: S.mf.arq === b.dataset.mfArq ? "" : b.dataset.mfArq }; S.mfLimite = 60; gravar("mf", S.mf); render(); $("#mf-q")?.scrollIntoView({ block: "center" }); return; }
  if (b.dataset.tema) { gravar("tema", b.dataset.tema); aplicarTema(); render(); return; }
  if (b.dataset.filtro) { S.filtro = { ...S.filtro, [b.dataset.filtro]: b.dataset.v }; gravar("filtro", S.filtro); render(); return; }
  if (b.dataset.pbfaixa) { S.pbFaixa = Number(b.dataset.pbfaixa); render(); return; }
  if (b.dataset.chip) { const k = b.dataset.chip, v = b.dataset.v; mudarDia(d => { d[k] = v; }); return; }
  if (b.dataset.extra) { const v = b.dataset.extra; mudarDia(d => { d.extras = d.extras.includes(v) ? d.extras.filter(x => x !== v) : [...d.extras, v]; }); return; }
  if (b.dataset.mdPer) { S.mdPer = b.dataset.mdPer; gravar("mdPer", S.mdPer); render(); return; }
  if (b.dataset.mdOc) { S.mdOc = b.dataset.mdOc === "todas" ? "" : b.dataset.mdOc; gravar("mdOc", S.mdOc); render(); return; }
  if (b.dataset.pbFonte) { S.pbFonte = b.dataset.pbFonte; gravar("pbFonte", S.pbFonte); aplicarPlanilha(); recalcular(); return; }
  if (b.dataset.mapaVer) { S.mapaVer = b.dataset.mapaVer; gravar("mapaVer", S.mapaVer); render(); return; }
  if (b.dataset.usoVer) { S.usoVer = b.dataset.usoVer; gravar("usoVer", S.usoVer); render(); return; }
  if (b.dataset.usoNomes) { S.usoNomes = b.dataset.usoNomes === "1"; gravar("usoNomes", S.usoNomes); render(); return; }
  if (b.dataset.mapaVista) { S.mapaVista = b.dataset.mapaVista; gravar("mapaVista", S.mapaVista); render(); return; }
  if (b.dataset.mapaRot) { S.mapaRot = b.dataset.mapaRot; gravar("mapaRot", S.mapaRot); render(); return; }
  if (b.dataset.rodaVer) { S.rodaVer = b.dataset.rodaVer; gravar("rodaVer", S.rodaVer); render(); return; }
  if (b.dataset.ir) { irPara(b.dataset.ir); render(); window.scrollTo(0, 0); return; }
  if (b.dataset.roletaSlot) { abrirRoletaSlot(b.dataset.roletaSlot); return; }
  if (b.dataset.acao === "wrapped") { abrirWrappedMes(b.dataset.mes); render(); return; }
  if (b.dataset.acao === "ativar-chacoalho") {
    S.motionOk = await pedirMovimento();
    render(); toast(S.motionOk ? "Chacoalhe para sortear." : "Sem permissão de movimento: use “Me surpreenda”.");
    return;
  }
  if (b.dataset.usei) {
    const so = S.resultado.slots.find(s => (s.nome === "Dia" ? "M" : "N") === b.dataset.slot);
    abrirRegistro({ perfume: b.dataset.usei, slot: b.dataset.slot, sprays: b.dataset.ajustado, sugerido: b.dataset.sprays, ocasiao: ocasiaoDominante(so) });
    return;
  }
  if (b.dataset.descartar) { descartar(b.dataset.descartar); toast("Registro descartado."); recalcular(); return; }
  if (b.dataset.troca) {
    b.disabled = true;
    const r = await enviar({ trocaId: b.dataset.troca, tipo: b.dataset.tipo });
    toast(r.enviadas ? (b.dataset.tipo === "segunda" ? "Gravado como 2ª aplicação." : "Gravado como troca.") : `Não gravou: ${r.erro || "sem resposta"}`);
    await sincronizar({ silencioso: true }); return;
  }
  const acao = b.dataset.acao;
  if (acao === "soUm") mudarDia(d => { d.soUm = !d.soUm; });
  else if (acao === "limpar-ov") mudarDia(d => { d.override = {}; });
  else if (acao === "clima") atualizarClima();
  else if (acao === "usar-texto") mudarDia(d => { d.textoManual = $("#entrada").value; });
  else if (acao === "soltar-texto") mudarDia(d => { d.textoManual = null; });
  else if (acao === "restaurar") { salvarAjustes({}); toast("Ajustes restaurados."); render(); atualizarClima(); }
  else if (acao === "sync") sincronizar();
  else if (acao === "apagar-reg") apagarRegistroEditando();
  else if (acao === "ver-gaps") { S.verGaps = !S.verGaps; render(); }
  else if (acao === "roda-custo") { S.rodaVer = S.rodaVer === "grade" ? "tudo" : "grade"; gravar("rodaVer", S.rodaVer); render(); }
  else if (acao === "mf-mais") { S.mfLimite += 120; render(); }
  else if (acao === "criar-mercado") criarMercado();
  else if (acao === "novo-mercado") { S.confirmandoRemocao = false; abrirMercado(null); }
  else if (acao === "remover-mercado") removerMercado();
  else if (acao === "nova-amostra") { S.confirmandoRemocao = false; abrirAmostra(null); }
  else if (acao === "remover-amostra") excluirAmostra();
  else if (acao === "mf-limpar") {
    S.mf = { ords: S.mf.ords }; S.mfLimite = 60; gravar("mf", S.mf);
    render();
  }
  else if (acao === "col-limpar") { S.filtro = { ords: S.filtro.ords }; S.multiAberto = null; gravar("filtro", S.filtro); render(); }
  else if (acao === "am-limpar") { S.am = { ords: S.am.ords }; gravar("am", S.am); render(); }
  else if (acao === "ler-planilha") {
    const m = $("#lerMsg"); m.textContent = "Lendo a planilha…";
    try {
      const d = await baixarPlanilha(); aplicarPlanilha(); S.sync = { estado: "ok", msg: "" };
      toast(`Planilha lida: ${lerTiers(d.tiers).length} linhas em Tiers, ${lerDiario(d.diario).length} no Diário.`); recalcular();
    } catch (err) { S.sync = { estado: "erro", msg: err.message }; m.innerHTML = `<span class="erro-txt">Falhou: ${esc(err.message)}</span>`; }
  }
  else if (acao === "salvar-spr") {
    const por = {};
    for (const l of $("#spr-por").value.split("\n")) { const m = l.match(/^(.+?)\s*=\s*([+-]?\d+)\s*$/); if (m) por[m[1].trim()] = Number(m[2]); }
    gravar("sprays_ajuste", { ativo: $("#spr-ativo").checked, geral: Number($("#spr-geral").value) || 0, por });
    toast($("#spr-ativo").checked ? "Ajuste de sprays ligado." : "Ajuste de sprays salvo (desligado)."); recalcular();
  } else if (acao === "spr-sugerir") {
    const { calibracao } = await import("./estatisticas.js");
    const cal = calibracao([...historico(), ...fila()]);
    $("#spr-geral").value = String(Math.round(cal.geral));
    $("#spr-por").value = cal.por.filter(p => p.n >= 3 && Math.round(p.media) !== Math.round(cal.geral)).map(p => `${p.nome} = ${Math.round(p.media)}`).join("\n");
    toast("Preenchido com o desvio medido (frascos com 3+ registros). Revise e salve.");
  }
  else if (acao === "ver-token") { const el = $("#aj-token"); el.type = el.type === "password" ? "text" : "password"; b.textContent = el.type === "password" ? "Mostrar token" : "Esconder token"; }
  else if (acao === "testar") {
    const m = $("#testeMsg"); m.textContent = "Testando…";
    try { const j = await chamar("ping"); toast(`Conectado à planilha “${j.planilha}”.`); sincronizar({ silencioso: true }); atualizarClima(); }
    catch (err) { m.innerHTML = `<span class="erro-txt">Falhou: ${esc(err.message)}</span>`; }
  }
});

document.addEventListener("change", e => {
  const el = e.target;
  // trocar data/slot no registro ou na edição: mostra (ou some) a pergunta sobre o perfume da manhã
  if (["rg-data", "rg-slot", "ed-data", "ed-slot"].includes(el.id)) {
    const px = el.id.slice(0, 2), box = document.getElementById(`${px}-vivo-box`);
    if (box) box.innerHTML = blocoVivo(px, $(`#${px}-data`).value, $(`#${px}-slot`).value, $(`#${px}-vivo`)?.value || "");
  }
  // slot Praia/Esporte já traz a ocasião; ao sair dele, limpa a que veio junto. Ocasião escolhida à mão não muda.
  if (el.id === "rg-slot" || el.id === "ed-slot") {
    const oc = $(`#${el.id.slice(0, 2)}-ocasiao`);
    if (oc && (!oc.value || Object.values(OCAS_DO_SLOT).includes(oc.value))) oc.value = OCAS_DO_SLOT[el.value] || "";
  }
  if (el.dataset.ov) { const k = el.dataset.ov, v = el.value.trim().replace(",", "."); mudarDia(d => { if (v === "") delete d.override[k]; else d.override[k] = v.toLowerCase() === "nd" ? "nd" : v; }); return; }
  if (el.dataset.foto !== undefined && el.type === "file") { enviarFoto(el); return; }
  if (el.dataset.amStatus) { mudarStatusAmostra(el, el.dataset.amStatus, el.value); return; }
  if (el.id === "am-tipo") { S.am = { ...S.am, tipo: el.value }; gravar("am", S.am); render(); return; }
  if (el.id?.startsWith("amf-")) { S.am = { ...S.am, [el.id.slice(4)]: el.value }; gravar("am", S.am); render(); return; }
  if (el.dataset.amDono) { mudarDonoAmostra(el, el.dataset.amDono, el.value); return; }
  if (el.id === "am-nome" || el.id === "am-casa") { if ($("#formAmostra")?.dataset.novo) preencherDoMercado({ completarCasa: el.id === "am-nome" }); return; }
  if (el.id?.startsWith("av-")) { el.dataset.mexido = "eu"; return; }
  if (el.dataset.ed) { const p = (listaMercado().lista || []).find(x => x.casa + "||" + x.nome === el.dataset.id); if (p) editarCelula(el, p, el.dataset.ed, el.value); return; }
  if (el.dataset.ordSel) { mudarOrdem(el.dataset.ordSel, Number(el.dataset.n), { k: el.value }); return; }
  if (el.id === "hr-de" || el.id === "hr-ate") { S.hr = { ...S.hr, [el.id === "hr-de" ? "de" : "ate"]: el.value }; gravar("hr", S.hr); render(); return; }
  if (/^mf-(posse|arq|wish|casa|tier|am)$/.test(el.id || "")) { S.mf = { ...S.mf, [el.id.slice(3)]: el.value }; S.mfLimite = 60; gravar("mf", S.mf); render(); return; }
  if (el.dataset.multiCol) {   // filtro de múltipla escolha da Coleção: marca/desmarca e mantém o campo aberto
    const k = el.dataset.multiCol, s = new Set(listaFiltro(S.filtro[k]));
    if (el.checked) s.add(el.value); else s.delete(el.value);
    S.filtro = { ...S.filtro, [k]: [...s] }; S.multiAberto = `col-${k}`; gravar("filtro", S.filtro); render(); return;
  }
  if (el.dataset.multiMu) {   // Análises › Ranking de mais uso: filtro de arquétipo
    const s = new Set(listaFiltro(S.muArq));
    if (el.checked) s.add(el.value); else s.delete(el.value);
    S.muArq = [...s]; S.multiAberto = "mu-arq"; gravar("muArq", S.muArq); render(); return;
  }
  if (el.dataset.multiSu) {   // Análises › Dias sem uso: filtro de arquétipo
    const s = new Set(listaFiltro(S.suArq));
    if (el.checked) s.add(el.value); else s.delete(el.value);
    S.suArq = [...s]; S.multiAberto = "su-arq"; gravar("suArq", S.suArq); render(); return;
  }
  if (/^col-(arq|faixa|oc|casa|tier|eixo|am|camada)$/.test(el.id || "")) { S.filtro = { ...S.filtro, [el.id.slice(4)]: el.value }; gravar("filtro", S.filtro); render(); return; }
  if (el.id === "wr-mes") { S.wrMes = el.value; render(); return; }
  if (el.id === "aj-chacoalhar") { gravar("chacoalhar", el.checked); cuidarChacoalho(); toast(el.checked ? "Chacoalhar ligado." : "Chacoalhar desligado."); return; }
  if (el.id === "testar") mudarDia(d => { d.testar = el.value.trim(); });
  if (el.id === "roupa") mudarDia(d => { d.roupa = el.value.trim(); });
});

// filtro de múltipla escolha: um aberto por vez; lembra qual está aberto para reabrir depois do render
document.addEventListener("toggle", e => {
  const d = e.target;
  if (!d.matches?.("details.multi")) return;
  if (d.open) { S.multiAberto = d.dataset.multi; document.querySelectorAll("details.multi[open]").forEach(o => { if (o !== d) o.open = false; }); }
  else if (S.multiAberto === d.dataset.multi) S.multiAberto = null;
}, true);

document.addEventListener("input", e => {
  if (e.target.id === "col-q") { S.filtro = { ...S.filtro, q: e.target.value }; gravar("filtro", S.filtro); render(); }
  if (e.target.id === "mm-q") $("#mm-lista").innerHTML = listaEscolha(e.target.value);
  if (e.target.id === "am-q") { S.am = { ...S.am, q: e.target.value }; gravar("am", S.am); render(); }
  if (e.target.id?.startsWith("av-")) e.target.dataset.mexido = "eu";
  if (e.target.id === "mf-q") { S.mf = { ...S.mf, q: e.target.value }; S.mfLimite = 60; gravar("mf", S.mf); render(); }
});

document.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "formRegistro") { salvarRegistro(); return; }
  if (e.target.id === "formEditarReg") { salvarEdicaoRegistro(); return; }
  if (e.target.id === "formMercado") { salvarMercado(e.target); return; }
  if (e.target.id === "formAmostra") { salvarAmostra(e.target); return; }
  if (e.target.id !== "formAjustes") return;
  const a = { medicoes: ajustes().medicoes };   // o formulário não tem os campos das medições: preserva
  for (const k of Object.keys(AJUSTES_PADRAO)) {
    const el = $("#aj-" + k); if (!el) continue;
    const v = el.value.trim();
    a[k] = typeof AJUSTES_PADRAO[k] === "number" ? Number(v.replace(",", ".")) : v;
  }
  // aceita a linha inteira copiada do registro de execução ("Token: …", "URL do App da Web: …")
  a.token = (a.token || "").replace(/^\s*token\s*:\s*/i, "").replace(/\s+/g, "");
  const u = (a.backend || "").match(/https:\/\/script\.google(?:usercontent)?\.com\/\S+?\/exec/);
  if (u) a.backend = u[0];
  salvarAjustes(a);
  toast("Ajustes salvos."); render(); sincronizar({ silencioso: true }); atualizarClima();
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") fecharFolha();
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-ficha]:not(button)")) { e.preventDefault(); abrirFicha(e.target.dataset.ficha); }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("g.r-fr")) { e.preventDefault(); abrirFicha(e.target.dataset.fr); }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-merc]")) { e.preventDefault(); abrirMercado(e.target.dataset.merc); }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-amostra]")) { e.preventDefault(); abrirAmostra(e.target.dataset.amostra); }
});
window.addEventListener("online", () => sincronizar({ silencioso: true }));

// ───────────────────────── roda: prévia ao passar o dedo ou o mouse ─────────────────────────
const R = { ativo: null, ativoAntes: null, tipo: "mouse", esconder: null };
function previaRoda(g) {
  const box = $("#rodaPrev"), bloco = $("#rodaBloco");
  if (!box || !g) return;
  if (R.ativo === g) return;
  R.ativo?.classList.remove("ativo"); R.ativo = g; g.classList.add("ativo");
  $("#roda")?.classList.add("focando");
  const nome = g.dataset.fr, f = S.frascosAtivos.find(x => x.nome === nome) || S.frascosBia?.find(x => x.nome === nome), fi = S.fichas[nome];
  if (!f) return;
  const k = contagens(historico(), [...S.frascosAtivos, ...(S.frascosBia || [])], hojeISO(), { todos: true }).por.get(nome);
  const quando = k?.dias == null ? "sem registro" : k.dias === 0 ? "hoje" : k.dias === 1 ? "ontem" : `há ${k.dias} d`;
  box.innerHTML = `<button class="prev-in" data-ficha="${esc(nome)}">
    ${(() => { const ft = fotoMini(doMercado(f.casa, nome), "prev-foto");   // foto do perfume no lugar do ícone do arquétipo, se houver
      return `<span class="prev-ic${ft ? " com-foto" : ""}">${ft || arqIcone(f.arquetipo, 30)}</span>`; })()}
    <span class="prev-tx"><b>${esc(nome)}</b>${tierHTML(f.tier)}<span class="nota">${esc(f.casa)} · ${esc(f.arquetipo)}</span>
      <span class="prev-meta">${k?.n30 || 0} uso${k?.n30 === 1 ? "" : "s"} em 30 d · último ${quando} · ${f.brasil ? "camada Brasil (você escolhe: academia/praia; fora das sugestões)" : f.camada === "custo" ? "camada custo (academia/corrida)" : f.camada === "bia" ? "frasco da Bia" : f.decant ? "decant de 10 ml" : f.janelas == null ? "sem janelas ainda" : `${f.janelas} janelas`}</span>
      ${fi?.perfil ? `<span class="prev-perfil">${esc(fi.perfil)}</span>` : ""}</span>
    <span class="prev-abrir">Abrir ›</span></button>`;
  box.hidden = false;
  const rb = bloco.getBoundingClientRect(), gb = g.querySelector(".r-ponto").getBoundingClientRect();
  const largura = Math.min(300, rb.width - 16);
  let left = gb.left + gb.width / 2 - rb.left - largura / 2;
  left = Math.max(8, Math.min(left, rb.width - largura - 8));
  const acima = gb.top - rb.top > rb.height * 0.45;
  box.style.width = largura + "px"; box.style.left = left + "px";
  box.style.top = acima ? "" : (gb.bottom - rb.top + 10) + "px";
  box.style.bottom = acima ? (rb.bottom - gb.top + 10) + "px" : "";
}
function esconderPrevia() {
  R.ativo?.classList.remove("ativo"); R.ativo = null;
  $("#roda")?.classList.remove("focando");
  const box = $("#rodaPrev"); if (box) box.hidden = true;
}
document.addEventListener("pointerover", e => {
  if (e.pointerType !== "mouse") return;
  const g = e.target.closest?.("#roda .r-fr");
  if (g) { clearTimeout(R.esconder); previaRoda(g); }
  else if (e.target.closest?.("#rodaPrev")) clearTimeout(R.esconder);
  else if (R.ativo) { clearTimeout(R.esconder); R.esconder = setTimeout(esconderPrevia, 350); }
});
document.addEventListener("pointerdown", e => {
  R.tipo = e.pointerType;
  const g = e.target.closest?.("#roda .r-fr");
  R.ativoAntes = g && R.ativo === g ? g : null;
  if (e.pointerType !== "mouse" && e.target.closest?.("#roda")) { R.arrastando = true; if (g) previaRoda(g); }
  else if (!e.target.closest?.("#rodaPrev, #roda")) esconderPrevia();
});
document.addEventListener("pointermove", e => {
  if (!R.arrastando || e.pointerType === "mouse") return;
  const g = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("#roda .r-fr");
  if (g) previaRoda(g);
});
document.addEventListener("pointerup", () => { R.arrastando = false; });
document.addEventListener("pointercancel", () => { R.arrastando = false; });
document.addEventListener("click", e => {
  const g = e.target.closest?.("#roda .r-fr");
  if (!g) return;
  // mouse: clique abre a ficha; toque: o 1º toque mostra a prévia, o 2º na mesma bola abre
  if (R.tipo === "mouse" || R.ativoAntes === g) { esconderPrevia(); abrirFicha(g.dataset.fr); }
});

// ───────────────────────── ordenação em 3 níveis ─────────────────────────
function mudarOrdem(tabela, n, mud) {
  if (tabela === "col") { S.filtro = { ...S.filtro, ords: mudarOrds(ordsDe(S.filtro, "tier"), n, mud) }; gravar("filtro", S.filtro); }
  else if (tabela === "am") { S.am = { ...S.am, ords: mudarOrds(ordsDe(S.am, "status"), n, mud) }; gravar("am", S.am); }
  else { S.mf = { ...S.mf, ords: mudarOrds(ordsDe(S.mf, "tier"), n, mud) }; gravar("mf", S.mf); }
  render();
  document.querySelector("details.ordenar")?.setAttribute("open", "");
}

// ───────────────────────── tema ─────────────────────────
function aplicarTema() {
  const t = ler("tema", "claro");
  if (t === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t === "claro" ? "light" : "dark";
  const escuro = t === "escuro" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", escuro ? "#0f2f7a" : "#1747b8"));
}
aplicarTema();

// ───────────────────────── início ─────────────────────────
if ("serviceWorker" in navigator) {
  const jaControlado = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register("sw.js").catch(() => { /* sem service worker: app funciona online */ });
  // quando um service worker novo assume, recarrega uma vez para rodar o código novo
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (jaControlado && !sessionStorage.getItem("pd.recarregou")) { sessionStorage.setItem("pd.recarregou", "1"); location.reload(); } });
}
(async () => {
  try { await carregarDados(); }
  catch (e) { $("#tela").innerHTML = `<p class="erro-txt">Não consegui carregar os dados da coleção (${esc(e.message)}).</p>`; return; }
  render();
  iniciarFotos();
  await Promise.all([atualizarClima(), sincronizar({ silencioso: true })]);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (estadoDia().data !== S.dataClima) atualizarClima();
    sincronizar({ silencioso: true });
  });
})();
