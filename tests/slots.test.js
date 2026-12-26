// Slots extras de registro (M2, E, N2): entram no histórico em ordem, mas as análises só contam Dia (M) e Noite (N).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SLOTS, slotBase, slotNome, slotIcone, opcoesSlot, OCAS_DO_SLOT, OCAS_REGISTRO, OCAS_TODAS } from "../app/util.js";
import { diarioUnificado } from "../app/planilha.js";
import { contagens, deAnalise, rankingFaixaPeriodo, usoPorFaixa } from "../app/estatisticas.js";

const frascos = JSON.parse(readFileSync(new URL("../data/frascos.json", import.meta.url))).frascos;

test("códigos e rótulos dos slots", () => {
  assert.deepEqual(SLOTS.map(s => s[0]), ["M", "M2", "P", "E", "N", "N2"]);
  assert.equal(slotBase("M2"), "M"); assert.equal(slotBase("N2"), "N"); assert.equal(slotBase("E"), "E");
  assert.equal(slotNome("N2"), "Noite · 2ª aplicação"); assert.equal(slotNome("E"), "Esportes");
  assert.equal(slotIcone("E"), "🏃"); assert.equal(slotIcone("N2"), "☾"); assert.equal(slotIcone("M2"), "☀︎");
  assert.match(opcoesSlot("E"), /<option value="E" selected>🏃 Esportes \(E\)<\/option>/);
});

test("histórico unificado ordena M · M2 · P · E · N · N2 dentro do dia", () => {
  const h = diarioUnificado([{ data: "2026-10-17", slot: "N2", perfume: "a" }, { data: "2026-10-17", slot: "E", perfume: "b" }, { data: "2026-10-17", slot: "N", perfume: "c" }, { data: "2026-10-17", slot: "P", perfume: "f" }],
    [{ id: "1", data: "2026-10-17", slot: "M2", perfume: "d", estado: "pendente" }, { id: "2", data: "2026-10-17", slot: "M", perfume: "e", estado: "pendente" }]);
  assert.deepEqual(h.map(r => r.slot), ["M", "M2", "P", "E", "N", "N2"]);
});

test("análises (NotaDia, slots, rotação) só Dia (M) e Noite (N); uso do frasco conta também a 2ª aplicação, nunca Esportes", () => {
  const hist = [{ data: "2026-10-17", slot: "M", perfume: "Odéon" }, { data: "2026-10-17", slot: "M2", perfume: "Odéon" },
    { data: "2026-10-17", slot: "E", perfume: "Odéon" }, { data: "2026-10-17", slot: "N2", perfume: "Odéon" }, { data: "2026-10-17", slot: "N", perfume: "Liwa" }];
  assert.deepEqual(hist.filter(deAnalise).map(r => r.slot), ["M", "N"]);
  const c = contagens(hist, frascos, "2026-10-18");
  assert.equal(c.total, 4); assert.equal(c.por.get("Odéon").n, 3); assert.equal(c.por.get("Odéon").M, 2); assert.equal(c.por.get("Odéon").N, 1);
});

test("Praia: slot P e ocasião Praia só no registro; conta como uso, em contagem própria (nem Dia nem Noite)", () => {
  assert.equal(slotNome("P"), "Praia"); assert.equal(slotIcone("P"), "🏖️"); assert.equal(slotBase("P"), "P");
  assert.equal(OCAS_DO_SLOT.P, "Praia"); assert.ok(OCAS_REGISTRO.includes("Praia")); assert.ok(!OCAS_TODAS.includes("Praia"));
  const hist = [{ data: "2026-12-26", slot: "P", perfume: "Odéon", temp: "31", ocasiao: "Praia", notaDia: "5" }, { data: "2026-12-26", slot: "N", perfume: "Odéon", temp: "24" }];
  const c = contagens(hist, frascos, "2026-12-27").por.get("Odéon");
  assert.deepEqual([c.n, c.M, c.N, c.P, c.dias], [2, 0, 1, 1, 1]);
  assert.equal(hist.filter(deAnalise).length, 1, "calendário segue Dia/Noite");
  assert.deepEqual(rankingFaixaPeriodo(hist).celulas.get("1|P"), [{ nome: "Odéon", n: 1 }]);
  assert.deepEqual([...usoPorFaixa(hist, "P").usados], ["Odéon"]);
});
