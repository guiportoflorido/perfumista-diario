// Períodos do Histórico: atalhos e intervalo livre.
import { test } from "node:test";
import assert from "node:assert/strict";
import { periodo } from "../app/telas.js";

test("atalhos de período", () => {
  assert.deepEqual(periodo("tudo", "2026-10-09"), { de: null, ate: "2026-10-09" });
  assert.deepEqual(periodo("7", "2026-10-09"), { de: "2026-10-03", ate: "2026-10-09" });
  assert.deepEqual(periodo("30", "2026-10-09"), { de: "2026-09-10", ate: "2026-10-09" });
  assert.deepEqual(periodo("mes", "2026-10-09"), { de: "2026-10-01", ate: "2026-10-09" });
  assert.deepEqual(periodo("mesant", "2026-10-09"), { de: "2026-09-01", ate: "2026-09-30" });
  assert.deepEqual(periodo("mesant", "2026-01-15"), { de: "2025-12-01", ate: "2025-12-31" });
  assert.deepEqual(periodo("livre", "2026-10-09", "2026-10-05", ""), { de: "2026-10-05", ate: "2026-10-09" });
});

import { sortear } from "../app/diversao.js";
test("roleta: só sorteia entre os 3 primeiros, com peso pelo score", () => {
  const top = [{ nome: "A", score: 100 }, { nome: "B", score: 50 }, { nome: "C", score: 50 }, { nome: "D", score: 999 }];
  assert.equal(sortear(top, () => 0).nome, "A");
  assert.equal(sortear(top, () => 0.49).nome, "A");
  assert.equal(sortear(top, () => 0.51).nome, "B");
  assert.equal(sortear(top, () => 0.99).nome, "C");
  const vistos = new Set(Array.from({ length: 200 }, () => sortear(top).nome));
  assert.ok(!vistos.has("D"));
});

import { slotExpandido } from "../app/util.js";
test("Hoje: slot da hora expandido; se o slot da hora já foi usado, abre o outro", () => {
  assert.equal(slotExpandido({ agoraH: 7.25, noiteH: 19.5 }), "M");                         // manhã
  assert.equal(slotExpandido({ agoraH: 19.5, noiteH: 19.5 }), "N");                         // na hora da noite
  assert.equal(slotExpandido({ agoraH: 21, noiteH: 19.5 }), "N");
  assert.equal(slotExpandido({ agoraH: 10, noiteH: 19.5, usadoM: true }), "N");             // Dia já registrado: abre a Noite
  assert.equal(slotExpandido({ agoraH: 21, noiteH: 19.5, usadoN: true }), "M");             // Noite já registrada (Dia não): abre o Dia
  assert.equal(slotExpandido({ agoraH: 21, noiteH: 19.5, usadoM: true, usadoN: true }), "N");   // os dois usados: fica o da hora
});

