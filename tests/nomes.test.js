// Nomes trocados na planilha (nome completo do Mercado) × nomes antigos da cadeia: o app traduz e o playbook gerado
// com os nomes novos é o mesmo do gerado com os antigos (overrides e tetos do v60 continuam valendo).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nomeAtual, nomeAntigo, mesmoNome, renomearFrascos, renomearFichas, renomearPlaybook } from "../app/nomes.js";
import { gerarPlaybook, comparar } from "../app/playbook.js";
import { tetoBeast, daGrade } from "../app/estatisticas.js";

const ler = n => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const frascos = ler("frascos").frascos.filter(daGrade), fichas = ler("fichas").fichas, oficial = ler("playbook");

test("nomeAtual / nomeAntigo / mesmoNome", () => {
  assert.equal(nomeAtual("Brompton"), "Brompton Immortals Extrait");
  assert.equal(nomeAtual("Sky"), "Shiyaaka Sky");
  assert.equal(nomeAtual("Odéon"), "Odéon");
  assert.equal(nomeAntigo("Le Gemme Tygar Extrait"), "Tygar Extrait");
  assert.ok(mesmoNome("Gris Charnel", "Gris Charnel Extrait"));
  assert.ok(!mesmoNome("", ""));
});

test("teto dos beasts vale pelo nome novo", () => {
  assert.equal(tetoBeast("Brompton Immortals Extrait"), 3);
  assert.equal(tetoBeast("Oud Satin Mood Extrait"), 2);
  assert.equal(tetoBeast("Brompton"), 3);
  assert.equal(tetoBeast("Odéon"), undefined);
});

test("playbook gerado com os nomes novos = gerado com os antigos, renomeado", () => {
  const antigo = renomearPlaybook(gerarPlaybook(frascos, fichas, oficial));
  const novo = gerarPlaybook(renomearFrascos(frascos), renomearFichas(fichas), renomearPlaybook(oficial));
  assert.ok(frascos.some(f => f.nome === "Brompton"));
  for (const fx of novo.faixas) assert.deepEqual(novo.grade[fx].celulas, antigo.grade[fx].celulas, fx);
  const c1 = comparar(novo, oficial), c2 = comparar(gerarPlaybook(frascos, fichas, oficial), oficial);
  assert.deepEqual(c1, c2);   // oficial com nome antigo × gerado com nome novo: mesma comparação
});
