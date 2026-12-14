// telas.js — Coleção, Playbook, Histórico e Análises. Recebem o contexto pronto do main.js e devolvem HTML.
import { FAIXAS, faixaIdx } from "../engine/index.js";
import { nomeDoDia } from "./diversao.js";
import { esc, ROT_OC, OCAS_TODAS, pinta, faixaHTML, nf, tierHTML, slotNome, slotIcone, md, ordsDe, compararMulti, cmpValor, cabOrd, painelOrd, OPC_AMOSTRA, passaAmostra, temFiltro, listaFiltro, multiSel } from "./util.js";
import { chave } from "./mercado.js";
import { contagens, agrupar, rankingSemUso, rankingFaixaPeriodo, PERIODOS_FAIXA, usoPorFaixa, BANDAS_USO, daGrade, calibracao, deAnalise, ehUso, notaPorFrascoFaixa, aderenciaPlaybook, concentracao, usoPorTier, porDiaSemana, constancia, sobrevivencia } from "./estatisticas.js";
import { arqIcone, corArq, ARQ_PATHS } from "./icones.js";
import { dadosMandala, blocoMandala, ocasioesMandala, dadosTermometro, blocoTermometro, dadosRio, blocoRio, dadosDiaNoite, blocoDiaNoite } from "./graficos.js";