test("Análises: gráfico Uso × temperatura — faixa no X × quantidade no Y; sem uso na linha 0; seletor Dia/Noite/Esporte", async () => {
  const { telaAnalises } = await import("../app/telas.js");
  const f = (nome, camada = "grade") => ({ nome, casa: "X", tier: "A", arquetipo: "Rosal", camada, janelas: 3 });
  const frascos = [f("A"), f("B"), f("C", "custo")];
  const hist = [{ data: "2026-10-20", slot: "M", perfume: "B", temp: "20" }, { data: "2026-11-08", slot: "N", perfume: "A", temp: "24" },
    { data: "2026-11-09", slot: "N2", perfume: "A", temp: "23" }, { data: "2026-11-10", slot: "E", perfume: "C", temp: "30" }];
  const base = { frascos, hist, hoje: "2026-11-11", fila: [], ajSpray: {}, janelas: new Map(), hr: { preset: "7" }, arqTag: x => x };
  const h = telaAnalises(base);
  assert.match(h, /grid-row:5;grid-column:5">[^]*?data-ficha="A"/);          // Ameno, 2 usos (N e N2 em dias diferentes)
  assert.match(h, /class="uso-sem"[^]*?data-ficha="B"[^]*?<\/div>/);         // B usado fora do período: sem uso
  assert.match(h, /grid-row:6;grid-column:6">[^]*?data-ficha="C"/);          // Esporte entra no Tudo (Quente, 1 uso)
  assert.doesNotMatch(h, /Esquecidos|<h3>Mais usados/);
  const e = telaAnalises({ ...base, usoVer: "E" });
  assert.match(e, /data-uso-ver="E" aria-selected="true"/);
  assert.doesNotMatch(e, /data-ficha="A" title="A · 2/);
  assert.match(e, /0 da camada custo sem uso|<b>0<\/b> da camada custo sem uso/);
  assert.doesNotMatch(h, /data-raspa/);
});

test("Análises: ranking de dias sem uso com todos os frascos da grade, do mais parado ao mais recente", async () => {
  const { telaAnalises } = await import("../app/telas.js");
  const f = nome => ({ nome, casa: "X", tier: "A", arquetipo: "Rosal", camada: "grade", janelas: 3 });
  const h = telaAnalises({ frascos: [f("A"), f("B"), f("C")], hist: [{ data: "2026-10-20", slot: "M", perfume: "B" }, { data: "2026-11-08", slot: "N", perfume: "A" }],
    hoje: "2026-11-11", fila: [], ajSpray: {}, janelas: new Map(), hr: {}, arqTag: x => x });
  const rk = h.slice(h.indexOf("Dias sem uso · ranking"));
  const pos = n => rk.indexOf(`data-ficha="${n}"`);
  assert.ok(pos("C") < pos("B") && pos("B") < pos("A"));
  assert.match(rk, /sem registro[\s\S]*22 d[\s\S]*3 d/);
});

test("Análises: ranking de dias sem uso filtra por arquétipo (vários marcados)", async () => {
  const { telaAnalises } = await import("../app/telas.js");
  const f = (nome, arquetipo) => ({ nome, casa: "X", tier: "A", arquetipo, camada: "grade", janelas: 3 });
  const base = { frascos: [f("A", "Rosal"), f("B", "Monge"), f("C", "Sultão")], hist: [{ data: "2026-11-08", slot: "N", perfume: "A" }],
    hoje: "2026-11-11", fila: [], ajSpray: {}, janelas: new Map(), hr: {}, arqTag: x => x };
  const rk = h => h.slice(h.indexOf("Dias sem uso · ranking"), h.indexOf("Ranking de uso · faixa"));
  const so = rk(telaAnalises({ ...base, suArq: ["Rosal", "Sultão"] }));
  assert.ok(so.includes('data-ficha="A"') && so.includes('data-ficha="C"') && !so.includes('data-ficha="B"'));
  assert.match(so, /2 de 3 frascos \(Rosal, Sultão\)/);
  assert.match(so, /data-multi-su="arq" value="Monge">/);
  const tudo = rk(telaAnalises(base));
  assert.ok(tudo.includes('data-ficha="B"'));
});

test("Análises: ranking de mais uso (com filtro de arquétipo) e sem os blocos removidos", async () => {
  const { telaAnalises } = await import("../app/telas.js");
  const f = (nome, arquetipo) => ({ nome, casa: "X", tier: "A", arquetipo, camada: "grade", janelas: 3 });
  const base = { frascos: [f("A", "Rosal"), f("B", "Monge"), f("C", "Sultão")],
    hist: [{ data: "2026-11-08", slot: "N", perfume: "A" }, { data: "2026-11-09", slot: "M", perfume: "B" }, { data: "2026-11-10", slot: "M", perfume: "B" }],
    hoje: "2026-11-11", fila: [], ajSpray: {}, janelas: new Map(), hr: {}, arqTag: x => x };
  const bloco = h => h.slice(h.indexOf("Ranking de mais uso"), h.indexOf("Dias sem uso · ranking"));
  const h = telaAnalises(base), rk = bloco(h);
  assert.ok(rk.indexOf('data-ficha="B"') < rk.indexOf('data-ficha="A"'), "B (2×) antes de A (1×)");
  assert.match(rk, /2×/); assert.ok(!rk.includes('data-ficha="C"'));
  assert.match(rk, /1 frasco da grade sem uso no período/);
  const so = bloco(telaAnalises({ ...base, muArq: ["Rosal"] }));
  assert.ok(so.includes('data-ficha="A"') && !so.includes('data-ficha="B"'));
  assert.match(so, /data-multi-mu="arq"/);
  for (const t of ["NotaDia · fit por frasco", "Na pele · o perfume", "Duelos · Elo de gosto", "Sprays · real × sugerido", "<h3>Dia da semana</h3>", "<h3>Por slot</h3>"]) assert.ok(!h.includes(t), t);
});
