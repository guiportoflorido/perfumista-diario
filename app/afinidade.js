import { esc, nf } from "./util.js";
import { ehUso, notaNum } from "./estatisticas.js";

const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const id = (p) => norm(p.casa) + "|" + norm(p.nome);
export function materiais(p) {
  const texto = [p.topo, p.coracao, p.base].filter(Boolean).join(",") || p.perfil || "";
  return new Set(
    norm(texto)
      .split(/[,;/·\n]|\s+-\s+|-/)
      .map((s) => s.trim())
      .filter((s) => s.length > 2 && !["sem dados", "desconhecido"].includes(s)),
  );
}
export function similar(a, b) {
  const iguais = [...a.notasSet].filter((n) => b.notasSet.has(n)).length;
  const notas = (2 * iguais) / (a.notasSet.size + b.notasSet.size || 1);
  return 0.65 * notas + (a.arquetipo && a.arquetipo === b.arquetipo ? 0.35 : 0);
}
export function catalogo(ctx, mercado) {
  const fichas = new Map((mercado || []).map((p) => [id(p), p]));
  return ctx.frascos.map((f) => ({ ...f, notasSet: materiais({ ...ctx.fichas[f.nome], ...fichas.get(id(f)) }) }));
}
const pesos = { S: 96, A: 82, B: 64, C: 45, D: 25 };
const media = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const indice = (
  nome,
  n,
) => `<div class="bb-metrica"><span>${nome}</span><b>${n == null ? "—" : Math.round(n) + "%"}</b>
  <div class="dna-trilho"><i style="width:${Math.round(n || 0)}%"></i></div></div>`;

export function simular(p, ctx, mercado) {
  const itens = catalogo(ctx, mercado),
    alvo = { ...p, notasSet: materiais(p) };
  const proprio = itens.find((f) => id(f) === id(p));
  const vizinhos = itens
    .filter((f) => f !== proprio)
    .map((f) => ({ f, s: similar(alvo, f) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);
  const desde = new Date(Date.parse(ctx.hoje) - 364 * 86400000).toISOString().slice(0, 10);
  const usos = ctx.hist.filter((r) => ehUso(r) && r.data >= desde && r.data <= ctx.hoje);
  const notas = (nome) =>
    usos
      .filter((r) => r.perfume === nome)
      .map((r) => notaNum(r.notaDia))
      .filter((x) => x != null);
  const aval = itens.some((f) => f.nome === p.nome && id(f) !== id(p)) ? [] : notas(p.nome);
  const conhecidos = vizinhos.flatMap(({ f }) => {
    const ns = notas(f.nome);
    return ns.length ? [media(ns) * 20] : pesos[f.tier] ? [pesos[f.tier]] : [];
  });
  const afinidade = aval.length ? media(aval) * 20 : conhecidos.length ? media(conhecidos) : null;
  const detalhado = alvo.notasSet.size >= 3 && vizinhos.some((x) => x.f.notasSet.size >= 3);
  const redundancia = detalhado ? vizinhos[0].s * 100 : null;
  const grupo = itens.filter((f) => f.arquetipo && f.arquetipo === p.arquetipo);
  const faixa = (proprio ? [proprio] : vizinhos.map((v) => v.f)).filter(
    (f) => Number.isFinite(f.env_lo) && Number.isFinite(f.env_hi),
  );
  const lo = faixa.length ? Math.round(media(faixa.map((f) => f.env_lo))) : null;
  const hi = faixa.length ? Math.round(media(faixa.map((f) => f.env_hi))) : null;
  const temps = usos
    .filter((r) => String(r.temp ?? "").trim())
    .map((r) => [r.data, Number(String(r.temp).replace(",", "."))])
    .filter(([, t]) => Number.isFinite(t));
  const dias = new Set(temps.map(([d]) => d)).size;
  const bons = new Set(temps.filter(([, t]) => faixa.length && t >= lo && t <= hi).map(([d]) => d)).size;
  const clima = dias && faixa.length ? (bons / dias) * 100 : null;
  const nomesGrupo = new Set(grupo.map((f) => f.nome));
  const oportunidades = usos.filter((r) => {
    const temp = Number(String(r.temp).replace(",", "."));
    return nomesGrupo.has(r.perfume) && String(r.temp ?? "").trim() && temp >= lo && temp <= hi;
  }).length;
  const estimativa =
    dias >= 15 && faixa.length && grupo.length
      ? (30 * oportunidades) / dias / (grupo.length + (proprio ? 0 : 1))
      : null;
  const tier =
    afinidade == null ? "—" : afinidade >= 90 ? "S" : afinidade >= 75 ? "A" : afinidade >= 55 ? "B" : "C";
  const veredito = proprio
    ? "Já na coleção ativa"
    : afinidade == null || !detalhado
      ? "Teste antes de decidir"
      : redundancia >= 75 || afinidade < 55
        ? "Passar por enquanto"
        : afinidade >= 80 && redundancia < 50 && clima >= 40 && dias >= 15 && aval.length >= 2
          ? "Considerar o frasco"
          : "Testar decant";
  return `<section class="bloco bb"><div class="edicao">Simulador de compra</div><h2>${veredito}</h2>
  <p>${p.arquetipo ? (grupo.length ? `${esc(p.arquetipo)} · ${grupo.length} na coleção ativa.` : `Abre espaço para um arquétipo novo na coleção: ${esc(p.arquetipo)}.`) : "Sem arquétipo cadastrado."}</p>
  <div class="bb-grade">${indice("Afinidade", afinidade)}${indice("Novidade", redundancia == null ? null : 100 - redundancia)}${indice("Sobreposição", redundancia)}${indice("Clima do diário", clima)}</div>
  <p><b>Tier estimado · ${tier}</b> · ${aval.length ? `${aval.length} avaliações próprias` : `referência em ${conhecidos.length} perfumes com nota ou tier`}</p>
  ${clima != null ? `<p>${proprio ? "Faixa da ficha" : "Faixa estimada pelos vizinhos"} · ${lo}–${hi} °C. Compatível em <b>${bons} de ${dias} dias</b> com temperatura nos últimos 12 meses. ${estimativa != null ? `<b>Potencial de ${nf(estimativa)} usos por 30 dias registrados</b> se dividir as escolhas desse arquétipo igualmente entre os frascos.` : ""}</p>` : '<p class="nota">Sem base para estimar oportunidades climáticas.</p>'}
  <h3>Disputa espaço com</h3>
  ${vizinhos.map(({ f, s }) => `<div><b>${esc(f.nome)}</b> · ${Math.round(s * 100)}%<div class="nota">${esc([...alvo.notasSet].filter((n) => f.notasSet.has(n)).join(" · ") || "Mesmo arquétipo")}</div></div>`).join("") || "Sem vizinhos identificados."}
  <button type="button" class="btn" data-orbita>Ver no Universo 3D</button>
  <details><summary>Como estimamos</summary><p class="nota">Similaridade de catálogo, não uma prova na pele. O arquétipo vale 35% e as notas comuns, 65% pelo índice de Sørensen-Dice. Novidade é o complemento da maior similaridade. Afinidade usa a média das suas notas × 20 ou a média dos vizinhos, substituindo notas ausentes por referências de tier (S 96, A 82, B 64, C 45, D 25). Tier estimado a partir de 90, 75 e 55 pontos. O clima usa a média dos limites térmicos dos vizinhos e conta cada data uma vez. Oportunidades não preveem uso real. Traços indicam dados insuficientes.</p></details></section>`;
}