const TIERS = ["S", "A", "B", "C"];
export const FILTROS_COL = ["q", "tier", "eixo", "arq", "faixa", "oc", "casa", "am", "camada"];
// camada do frasco: grade (playbook), custo (só academia/corrida), fora da grade (tier D) ou Bia (frasco dela: só Coleção, roda e mapa)
export const camadaDe = f => (f.camada === "bia" ? "bia" : f.brasil ? "brasil" : f.camada === "custo" ? "custo" : f.tier === "D" ? "fora" : "grade");
const CAMADAS = [["grade", "Grade"], ["custo", "Custo"], ["brasil", "Brasil"], ["fora", "Fora da grade (D)"], ["bia", "Bia"]];
const TIERS_ORD = ["S", "A", "B", "C", "D"];
const EIXOS = { P: "P · seco-mineral", S: "S · ambarado-doce", F: "F · fora do eixo" };
const opt = (v, rot, atual) => `<option value="${esc(v)}" ${String(atual) === String(v) ? "selected" : ""}>${esc(rot)}</option>`;
const quando = d => (d === null ? "sem registro" : d === 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} d`);

// ───────────────────────── Coleção (tabela) ─────────────────────────
const COLS_COL = [["nome", "Perfume"], ["casa", "Casa"], ["tier", "Tier"], ["arquetipo", "Arquétipo"], ["eixo", "Eixo"], ["td", "Td"],
  ["peso", "Peso"], ["doc", "Doçura"], ["janelas", "Janelas"], ["usos", "Usos"], ["elo", "Elo"], ["ultimo", "Último uso"]];
const TD_ROT = { C: "C · carregado", S: "S · seco", N: "N · indiferente" };

const eloDe = x => (x.e && x.e.n >= 5 ? x.e.rating : "");   // Elo só conta com 5+ duelos
function ordenarColecao(linhas, ords) {
  const v = (k, x) => ({ tier: TIERS_ORD.indexOf(x.f.tier), nome: x.f.nome, casa: x.f.casa, arquetipo: x.f.arquetipo, eixo: x.f.eixo, td: x.f.td,
    peso: x.f.peso, doc: x.f.doc, janelas: x.f.janelas ?? "", usos: x.k.n, elo: eloDe(x), ultimo: x.k.ultimo || "" }[k]);
  const padrao = (a, b) => TIERS_ORD.indexOf(a.f.tier) - TIERS_ORD.indexOf(b.f.tier) || a.f.nome.localeCompare(b.f.nome, "pt");
  return [...linhas].sort(compararMulti(ords, (k, a, b) => cmpValor(v(k, a), v(k, b)), padrao));
}

export function telaColecao({ frascos, hist, hoje, janelas, filtro, fichas, arqTag, amostras = null, elo = null, multiAberto = null }) {
  const c = contagens(hist, frascos, hoje, { todos: true });
  const nCam = k => frascos.filter(f => camadaDe(f) === k).length;
  const arqs = [...new Set(frascos.map(f => f.arquetipo))].sort((a, b) => a.localeCompare(b));
  const q = (filtro.q || "").toLowerCase();
  // filtros de múltipla escolha: dentro de um campo vale qualquer opção marcada (ou); entre campos, todos (e)
  const sel = Object.fromEntries(["camada", "tier", "eixo", "arq", "casa", "faixa", "oc"].map(k => [k, listaFiltro(filtro[k])]));
  const passa = (k, v) => !sel[k].length || sel[k].includes(String(v));
  const recorte = sel.faixa.length > 0 || sel.oc.length > 0;
  const filtrados = frascos.filter(f => {
    if (!passa("camada", camadaDe(f)) || !passa("tier", f.tier) || !passa("eixo", f.eixo) || !passa("arq", f.arquetipo) || !passa("casa", f.casa)) return false;
    if (filtro.am && !passaAmostra(filtro.am, amostras?.get(chave(f.casa, f.nome)))) return false;
    if (recorte && !(janelas.get(f.nome) || []).some(j => passa("faixa", j.faixaIdx) && passa("oc", j.ocasiao))) return false;
    if (q && !`${f.nome} ${f.casa} ${f.arquetipo}`.toLowerCase().includes(q)) return false;
    return true;
  }).map(f => ({ f, k: c.por.get(f.nome), e: elo?.get(f.nome) }));
  const ords = ordsDe(filtro, "tier");
  const linhas = ordenarColecao(filtrados, ords);
  const th = ([k, r]) => `<th class="cc-${k}" scope="col">${cabOrd(k, r, ords, "col-ord")}</th>`;
  const ms = (k, rot, ops, todos = "Todos") => multiSel("col", k, rot, ops, filtro[k], { todos, aberto: multiAberto });
  return `<div class="bloco">
    <input type="search" id="col-q" placeholder="Buscar frasco, casa ou arquétipo" value="${esc(filtro.q || "")}" aria-label="Buscar">
    <div class="campos">
      ${ms("camada", "Camada", CAMADAS.filter(([k]) => nCam(k)), "Todas")}
      ${ms("casa", "Casa", [...new Set(frascos.map(f => f.casa))].sort((a, b) => a.localeCompare(b, "pt")).map(c => [c, c]), "Todas")}
      ${ms("tier", "Tier", TIERS_ORD.map(t => [t, `Tier ${t}`]))}
      ${ms("eixo", "Eixo", Object.entries(EIXOS))}
      ${ms("arq", "Arquétipo", arqs.map(a => [a, a]))}
      ${ms("faixa", "Faixa", FAIXAS.map((x, i) => [String(i), x]), "Todas")}
      ${ms("oc", "Ocasião", OCAS_TODAS.map(o => [o, ROT_OC[o]]), "Todas")}
      ${amostras ? `<label>Amostra<select id="col-am">${OPC_AMOSTRA.map(([v, r]) => opt(v, r, filtro.am)).join("")}</select></label>` : ""}
    </div>
    <p class="nota">${linhas.length} de ${frascos.length} frascos (grade ${nCam("grade")} · custo ${nCam("custo")}${nCam("brasil") ? ` · Brasil ${nCam("brasil")}` : ""} · fora da grade ${nCam("fora")}${nCam("bia") ? ` · Bia ${nCam("bia")}` : ""})${recorte ? " com janela no playbook nesse recorte" : ""} · ${TIERS_ORD.map(t => `${t} ${frascos.filter(f => f.tier === t).length}`).join(" · ")}.${temFiltro(filtro, FILTROS_COL) ? ` <button class="btn sec peq" data-acao="col-limpar">Limpar filtros</button>` : ""}</p>
  </div>
  ${linhas.length ? `${painelOrd(ords, COLS_COL, "col")}<div class="tabelao" role="region" aria-label="Tabela da coleção" tabindex="0"><table class="t-colecao">
    <thead><tr><th class="c-n" scope="col">#</th>${COLS_COL.map(th).join("")}</tr></thead>
    <tbody>${linhas.map(({ f, k, e }, i) => `<tr data-ficha="${esc(f.nome)}" tabindex="0">
      <td class="c-n">${i + 1}</td>
      <td class="c-nome">${esc(f.nome)}${camadaDe(f) === "fora" ? ` <span class="selo aviso" title="Fora da grade">fora</span>` : ""}${camadaDe(f) === "bia" ? ` <span class="selo" title="Frasco da Bia: fica fora do playbook, duelo e ranking">Bia</span>` : ""}${f.brasil ? ` <span class="selo" title="Camada Brasil: como a camada custo — fora do playbook e do Dia/Noite">Brasil</span>` : ""}${f.decant ? ` <span class="selo" title="Decant de 10 ml: conta como coleção enquanto estiver na aba Amostras">decant</span>` : ""}</td>
      <td class="cc-casa">${esc(f.casa)}</td>
      <td class="c-tier">${tierHTML(f.tier)}</td>
      <td class="cc-arquetipo">${arqTag(f.arquetipo)}</td>
      <td class="cc-eixo">${esc(f.eixo)}</td>
      <td class="cc-td">${esc(TD_ROT[f.td] || f.td)}</td>
      <td class="cc-num">${f.peso}</td><td class="cc-num">${f.doc}</td>
      <td class="cc-num">${f.janelas ?? "—"}</td>
      <td class="cc-num">${k.n}${k.n ? ` <span class="nota">☀︎${k.M} ☾${k.N}</span>` : ""}</td>
      <td class="cc-num">${e && e.n >= 5 ? Math.round(e.rating) : "—"}</td>
      <td class="cc-ult">${quando(k.dias)}</td>
    </tr>`).join("")}</tbody></table></div>
  <p class="nota">Toque no cabeçalho para ordenar (vira o 1º critério; os anteriores viram 2º e 3º) e na linha para abrir a ficha. Peso 1–5 · Doçura 0–3 · Td = como reage à umidade · Elo = gosto nos duelos “Qual dos dois?” (— com menos de 5).</p>`
    : `<div class="bloco"><p class="vazio">Nenhum frasco nesse recorte.</p></div>`}`;
}

// ───────────────────────── Playbook ─────────────────────────
export function telaPlaybook({ playbook, faixaSel, ajSpray, arqDe, arqIcone, iconeNome = null, fonte = "" }) {
  if (!playbook) return `<h2>Playbook</h2><p class="nota">Carregando…</p>`;
  const fi = Number(faixaSel ?? 2), faixa = playbook.faixas[fi], g = playbook.grade[faixa];
  const nomeBtn = n => `<button class="nome-inline" data-ficha="${esc(n)}">${iconeNome ? iconeNome(n, 16) : arqIcone(arqDe.get(n), 14)}${esc(n)}</button>`;
  return `<h2>Playbook</h2>
  ${fonte}
  <p class="nota">${esc(playbook.fonte)} · ${playbook.total_alocacoes} alocações · ${playbook.celulas} células (Cozy só de Ameno para baixo). Sprays da célula são os do playbook.</p>
  <div class="chips rolagem" role="tablist">${playbook.faixas.map((x, i) => `<button class="chip" data-pbfaixa="${i}" aria-pressed="${i === fi}">${pinta(i)} ${esc(x)}</button>`).join("")}</div>
  <div class="bloco"><h3>${faixaHTML(fi)}</h3>${g.nota ? `<p class="nota">${esc(g.nota)}</p>` : ""}</div>
  ${OCAS_TODAS.map(oc => {
    const c = g.celulas[oc];
    if (!c) return `<div class="bloco celula vazia"><h3>${ROT_OC[oc]}</h3><p class="nota">Sem célula nesta faixa.</p></div>`;
    return `<div class="bloco celula"><h3>${ROT_OC[oc]}</h3>
      ${c.seguro ? `<p><span class="papel">Seguro</span> ${nomeBtn(c.seguro)} ${tierHTML(c.seguro_tier)} · <b>${esc(c.sprays)}</b> spray${c.sprays === "1" ? "" : "s"}<br><span class="nota">${esc(c.seguro_perfil)}</span></p>` : ""}
      ${c.jogada ? `<p><span class="papel">Jogada</span> ${nomeBtn(c.jogada)} ${tierHTML(c.jogada_tier)}<br><span class="nota">${esc(c.jogada_txt)}</span></p>` : ""}
      ${c.tambem.length ? `<p class="nota"><span class="papel">Também</span> ${c.tambem.map(nomeBtn).join(", ")}</p>` : ""}
    </div>`;
  }).join("")}
  <details class="bloco"><summary>Custo por uso com dois slots</summary><div class="md">${md(playbook.secoes["Custo por uso com dois slots"])}</div></details>
  <details class="bloco"><summary>Notas de uso</summary><div class="md">${md(playbook.secoes["Notas de uso"])}</div></details>`;
}

// ───────────────────────── Histórico ─────────────────────────
// períodos do Histórico: atalhos e intervalo livre
export function periodo(preset, hoje, de, ate) {
  const d = new Date(hoje + "T12:00:00");
  const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const menos = n => { const x = new Date(d); x.setDate(x.getDate() - n + 1); return iso(x); };
  if (preset === "7") return { de: menos(7), ate: hoje };
  if (preset === "30") return { de: menos(30), ate: hoje };
  if (preset === "90") return { de: menos(90), ate: hoje };
  if (preset === "mes") return { de: hoje.slice(0, 8) + "01", ate: hoje };
  if (preset === "mesant") { const a = new Date(d.getFullYear(), d.getMonth() - 1, 1), b = new Date(d.getFullYear(), d.getMonth(), 0); return { de: iso(a), ate: iso(b) }; }
  if (preset === "livre") return { de: de || null, ate: ate || hoje };
  return { de: null, ate: hoje };
}
const PRESETS = [["tudo", "Tudo"], ["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"], ["mes", "Este mês"], ["mesant", "Mês passado"], ["livre", "Escolher datas"]];
const dataBR = iso => (iso ? iso.split("-").reverse().join("/") : "—");

/** Identifica um item do histórico unificado para os botões (data|slot|perfume|linha|id). */
export const idRegistro = r => [r.data, r.slot, r.perfume, r.linha || "", r.id || ""].join("|");

/** Registros dos últimos dias (a partir de `limite`), mais recentes primeiro, com botão Editar. */
export function registrosRecentes(hist, limite) {
  const rec = hist.filter(r => r.data >= limite).reverse();
  const item = r => `<article class="card compacto"><span class="pos" title="${esc(slotNome(r.slot))}">${slotIcone(r.slot)}</span>
    <div style="min-width:0"><b>${esc(r.perfume)}</b><div class="casa">${dataBR(r.data)}${r.slot !== "M" && r.slot !== "N" ? ` · ${esc(slotNome(r.slot))}` : ""}${r.ocasiao ? ` · ${esc(ROT_OC[r.ocasiao] || r.ocasiao)}` : ""}${r.sprays ? ` · ${esc(r.sprays)} spray${r.sprays === "1" ? "" : "s"}` : ""}${r.notaDia ? ` · nota ${esc(r.notaDia)}` : ""}${r.pendente ? " · na fila" : ""}</div></div>
    <button class="btn sec peq" data-editar-reg="${esc(idRegistro(r))}">Editar</button></article>`;
  return `<div class="bloco"><h3>Registros recentes · desde ${dataBR(limite)}</h3>
    ${rec.length ? `<div class="lista">${rec.slice(0, 10).map(item).join("")}</div>${rec.length > 10 ? `<details><summary>Ver os outros ${rec.length - 10}</summary><div class="lista" style="margin-top:8px">${rec.slice(10).map(item).join("")}</div></details>` : ""}`
      : `<p class="vazio">Nenhum registro nos últimos dias.</p>`}
    <p class="nota">Editar ou apagar vale só para os últimos 30 dias. O que já está na planilha muda também na aba Diário.</p></div>`;
}

/** Períodos do "Exportar" do Histórico (mesmos atalhos de periodo()). */
export const PRESETS_EXPORTAR = [["tudo", "Tudo"], ["90", "90 dias"], ["30", "30 dias"], ["mes", "Este mês"]];

/** Bloco "Exportar": copia o diário em texto fixo para colar no projeto do Claude. O texto é montado no clique. */
export function blocoExportar(preset = "tudo") {
  return `<div class="bloco" id="exportar"><h3>Exportar</h3>
    <p class="nota">Copia o diário (planilha + fila do aparelho) em texto fixo, uma linha por registro, para colar no projeto do Claude.</p>
    <div class="chips rolagem">${PRESETS_EXPORTAR.map(([v, r]) => `<button class="chip" data-exp="${v}" aria-pressed="${preset === v}">${r}</button>`).join("")}</div>
    <div class="linha-flex"><button class="btn peq" data-acao="copiar-diario">Copiar diário</button></div>
    <div id="expSaida"></div></div>`;
}

/** Seletor de período (chips + intervalo livre), comum a Histórico e Análises. */
function seletorPeriodo(hr, hoje, de, ate, n) {
  const preset = hr.preset || "tudo";
  return `<div class="bloco periodo">
    <div class="chips rolagem">${PRESETS.map(([v, r]) => `<button class="chip" data-hr="${v}" aria-pressed="${preset === v}">${r}</button>`).join("")}</div>
    ${preset === "livre" ? `<div class="campos"><label>De<input type="date" id="hr-de" value="${esc(hr.de || "")}" max="${hoje}"></label><label>Até<input type="date" id="hr-ate" value="${esc(hr.ate || hoje)}" max="${hoje}"></label></div>` : ""}
    <p class="nota">${de ? `${dataBR(de)} a ${dataBR(ate)}` : `Todo o diário até ${dataBR(ate)}`} · ${n} registro${n === 1 ? "" : "s"} de Dia/Noite</p>
  </div>`;
}
const barras = (pares, max) => `<div class="barras">${pares.map(([k, v]) => `<div class="barra"><span class="t">${k}</span><span class="trilho"><span style="width:${max ? (v / max) * 100 : 0}%"></span></span><span class="n">${v}</span></div>`).join("")}</div>`;

/** Mais › Histórico: o diário em si — período, registros recentes (editar), Wrapped, calendário, registros e exportar.
 *  As contas foram para Mais › Análises. */
export function telaHistorico({ frascos, hist: histTodo, hoje, hr = {}, limiteEdicao = "", exp = "tudo", wrapped = "" }) {
  const { de, ate } = periodo(hr.preset || "tudo", hoje, hr.de, hr.ate);
  const dentro = r => (!de || r.data >= de) && r.data <= ate;
  const hist = histTodo.filter(dentro).filter(ehUso);   // inclui a 2ª aplicação (M2/N2)
  const seletor = seletorPeriodo(hr, hoje, de, ate, hist.length);
  const recentes = limiteEdicao ? registrosRecentes(histTodo, limiteEdicao) : "";
  if (!hist.length) return `<h2>Histórico</h2>${seletor}${histTodo.length ? recentes : ""}<div class="bloco"><p class="vazio">${histTodo.length ? "Nenhum registro nesse período." : "Sem registros ainda. Conecte a planilha em Ajustes ou registre um uso."}</p></div>${histTodo.length ? blocoExportar(exp) : ""}`;
  const doPeriodo = (hr.preset || "tudo") !== "tudo";
  return `<h2>Histórico</h2>
  ${seletor}
  ${recentes}
  ${wrapped}
  ${calendario(histTodo.filter(deAnalise), frascos, ate, de)}
  <div class="bloco"><h3>${doPeriodo ? "Registros do período" : "Últimos 30 registros"} · Dia e Noite</h3><div class="lista">${hist.slice(-30).reverse().map(r => `<article class="card compacto"><span class="pos">${slotIcone(r.slot)}</span><div style="min-width:0"><b>${esc(r.perfume)}</b><div class="casa">${esc(r.data)} · ${slotNome(r.slot)}${r.sprays ? ` · ${esc(r.sprays)} sprays` : ""}${r.pendente ? " · na fila" : ""}</div></div><span></span></article>`).join("")}</div></div>
  <p class="nota">Contas do período (mais usados, NotaDia, sprays, duelos…) estão em <button class="nome-inline" data-ir="analises">Análises</button>.</p>
  ${blocoExportar(exp)}`;
}

const DIAS_CURTOS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const FX_CURTA = ["MQ", "Q", "A", "F", "Fr", "MF"];
const OC_CURTA = { Lazer: "Lz", "T.Inf": "TI", "T.For": "TF", "N.Inf": "NI", "N.For": "NF", "Cozy D": "CD", "Cozy N": "CN" };
const pct = x => `${Math.round(x * 100)}%`;

/** Mais › Análises: as contas do período (mesmo seletor do Histórico) + análises novas. */
const USO_VER = [["tudo", "Tudo"], ["M", "☀︎ Dia"], ["N", "☾ Noite"], ["E", "🏃 Esporte"]];
const iniciais = n => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();

/** Uso × temperatura: X = faixas de temperatura (do MF ao MQ, frio → quente), Y = faixas de quantidade de uso (13+ em cima)
 *  com a linha “0 · sem uso” colada ao eixo X. Uma esfera por perfume e faixa em que foi usado; foto do perfume ou ícone do
 *  arquétipo; toque abre a ficha. Sem uso: frascos da grade (Esporte: da camada custo) sem nenhum uso no período e no recorte. */
function graficoUso({ hist, frascos, ver = "tudo", nomes = false, iconeNome = null }) {
  if (!USO_VER.some(([v]) => v === ver)) ver = "tudo";
  const uf = usoPorFaixa(hist, ver), porNome = new Map(frascos.map(f => [f.nome, f]));
  const base = ver === "E" ? frascos.filter(f => f.camada === "custo") : frascos.filter(daGrade);
  const sem = base.filter(f => !uf.usados.has(f.nome))
    .sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.nome.localeCompare(b.nome, "pt"));
  const bola = nome => {
    const ic = iconeNome ? iconeNome(nome, 22) : "", f = porNome.get(nome);
    if (/^<img/.test(ic)) return ic;
    return `<span class="uso-bola" style="--c:${corArq(f?.arquetipo)}">${ic || `<span class="uso-ini">${esc(iniciais(nome))}</span>`}</span>`;
  };
  const esf = (nome, titulo, cls = "") => `<button class="uso-esf${cls}" data-ficha="${esc(nome)}" title="${esc(titulo)}" aria-label="${esc(titulo)}">${bola(nome)}<span class="uso-nome">${esc(nome)}</span></button>`;
  const nB = BANDAS_USO.length, col = fi => FX_CURTA.length - fi + 1, lin = bi => nB - bi;   // MF na coluna 2, 13+ na linha 1
  const celulas = BANDAS_USO.map((b, bi) => `<div class="uso-y" style="grid-row:${lin(bi)}">${b[2]}</div>` + FX_CURTA.map((fx, fi) =>
    `<div class="uso-cel" style="grid-row:${lin(bi)};grid-column:${col(fi)}">${uf.esferas.filter(e => e.fi === fi && e.banda === bi)
      .map(e => esf(e.nome, `${e.nome} · ${e.n} uso${e.n === 1 ? "" : "s"} no ${FAIXAS[fi]}`)).join("")}</div>`).join("")).join("");
  const eixoX = FX_CURTA.map((fx, fi) => `<div class="uso-x" style="grid-row:${nB + 2};grid-column:${col(fi)}">${pinta(fi)}${fx}</div>`).join("");
  const nUsados = new Set(uf.esferas.map(e => e.nome)).size;
  // largura de cada coluna pela pior célula dela (raiz da contagem): coluna lotada ganha espaço e o gráfico fica mais baixo
  const lot = FX_CURTA.map((x, fi) => Math.max(0, ...BANDAS_USO.map((b, bi) => uf.esferas.filter(e => e.fi === fi && e.banda === bi).length)));
  const colunas = `30px ${[...lot].reverse().map(n => `minmax(30px, ${Math.max(1, Math.sqrt(n)).toFixed(2)}fr)`).join(" ")}`;
  return `<div class="bloco"><h3>Uso × temperatura</h3>
    <div class="linha-flex uso-ctl"><div class="segmentos" role="tablist" aria-label="Período do uso">${USO_VER.map(([v, r]) =>
      `<button role="tab" data-uso-ver="${v}" aria-selected="${ver === v}">${r}</button>`).join("")}</div>
      <button class="btn sec peq" data-uso-nomes="${nomes ? "0" : "1"}" aria-pressed="${nomes}">Nomes</button></div>
    <div class="uso-rolar"><div class="uso-graf${nomes ? " com-nomes" : ""}" style="grid-template-columns:${colunas}">${celulas}
      <div class="uso-y" style="grid-row:${nB + 1}">0</div>
      <div class="uso-sem" style="grid-row:${nB + 1};grid-column:2 / ${FX_CURTA.length + 2}">${sem.map(f => esf(f.nome, `${f.nome} · sem uso`, " sem")).join("") || `<span class="nota">—</span>`}</div>
      ${eixoX}</div></div>
    <p class="uso-eixo">frio ← faixa de temperatura → quente</p>
    <p class="nota">Cada esfera é um perfume numa faixa de temperatura (pela Temp do registro), na altura de quantas vezes foi usado nela: o mesmo perfume aparece em cada faixa em que foi usado. ${nUsados} perfume${nUsados === 1 ? "" : "s"} com uso; <b>${sem.length}</b> ${ver === "E" ? "da camada custo" : "da grade"} sem uso (linha 0, em cinza).${uf.semTemp ? ` ${uf.semTemp} uso${uf.semTemp === 1 ? "" : "s"} sem temperatura não aparece${uf.semTemp === 1 ? "" : "m"} no gráfico.` : ""} Toque numa esfera para abrir a ficha.</p>
  </div>`;
}

export function telaAnalises({ mdPer = "tudo", mdOc = "", arquetipos = [], frascos, hist: histTodo, hoje, fila: filaToda, ajSpray, janelas, limiteEsq = 45, hr = {}, arqTag, duelos = "", iconeNome = null, usoVer = "tudo", usoNomes = false, suArq = [], multiAberto = null }) {
  const preset = hr.preset || "tudo";
  const { de, ate } = periodo(preset, hoje, hr.de, hr.ate);
  const dentro = r => (!de || r.data >= de) && r.data <= ate;
  const hist = histTodo.filter(dentro).filter(ehUso), fila = filaToda.filter(dentro);   // uso: Dia e Noite, inclusive 2ª aplicação
  const seletor = seletorPeriodo(hr, hoje, de, ate, hist.length);
  if (!hist.length) return `<h2>Análises</h2>${seletor}<div class="bloco"><p class="vazio">${histTodo.length ? "Nenhum registro nesse período." : "Sem registros ainda."}</p></div>${duelos}`;
  const c = contagens(hist, frascos, ate);
  const ultimoUso = contagens(histTodo, frascos, hoje).por;   // “há N d” sempre pelo diário inteiro, não pelo recorte do período
  const doPeriodo = preset !== "tudo";
  const usados = [...c.por.values()].filter(x => x.n).sort((a, b) => b.n - a.n || (a.ultimo < b.ultimo ? 1 : -1));
  const porArq = agrupar(c.por, f => f.arquetipo).filter(([, v]) => v);
  const slots = [["☀︎ Dia", hist.filter(r => r.slot[0] === "M").length], ["☾ Noite", hist.filter(r => r.slot[0] === "N").length]];
  const rkFx = rankingFaixaPeriodo(histTodo.filter(dentro));   // Dia, Noite e Esporte (este fica fora de `hist`)
  const maxFx = Math.max(1, ...[...rkFx.celulas.values()].map(l => l.reduce((t, x) => t + x.n, 0)));
  const cal = calibracao([...histTodo.filter(dentro), ...fila]);
  const notas = [...notaPorFrascoFaixa(hist, frascos).values()].filter(x => x.n >= 2)
    .sort((a, b) => a.media - b.media || b.n - a.n || a.f.nome.localeCompare(b.f.nome, "pt"));
  const diasPeriodo = de ? Math.round((new Date(ate) - new Date(de)) / 864e5) + 1 : c.cobertura;
  // novas
  const cons = constancia(hist.filter(deAnalise), de, ate);
  const conc = concentracao(c.por);
  const tiers = usoPorTier(c.por);
  const sem = porDiaSemana(hist), maxSem = Math.max(1, ...sem.map(d => d.M + d.N));
  const ader = aderenciaPlaybook(hist, frascos, janelas);
  const maxCel = Math.max(1, ...ader.mapa.values());
  const sv = [...sobrevivencia(histTodo.filter(dentro), frascos.filter(f => f.camada === "grade"))].filter(([, x]) => x.n >= 2).sort((a, b) => (b[1].vivo / b[1].n) - (a[1].vivo / a[1].n) || b[1].n - a[1].n);
  const nomeBtn = n => `<button class="nome-inline" data-ficha="${esc(n)}">${esc(n)}</button>`;
  return `<h2>Análises</h2>
  ${seletor}
  <div class="kpis">
    <div class="kpi"><span class="v">${c.total}</span><span class="l">usos de frascos da grade</span></div>
    <div class="kpi"><span class="v">${diasPeriodo}</span><span class="l">${de ? "dias no período" : `dias desde o 1º registro (${dataBR(c.primeiro)})`}</span></div>
    <div class="kpi"><span class="v">${usados.length}/${c.por.size}</span><span class="l">frascos usados ao menos 1×</span></div>
  </div>
  ${!doPeriodo && c.cobertura < 90 ? `<p class="nota">Diário com menos de 90 dias: não serve ainda para conclusões de desbaste sobre os B.</p>` : ""}

  ${(() => { const g = frascos.filter(f => f.camada === "grade" && f.tier !== "D");
    const ocs = ocasioesMandala(hist, g, mdPer), oc = ocs.some(([o]) => o === mdOc) ? mdOc : "";   // ocasião que não existe no recorte volta para todas
    return (arquetipos.length ? blocoMandala(dadosMandala(arquetipos, g, c.por, mdPer, { oc, hist }), mdPer, { oc, ocs }) : "") + blocoTermometro(dadosTermometro(hist, g))
      + blocoDiaNoite(dadosDiaNoite(hist, g)) + (arquetipos.length ? blocoRio(dadosRio(hist, g), arquetipos) : ""); })()}

  ${cons ? `<div class="bloco"><h3>Constância do diário</h3>
    <div class="kpis kpis-peq">
      <div class="kpi"><span class="v">${pct(cons.comRegistro / cons.total)}</span><span class="l">dos dias com registro (${cons.comRegistro}/${cons.total})</span></div>
      <div class="kpi"><span class="v">${cons.ambos}</span><span class="l">dias com Dia e Noite</span></div>
      <div class="kpi"><span class="v">${cons.atual}</span><span class="l">dias seguidos agora · recorde ${cons.maior}</span></div>
    </div></div>` : ""}

  ${graficoUso({ hist: histTodo.filter(dentro), frascos, ver: usoVer, nomes: usoNomes, iconeNome })}

  ${conc ? `<div class="bloco"><h3>Concentração do uso</h3>
    <p>Os 5 mais usados somam <b>${pct(conc.top5)}</b> dos usos. <b>${conc.metade}</b> frasco${conc.metade === 1 ? "" : "s"} fazem metade do uso e <b>${conc.oitenta}</b>, 80 %.
      Na prática, é como se você usasse <b>${nf(conc.efetivo)}</b> frascos por igual (de ${conc.usados} usados no período).</p>
    <p class="nota">Quanto maior o “número efetivo”, mais espalhado o uso; perto de 1, um frasco domina.</p></div>` : ""}

  <div class="duas">
    <div class="bloco"><h3>Por slot</h3>${barras(slots, Math.max(...slots.map(s => s[1])))}</div>
    <div class="bloco"><h3>Uso por tier</h3>
      <div class="tabela"><table><thead><tr><th>Tier</th><th>Frascos</th><th>Usos</th><th>Por frasco</th><th>Parados</th></tr></thead>
      <tbody>${tiers.map(t => `<tr><td>${tierHTML(t.tier)}</td><td>${t.frascos}</td><td>${t.usos}</td><td><b>${nf(t.porFrasco)}</b></td><td>${t.parados}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">“Por frasco” compara tiers de tamanhos diferentes: B usado como A, ou A parado, é sinal para revisar o tier.</p></div>
  </div>

  <div class="bloco"><h3>Dia da semana</h3>
    <div class="semana">${sem.map(d => `<div class="sem-col"><span class="sem-barra" title="${DIAS_CURTOS[d.dia]}: ${d.M} Dia · ${d.N} Noite"><span class="n" style="height:${(d.N / maxSem) * 100}%"></span><span class="m" style="height:${(d.M / maxSem) * 100}%"></span></span><span class="sem-n">${d.M + d.N}</span><span class="sem-d">${DIAS_CURTOS[d.dia]}</span></div>`).join("")}</div>
    <p class="nota">Barra clara = Dia, escura = Noite. Mostra em que dias o diário fica vazio.</p></div>

  <div class="bloco"><h3>Por arquétipo</h3>${porArq.length ? barras(porArq.map(([k, v]) => [arqTag(k), v]), porArq[0][1]) : `<p class="nota">Nenhum.</p>`}</div>

  <div class="bloco"><h3>Onde você usa × onde o playbook manda</h3>
    ${ader.n ? `<p><b>${pct(ader.dentro / ader.n)}</b> dos usos (${ader.dentro} de ${ader.n} com temperatura e ocasião) caíram numa janela do próprio frasco no playbook.</p>
    <div class="tabela"><table class="mapa-uso"><thead><tr><th></th>${OCAS_TODAS.map(o => `<th title="${esc(ROT_OC[o])}">${OC_CURTA[o]}</th>`).join("")}</tr></thead>
      <tbody>${FX_CURTA.map((fx, i) => `<tr><th>${pinta(i)}${fx}</th>${OCAS_TODAS.map(o => { const v = ader.mapa.get(`${i}|${o}`) || 0;
        return `<td style="--a:${(v / maxCel).toFixed(2)}" class="${v ? "com" : ""}">${v || ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="nota">Células = faixa da temperatura do registro × ocasião (Lz Lazer · TI/TF Trabalho informal/formal · NI/NF Noite informal/formal · CD/CN Cozy Dia/Noite); mais escuro = mais usos.</p>
    ${ader.fora.length ? `<details><summary>Fora da janela do frasco (${ader.fora.length})</summary><ul class="elo-lista">${ader.fora.slice(-12).reverse().map(x => `<li>${dataBR(x.data)} · ${nomeBtn(x.nome)} · ${FAIXAS[x.faixaIdx]} × ${esc(ROT_OC[x.oc])}</li>`).join("")}</ul>
      <p class="nota">Uso fora da janela não é erro: com NotaDia 4–5 repetida, é candidato a janela nova; com 1–2, confirma o playbook.</p></details>` : ""}`
    : `<p class="nota">Registre a ocasião e a temperatura no uso para ver este mapa.</p>`}</div>

  ${(() => { const todos = rankingSemUso(ultimoUso), arqSel = listaFiltro(suArq);
    const rk = arqSel.length ? todos.filter(x => arqSel.includes(x.f.arquetipo)) : todos, maxD = Math.max(1, ...rk.map(x => x.dias ?? 0));
    const nArq = new Map(); for (const x of todos) nArq.set(x.f.arquetipo, (nArq.get(x.f.arquetipo) || 0) + 1);
    const opsArq = [...nArq].sort((a, b) => a[0].localeCompare(b[0], "pt")).map(([a, n]) => [a, `${a} (${n})`]);
    const linha = (x, i) => `<li class="rk-su${x.dias == null || x.dias >= limiteEsq ? " velho" : ""}"><span class="rk-n">${i + 1}</span>${tierHTML(x.f.tier)}<button class="nome-inline" data-ficha="${esc(x.f.nome)}">${esc(x.f.nome)}</button>
      <span class="rk-barra"><span style="width:${x.dias == null ? 100 : (x.dias / maxD) * 100}%"></span></span><b class="rk-d">${x.dias == null ? "sem registro" : x.dias === 0 ? "hoje" : `${x.dias} d`}</b></li>`;
    return `<div class="bloco"><h3>Dias sem uso · ranking</h3>
    <p class="nota">Todos os frascos da grade, do que está parado há mais tempo para o mais recente. Conta pelo diário inteiro até hoje (não muda com o período); 2ª aplicação vale como uso. Em destaque, ${limiteEsq}+ dias.</p>
    <div class="campos su-filtro">${multiSel("su", "arq", "Arquétipo", opsArq, arqSel, { aberto: multiAberto })}</div>
    ${arqSel.length ? `<p class="nota">${rk.length} de ${todos.length} frascos (${esc(arqSel.join(", "))}).</p>` : ""}
    <ol class="rk-sem-uso">${rk.slice(0, 15).map(linha).join("")}</ol>
    ${rk.length > 15 ? `<details><summary>Ver os outros ${rk.length - 15}</summary><ol class="rk-sem-uso" start="16">${rk.slice(15).map((x, i) => linha(x, i + 15)).join("")}</ol></details>` : ""}</div>`; })()}

  <div class="bloco"><h3>Ranking de uso · faixa de temperatura × Dia / Noite / Esporte</h3>
    ${rkFx.n ? `<div class="tabela"><table class="mapa-uso rk-faixa"><thead><tr><th></th>${PERIODOS_FAIXA.map(([, r]) => `<th>${r}</th>`).join("")}</tr></thead>
      <tbody>${FX_CURTA.map((fx, i) => `<tr><th>${pinta(i)}${fx}</th>${PERIODOS_FAIXA.map(([p]) => {
        const l = rkFx.celulas.get(`${i}|${p}`) || [], tot = l.reduce((t, x) => t + x.n, 0);
        const item = x => `<li><span class="nome-inline" role="button" tabindex="0" data-ficha="${esc(x.nome)}">${esc(x.nome)}</span> <span class="rk-x">${x.n}</span></li>`;   // span: quebra a linha como texto
        return `<td style="--a:${(tot / maxFx).toFixed(2)}" class="${tot ? "com" : ""}">${tot ? `<ol>${l.slice(0, 3).map(item).join("")}</ol>${l.length > 3
          ? `<details><summary>+${l.length - 3}</summary><ol start="4">${l.slice(3).map(item).join("")}</ol></details>` : ""}` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="nota">Faixa pela temperatura gravada no registro (MQ &gt;32° · Q 27–32 · A 22–27 · F 17–22 · Fr 12–17 · MF &lt;12). Dia e Noite incluem a 2ª aplicação; o mesmo perfume no mesmo dia e período conta uma vez. Mais escuro = mais usos na célula.${rkFx.semTemp ? ` ${rkFx.semTemp} registro${rkFx.semTemp === 1 ? "" : "s"} sem temperatura ficaram de fora.` : ""}</p>`
    : `<p class="nota">Registre a temperatura no uso para ver este ranking.</p>`}
  </div>

  <div class="bloco"><h3>NotaDia · fit por frasco</h3>
    <p class="nota">Média da NotaDia (1–5, quanto o perfume combinou com o slot) no período, por frasco e por faixa de temperatura do registro. Piores médias em cima. Só frascos com 2+ notas; faixa só com 2+.</p>
    ${notas.length ? `<div class="tabela"><table><thead><tr><th>Frasco</th><th>n</th><th>Média</th><th>Por faixa</th></tr></thead><tbody>${notas.map(x => {
      const fx = [...x.faixas].filter(([, v]) => v.n >= 2).map(([i, v]) => `${pinta(i)}${esc(FAIXAS[i])} ${nf(v.media)} <span class="nota">(${v.n})</span>`).join(" · ");
      return `<tr><td>${nomeBtn(x.f.nome)} ${tierHTML(x.f.tier)}</td><td>${x.n}</td><td><b>${nf(x.media)}</b></td><td>${fx || `<span class="nota">—</span>`}</td></tr>`;
    }).join("")}</tbody></table></div>` : `<p class="nota">Ainda sem frascos com 2 ou mais notas no período. Dê a NotaDia ao registrar o uso.</p>`}
  </div>

  <div class="bloco"><h3>Na pele · o perfume da manhã à noite</h3>
    ${sv.length ? `<div class="tabela"><table><thead><tr><th>Frasco</th><th>Noites</th><th>Vivo</th><th>Fraco</th><th>Morto</th></tr></thead><tbody>${sv.map(([nome, x]) => `<tr><td>${nomeBtn(nome)}</td><td>${x.n}</td><td><b>${pct(x.vivo / x.n)}</b></td><td>${pct(x.fraco / x.n)}</td><td>${pct(x.morto / x.n)}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">Resposta “vivo / fraco / morto” dada no registro da Noite sobre o perfume da manhã. Só frascos com 2+ noites. Com 5+, corrige a longevidade do modelo (Ajustes › Medições na pele).</p>`
    : `<p class="nota">Ainda sem frascos com 2 noites respondidas. Ao registrar a Noite, diga como estava o perfume da manhã.</p>`}</div>

  ${duelos}

  <div class="bloco"><h3>Sprays · real × sugerido pelo modelo</h3>
    ${cal.n ? `<p>Desvio médio geral: <b>${cal.geral > 0 ? "+" : ""}${nf(cal.geral)}</b> spray${Math.abs(cal.geral) === 1 ? "" : "s"} em ${cal.n} registro${cal.n === 1 ? "" : "s"}.</p>
      <div class="tabela"><table><thead><tr><th>Frasco</th><th>Registros</th><th>Desvio médio</th></tr></thead><tbody>${cal.por.map(p => `<tr><td>${esc(p.nome)}</td><td>${p.n}</td><td>${p.media > 0 ? "+" : ""}${nf(p.media)}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="nota">Ainda sem pares para comparar. Ao usar “Usei este” e informar os sprays reais, o app guarda o sugerido ao lado.</p>`}
    <h3 style="margin-top:6px">Ajuste opcional</h3>
    <label class="linha-flex"><input type="checkbox" id="spr-ativo" ${ajSpray.ativo ? "checked" : ""} style="width:auto"> Somar sprays ao número do modelo</label>
    <div class="campos">
      <label>Geral (+N)<input id="spr-geral" inputmode="numeric" value="${esc(ajSpray.geral ?? 0)}"></label>
      <label class="largo">Por frasco (um por linha: Nome = N)<textarea id="spr-por" rows="3" placeholder="Odéon = 1">${esc(Object.entries(ajSpray.por || {}).map(([k, v]) => `${k} = ${v}`).join("\n"))}</textarea></label>
    </div>
    <p class="nota">Desligado por padrão. O número do modelo continua visível; o ajuste nunca passa do teto do frasco (EDP/extrait 4, EDT 5, beasts com teto próprio) e não mexe no Désobéissant (6–7).</p>
    <div class="linha-flex"><button class="btn peq" data-acao="salvar-spr">Salvar ajuste</button>${cal.n ? `<button class="btn sec peq" data-acao="spr-sugerir">Usar o desvio medido</button>` : ""}</div>
  </div>

  ${passaporte(c.por, hist, frascos)}`;
}

// ───────────────────────── calendário de cheiros ─────────────────────────
/** Nome do dia recalculado do registro: temp/Td do registro e arquétipo do perfume (sem temp, só dia + material). */
export function nomeDoRegistro(data, r, arqDe) {
  if (!r) return "";
  const num = v => (v === "" || v == null ? null : Number(String(v).replace(",", ".")));
  const T = num(r.temp), td = num(r.td);
  return nomeDoDia({ data, T: Number.isFinite(T) ? T : null, faixaIdx: Number.isFinite(T) ? faixaIdx(T) : null,
    td: Number.isFinite(T) && Number.isFinite(td) ? td : null, top1: arqDe.get(r.perfume) || null });
}

/** Grade estilo GitHub: colunas = semanas, linhas = seg→dom; cada dia tem metade de cima (Dia) e de baixo (Noite)
 *  na cor do arquétipo usado. Mostra as últimas 16 semanas até o fim do período. */
export function calendario(hist, frascos, ate, de) {
  const arqDe = new Map(frascos.map(f => [f.nome, f.arquetipo]));
  const porDia = new Map();
  const regs = new Map();   // registro que dá nome ao dia: o do Dia (M); sem ele, o da Noite
  for (const r of hist) {
    if (!porDia.has(r.data)) porDia.set(r.data, {}); porDia.get(r.data)[r.slot] = r.perfume;
    if (r.slot === "M" || !regs.has(r.data)) regs.set(r.data, r);
  }
  const fim = new Date(ate + "T12:00:00");
  const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const semanas = 16, ini = new Date(fim); ini.setDate(ini.getDate() - ((fim.getDay() + 6) % 7) - (semanas - 1) * 7);
  const cel = (nome) => (nome ? `background:${arqDe.has(nome) ? corArq(arqDe.get(nome)) : "var(--leve)"}` : "");
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  let cols = "", rotMes = "", mesAnt = -1;
  for (let w = 0; w < semanas; w++) {
    let dias = "";
    for (let d = 0; d < 7; d++) {
      const dt = new Date(ini); dt.setDate(ini.getDate() + w * 7 + d);
      const k = iso(dt), u = porDia.get(k) || {}, futuro = dt > fim, fora = de && k < de;
      const nome = nomeDoRegistro(k, regs.get(k), arqDe);
      const info = `<b>${dt.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}</b> · ☀︎ ${esc(u.M || "—")} · ☾ ${esc(u.N || "—")}${nome ? `<br><i>${esc(nome)}</i>` : ""}`;
      dias += futuro ? `<span class="dia vazio"></span>` : `<button class="dia ${fora ? "fora" : ""} ${u.M || u.N ? "usado" : ""}" data-dia="${k}" data-info="${esc(info)}" aria-label="${esc(k)}"><span style="${cel(u.M)}"></span><span style="${cel(u.N)}"></span></button>`;
    }
    const mesW = new Date(ini); mesW.setDate(ini.getDate() + w * 7);
    rotMes += `<span>${mesW.getMonth() !== mesAnt ? meses[mesW.getMonth()] : ""}</span>`; mesAnt = mesW.getMonth();
    cols += `<div class="sem">${dias}</div>`;
  }
  return `<div class="bloco"><h3>Calendário de cheiros</h3>
    <div class="cal-wrap"><div class="cal-meses">${rotMes}</div><div class="cal">${cols}</div></div>
    <p class="nota" id="calInfo">Cada quadrado é um dia: metade de cima = Dia, de baixo = Noite, na cor do arquétipo. Toque num dia.</p></div>`;
}

// ───────────────────────── passaporte de arquétipos ─────────────────────────
export function passaporte(por, hist, frascos) {
  const usos = new Map();
  for (const c of por.values()) if (c.n) usos.set(c.f.arquetipo, (usos.get(c.f.arquetipo) || 0) + c.n);
  const nomes = Object.keys(ARQ_PATHS);
  const feitos = nomes.filter(n => usos.get(n));
  return `<div class="bloco"><div class="linha-flex"><h3>Passaporte de arquétipos</h3><span class="esp"></span><span class="selo manual">${feitos.length}/${nomes.length} carimbados</span></div>
    <div class="passaporte">${nomes.map((n, i) => {
      const u = usos.get(n) || 0;
      return `<div class="carimbo ${u ? "ok" : ""}" style="--cor:${corArq(n)};--rot:${((i * 37) % 13) - 6}deg">
        ${arqIcone(n, 26)}<span class="cn">${esc(n)}</span>${u ? `<span class="cu">${u}×</span>` : ""}</div>`;
    }).join("")}</div>
    ${feitos.length < nomes.length ? `<p class="nota">Faltam: ${nomes.filter(n => !usos.get(n)).map(esc).join(", ")}.</p>` : `<p class="nota">Passaporte completo no período. 🎉</p>`}</div>`;
}
