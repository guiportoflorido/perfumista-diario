import test from "node:test";
import assert from "node:assert/strict";
import { aprender, observar, painel, personalizar } from "../app/inteligencia.js";
import { simular, materiais, similar } from "../app/afinidade.js";

const frascos = [
  { nome: "X", arquetipo: "Verde" },
  { nome: "Y", arquetipo: "Floral" },
];
const hist = Array.from({ length: 7 }, (_, i) => ({
  data: "2026-11-0" + (i + 1),
  slot: "M",
  perfume: "Y",
  notaDia: 5,
}));
test("o aprendizado respeita o período, o limite e a ordem original de referência", () => {
  const prefs = aprender(
    [...hist, { ...hist[0], slot: "E" }, { ...hist[1], data: "2026-11-08" }],
    frascos,
    "2026-11-08",
  );
  assert.equal(prefs[0].n, 7);
  const slot = { nome: "Dia", top: frascos.map((f, i) => ({ ...f, score: 90 - i })), ranking: [] };
  personalizar({ slots: [slot] }, prefs);
  assert.deepEqual(slot.original, ["X", "Y"]);
  assert.equal(slot.ranking[0].nome, "Y");
  assert.ok(slot.top[0].score <= 89 * 1.1);
});
test("registros anteriores à sugestão ficam fora do comparativo e o resultado não muda depois do uso", () => {
  const dados = new Map();
  globalThis.localStorage = { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, v) };
  try {
    const slot = { top: [frascos[1]], original: ["X"] };
    observar(hist[0].data, "M", slot, hist);
    assert.equal(dados.size, 0);
    observar(hist[0].data, "M", slot, []);
    observar(hist[0].data, "M", { ...slot, top: [frascos[0]] }, hist);
    assert.match(painel(hist, []), /1º lugar 100% · Top 3 100% · Top 3 original 0%/);
  } finally {
    delete globalThis.localStorage;
  }
});
test("similaridade normaliza acentos e o simulador não pressupõe dados ausentes", () => {
  const a = { arquetipo: "Verde", notasSet: materiais({ topo: "limão, vetiver" }) };
  assert.equal(similar(a, { ...a, notasSet: materiais({ base: "vetiver, LIMAO" }) }), 1);
  const html = simular({ nome: "<novo>" }, { frascos: [], fichas: {}, hist: [], hoje: "2026-11-08" }, []);
  assert.match(html, /Teste antes/);
  assert.doesNotMatch(html, /NaN|Infinity|Considerar o frasco/);
});
