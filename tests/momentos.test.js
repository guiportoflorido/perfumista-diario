// Registrar por momentos: cartões do dia, botões de acréscimo e perfumes recentes de cada momento.
import { test } from "node:test";
import assert from "node:assert/strict";
import { momentosDoDia, recentesDoMomento, somarDias } from "../app/momentos.js";

const r = (data, slot, perfume) => ({ data, slot, perfume });

test("dia vazio: treino, dia e noite por preencher; só Praia pode ser acrescentada", () => {
  const m = momentosDoDia([r("2026-12-27", "M", "Odéon")], "2026-12-28");
  assert.deepEqual(m.cartoes, [{ slot: "E", reg: null }, { slot: "M", reg: null }, { slot: "N", reg: null }]);
  assert.deepEqual(m.extras, ["P"]);
});

test("dia preenchido: ordem do dia, 2ª aplicação só depois da 1ª, e registros repetidos aparecem todos", () => {
  const h = [r("2026-12-28", "M", "Odéon"), r("2026-12-28", "P", "Empire"), r("2026-12-28", "P", "Empire"), r("2026-12-28", "N", "Liwa"), r("2026-12-28", "N2", "Caden")];
  const m = momentosDoDia(h, "2026-12-28");
  assert.deepEqual(m.cartoes.map(c => c.slot + (c.reg ? "" : "?")), ["E?", "M", "P", "P", "N", "N2"]);
  assert.deepEqual(m.extras, ["M2"]);
});

test("recentes do momento: sem repetir, do mais novo ao mais antigo, com a 2ª aplicação junto do período", () => {
  const h = [r("2026-12-01", "M", "Odéon"), r("2026-12-02", "M2", "Liwa"), r("2026-12-03", "N", "Caden"), r("2026-12-04", "M", "Odéon"), r("2026-12-05", "E", "Inception")];
  assert.deepEqual(recentesDoMomento(h, "M"), ["Odéon", "Liwa"]);
  assert.deepEqual(recentesDoMomento(h, "M2", 1), ["Odéon"]);
  assert.deepEqual(recentesDoMomento(h, "E"), ["Inception"]);
  assert.deepEqual(recentesDoMomento(h, "P"), []);
});

test("somarDias atravessa mês e ano", () => {
  assert.equal(somarDias("2027-01-01", -1), "2026-12-31"); assert.equal(somarDias("2026-12-31", 1), "2027-01-01");
});
