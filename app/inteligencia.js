import { esc, nf } from "./util.js";
import { ehUso, notaNum, usoPorDia } from "./estatisticas.js";
import { ler, gravar } from "./store.js";
import { derivarClima } from "./clima.js";
import { montarEntrada } from "./entrada.js";
import { rodar } from "../engine/index.js";

export function aprender(hist, frascos, hoje) {
  const mapa = new Map(frascos.map((f) => [f.nome, f.arquetipo]));
  const desde = new Date(Date.parse(hoje) - 179 * 86400000).toISOString().slice(0, 10);
  const usos = hist.filter((r) => ehUso(r) && r.data >= desde && r.data < hoje && mapa.has(r.perfume));
  const memoria = new Map();
  for (const r of usos) {
    const chave = r.slot[0] + "|" + mapa.get(r.perfume);
    const item = memoria.get(chave) || { nome: mapa.get(r.perfume), slot: r.slot[0], n: 0, notas: 0, soma: 0 };
    item.n++;
    const nota = notaNum(r.notaDia);
    if (nota != null) {
      item.notas++;
      item.soma += nota;
    }
    memoria.set(chave, item);
  }
  // Mede desvios entre a primeira indicação e a escolha real em cada período.
  const diario = ler("previsoesDNA", {}),
    exposicao = new Map();
  for (const r of usos) {
    const indicacao = diario[r.data + "|" + r.slot]?.original?.[0];
    if (!indicacao || !mapa.has(indicacao)) continue;
    const slot = r.slot,
      sugerido = mapa.get(indicacao),
      escolhido = mapa.get(r.perfume);
    exposicao.set(slot, (exposicao.get(slot) || 0) + 1);
    for (const [nome, delta] of [
      [sugerido, -1],
      [escolhido, 1],
    ]) {
      const chave = slot + "|" + nome;
      const item = memoria.get(chave) || { nome, slot, n: 0, notas: 0, soma: 0 };
      item.saldo = (item.saldo || 0) + delta;
      memoria.set(chave, item);
    }
  }
  // Amortece o efeito de amostras pequenas. Não promove perfumes excluídos pelo motor.
  for (const item of memoria.values()) {
    const total = exposicao.get(item.slot) || 0;
    const escolha = total >= 5 ? (0.06 * (item.saldo || 0)) / total : 0;
    const gosto =
      item.n < 3 ? 0 : Math.min(0.04, item.n * 0.003) + (0.04 * (item.soma - 3.5 * item.notas)) / (item.notas + 4);
    item.ajuste = Math.max(-0.1, Math.min(0.1, gosto + escolha));
  }
  return [...memoria.values()].sort((a, b) => b.n - a.n);
}
export function personalizar(resultado, memoria) {
  for (const slot of resultado.slots) {
    const cod = slot.nome === "Dia" ? "M" : "N";
    const prefs = memoria.filter((x) => x.slot === cod);
    slot.original = slot.top.slice(0, 3).map((x) => x.nome);
    for (const t of slot.top) {
      t.ajuste = prefs.find((x) => x.nome === t.arquetipo)?.ajuste || 0;
      t.scoreOriginal = t.score;
      t.score *= 1 + t.ajuste;
    }
    slot.top.sort((a, b) => b.score - a.score);
    slot.ranking.splice(0, slot.top.length, ...slot.top.map(({ nome, score }) => ({ nome, score })));
    const teste = slot.top.find((t) => t.nome === slot.testar?.nome);
    if (teste) Object.assign(slot.testar, { score: teste.score, pos: slot.top.indexOf(teste) + 1 });
  }
}

