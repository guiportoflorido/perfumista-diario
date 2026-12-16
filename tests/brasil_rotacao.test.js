// Camada Brasil (decisão dele, 16/dez/2026): é custo que ele escolhe à mão para academia/praia —
// o motor não a sugere na lista "camada custo" dos dias de corrida/academia, mas ela continua avaliável por "testar".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rodar } from "../engine/index.js";

const raiz = new URL("../", import.meta.url);
const frascos = JSON.parse(readFileSync(new URL("data/frascos.json", raiz))).frascos;
const txt = readFileSync(new URL("tests/golden/inputs/17_academia_vento.txt", raiz), "utf8");

test("camada Brasil fica fora das sugestões de custo (academia/corrida)", () => {
  const antes = rodar(txt, frascos).slots.find(s => s.custo);
  assert.ok(antes?.custo.length, "o caso tem lista de custo");
  const alvo = antes.custo[0].nome;
  const comBrasil = frascos.map(f => (f.nome === alvo ? { ...f, brasil: true } : f));
  const depois = rodar(txt, comBrasil).slots.find(s => s.nome === antes.nome);
  assert.ok(!depois.custo.some(t => t.nome === alvo), "o frasco Brasil não aparece");
  assert.equal(depois.custo.length, Math.min(3, frascos.filter(f => f.camada === "custo").length - 1));
  assert.ok(!depois.top.some(t => t.nome === alvo), "nem vira sugestão da grade");
  const testando = rodar(txt.replace("Extra: academia, vento", `Extra: academia, vento, testar ${alvo}`), comBrasil).slots.find(s => s.nome === antes.nome);
  assert.ok(testando.testar && !testando.testar.nao_encontrado, "continua avaliável à mão");
});