export function observar(dia, cod, slot, hist) {
  if (!slot?.top.length || hist.some((r) => r.data === dia && r.slot === cod)) return;
  const diario = ler("previsoesDNA", {});
  const chave = dia + "|" + cod;
  const vistos = slot.top.slice(0, 3).map((t) => t.nome);
  if (
    diario[chave]?.top.join("|") === vistos.join("|") &&
    diario[chave]?.original.join("|") === slot.original.join("|")
  )
    return;
  diario[chave] = { top: vistos, original: slot.original };
  gravar(
    "previsoesDNA",
    Object.fromEntries(
      Object.entries(diario)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-800),
    ),
  );
}
export function painel(hist, memoria) {
  const diario = ler("previsoesDNA", {}),
    meses = new Map(),
    vistos = new Set();
  for (const r of hist) {
    const chave = r.data + "|" + r.slot,
      prev = diario[chave];
    if (!prev || vistos.has(chave)) continue;
    vistos.add(chave);
    const mes = r.data.slice(0, 7);
    const a = meses.get(mes) || { n: 0, um: 0, tres: 0, base: 0 };
    a.n++;
    a.um += Number(prev.top[0] === r.perfume);
    a.tres += Number(prev.top.includes(r.perfume));
    a.base += Number(prev.original.includes(r.perfume));
    meses.set(mes, a);
  }
  const ativo = ler("adaptarDNA", true);
  return `<section class="bloco intel"><h3>Scent Intelligence</h3>
    <h2>O que aprendi com você</h2>
    ${
      ["M", "N"]
        .map((c) => {
          const p = memoria.find((x) => x.slot === c && x.n >= 3);
          return p
            ? `<p>${c === "M" ? "Dia" : "Noite"} · <b>${esc(p.nome)}</b> lidera com ${p.n} usos${p.notas ? ` e média ${nf(p.soma / p.notas)}/5 em ${p.notas} avaliações` : ""}. Ajuste calculado de ${nf(p.ajuste * 100)}%.</p>`
            : "";
        })
        .join("") || "A partir de três usos no mesmo arquétipo e período do dia, o ranking começa a se adaptar."
    }
    <button class="chip" data-aprender aria-pressed="${ativo}">Personalização ${ativo ? "ativada" : "desativada"}</button>
    <div class="nota">Nos últimos 180 dias completos, frequência e notas por arquétipo de dia e à noite ajustam em até 10% os dez primeiros do motor. A partir de cinco comparações no mesmo período do dia, também pesa o saldo entre arquétipos escolhidos e indicados em primeiro lugar pelo motor original. Clima, restrições e sprays continuam valendo.</div>
    <h3>Acertos por mês</h3>
    ${
      meses.size
        ? [...meses]
            .reverse()
            .slice(0, 12)
            .map(
              ([mes, a]) =>
                `<div><b>${mes.split("-").reverse().join("/")} · ${a.n} escolhas</b><p>1º lugar ${nf((100 * a.um) / a.n)}% · Top 3 ${nf((100 * a.tres) / a.n)}% · Top 3 original ${nf((100 * a.base) / a.n)}%</p><div class="dna-trilho"><i style="width:${(100 * a.tres) / a.n}%"></i></div></div>`,
            )
            .join("")
        : "Abra Hoje antes de registrar um uso para iniciar o comparativo."
    }
    <div class="nota">Compara a última lista da capa neste aparelho antes do registro com o primeiro uso de dia ou noite. Sem reconstruir sugestões antigas.</div></section>`;
}

export function semana(prev, aj, hoje, frascos, hist, offline) {
  const horas = prev?.horas || [];
  const dias = [...new Set(horas.map((x) => x.data))]
    .filter((d) => d > hoje)
    .sort()
    .slice(0, 7);
  const diario = usoPorDia(hist.filter((r) => r.data <= hoje))
    .slice(-150)
    .reverse();
  const vistos = new Set();
  const cards = [];
  for (const data of dias) {
    if (horas.filter((x) => x.data === data && Number.isFinite(x.T)).length < 24) continue;
    const clima = derivarClima({ prev, metar: null, data, aplico: aj.aplico, noite: aj.noite, tiro: aj.tiro });
    const dia = { data, ocDia: "auto", ambDia: "auto", ocNoite: "auto", ambNoite: "auto", extras: [] };
    const entrada = montarEntrada({ data, clima, aj, dia, diario });
    let slots;
    try {
      slots = rodar(entrada, frascos).slots;
    } catch {
      continue;
    }
    const opcoes = slots.map((s) => {
      const t = s.top.find((t) => !vistos.has(t.nome)) || s.top[0];
      if (!t) return "—";
      vistos.add(t.nome);
      return `<button class="dna-link" data-ficha="${esc(t.nome)}">${esc(t.nome)}</button>`;
    });
    cards.push(`<article><b>${new Date(data + "T12:00").toLocaleDateString("pt-BR", { weekday: "short", day: "numeric" })}</b>
    <div class="nota">${nf(clima.Tmin.v)}° – ${nf(clima.Tmax.v)}°</div><small>☀ Dia</small>${opcoes[0] || "—"}<small>☾ Noite</small>${opcoes[1] || "—"}</article>`);
  }
  return cards.length
    ? `<section class="bloco semana"><h3>Próximos dias · ${esc(aj.local)}</h3><div>${cards.join("")}</div>
  <p class="nota">${offline ? "Previsão salva · " : ""}Open-Meteo · agenda padrão e rotação variada entre os dez melhores de cada período.</p></section>`
    : "";
}
