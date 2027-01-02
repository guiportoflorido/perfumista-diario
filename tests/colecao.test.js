// Lista da Coleção: inclui camada custo e fora da grade, com filtro Camada; usos contados para todos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { telaColecao, camadaDe } from "../app/telas.js";

const F = (nome, camada, tier, extra = {}) => ({ nome, casa: "Casa " + nome, camada, tier, arquetipo: "Monge", eixo: "P", td: "N", peso: 3, doc: 1,
  env_hot: 1, env_cold: 1, janelas: camada === "grade" ? 5 : null, ...extra });
const frascos = [F("Grade S", "grade", "S"), F("Custo A", "custo", "A"), F("Bedouin", "grade", "D")];
const ctx = f => ({ frascos, hist: [{ data: "2026-10-10", slot: "M", perfume: "Custo A" }], hoje: "2026-10-13", janelas: new Map(), filtro: f, fichas: {}, arqTag: a => a });
const nomes = h => [...h.matchAll(/<td class="c-nome">([^<]+)/g)].map(m => m[1].trim());

test("Coleção lista grade, camada custo e fora da grade; filtro Camada separa", () => {
  assert.deepEqual([camadaDe(frascos[0]), camadaDe(frascos[1]), camadaDe(frascos[2])], ["grade", "custo", "fora"]);
  const h = telaColecao(ctx({}));
  assert.deepEqual(nomes(h), ["Grade S", "Custo A", "Bedouin"]);   // ordem padrão por tier S, A, D
  assert.doesNotMatch(h, />custo<\/span>|>est\.<\/span>/);   // sem selos “custo” e “est.” na lista (pedido dele, 23/out)
  assert.match(h, />fora<\/span>/);
  assert.match(h, /3 de 3 frascos \(grade 1 · custo 1 · fora da grade 1\)/);
  assert.deepEqual(nomes(telaColecao(ctx({ camada: "custo" }))), ["Custo A"]);
  assert.deepEqual(nomes(telaColecao(ctx({ camada: "grade" }))), ["Grade S"]);
  assert.match(telaColecao(ctx({ camada: "custo" })), /<td class="cc-num">1 <span class="nota">☀︎1 ☾0<\/span><\/td>/);   // uso do custo contado
  assert.match(telaColecao(ctx({ camada: "custo" })), /<td class="cc-num">—<\/td>/);   // sem janelas no playbook
});

test("Roda: camada custo em círculos pontilhados na órbita do próprio tier; filtro Grade e custo · Só grade · Só custo; tier D fora", async () => {
  const { rodaSVG, telaRoda } = await import("../app/roda.js");
  const arquetipos = [{ nome: "Monge", cor: "#123456" }];
  const pontos = h => [...h.matchAll(/data-fr="([^"]+)"/g)].map(m => m[1]);
  const base = { frascos, arquetipos, gaps: [], verGaps: false, usosPor: new Map() };
  const tudo = rodaSVG(base);
  assert.deepEqual(pontos(tudo).sort(), ["Custo A", "Grade S"]);
  assert.match(tudo, /class="r-fr r-custo" data-fr="Custo A"/);
  assert.match(tudo, /data-fr="Custo A"[\s\S]*?fill="#123456" class="r-ponto" style="--d:\d+ms;stroke:#123456"/);   // pontilhado na cor do arquétipo, contorno na cor do arquétipo
  // distância do centro = tier, igual para grade, custo e Brasil
  const custoA = frascos.find(f => f.nome === "Custo A");
  const raio = (h, n) => { const m = h.match(new RegExp(`data-fr="${n}"[\\s\\S]*?cx="([\\d.]+)" cy="([\\d.]+)"`)); return Math.round(Math.hypot(m[1] - 450, m[2] - 450)); };
  const porTier = ["S", "A", "B", "C"].flatMap(t => [{ ...custoA, nome: `Cu ${t}`, tier: t }, { ...custoA, nome: `Br ${t}`, tier: t, brasil: true }]);
  for (const ver of ["tudo", "custo", "brasil"]) {
    const h = rodaSVG({ ...base, frascos: porTier, ver }), pre = ver === "brasil" ? "Br" : "Cu";
    assert.deepEqual(["S", "A", "B", "C"].map(t => raio(h, `${pre} ${t}`)), [357, 297, 237, 180]);
  }
  assert.deepEqual(pontos(rodaSVG({ ...base, ver: "grade" })), ["Grade S"]);
  const so = rodaSVG({ ...base, ver: "custo" });
  assert.deepEqual(pontos(so), ["Custo A"]); assert.match(so, /r-orb-S/);
  const t = telaRoda({ ...base, ver: "custo" });
  assert.match(t, /data-roda-ver="custo" aria-selected="true">Custo<small>1<\/small>/);
});

test("Camada Bia: aba Coleção aceita “Bia”; lista com selo e filtro próprio; roda e mapa só na opção Bia", async () => {
  const { deLinhasColecao, COLS_COLECAO } = await import("../app/colecao.js");
  const linha = { Ativo: "Sim", Casa: "PdM", Perfume: "Delina", Camada: "Bia", Tier: "B", "Arquétipo": "Rosal", "Concentração": "EDP", Eixo: "F", "Doçura": "2",
    Peso: "3", Td: "N", "Faixa mais quente": "A", "Faixa mais fria": "Fr", "Aptidão": "Lazer 2", "Sprays-base": "3", Chuva: "0" };
  const r = deLinhasColecao([COLS_COLECAO, COLS_COLECAO.map(c => linha[c] ?? "")]);
  assert.deepEqual(r.avisos, []); assert.equal(r.frascos[0].camada, "bia");
  const bia = { ...r.frascos[0] }, todos = [...frascos, bia];
  assert.equal(camadaDe(bia), "bia");
  const ctxB = f => ({ ...ctx(f), frascos: todos });
  assert.match(telaColecao(ctxB({})), /Delina <span class="selo"[^>]*>Bia<\/span>/);
  assert.match(telaColecao(ctxB({})), /fora da grade 1 · Bia 1\)/);
  assert.deepEqual(nomes(telaColecao(ctxB({ camada: "bia" }))), ["Delina"]);
  const { rodaSVG, telaRoda } = await import("../app/roda.js");
  const base = { frascos: todos, arquetipos: [{ nome: "Monge", cor: "#123" }, { nome: "Rosal", cor: "#456" }], gaps: [], verGaps: false, usosPor: new Map() };
  const pontos = h => [...h.matchAll(/data-fr="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(pontos(rodaSVG(base)), ["Custo A", "Grade S"]);   // “Grade e custo” sem a Bia
  assert.deepEqual(pontos(rodaSVG({ ...base, ver: "bia" })), ["Delina"]);
  const t = telaRoda(base);
  assert.match(t, />Grade \+ Custo \+ Brasil</); assert.doesNotMatch(t, /data-roda-ver="brasil"/);   // sem frasco Brasil, sem a opção assert.match(t, />Bia<small>1<\/small></); assert.doesNotMatch(t, /Grade, custo e Bia/);
  const { telaMapa } = await import("../app/mapa.js");
  const mb = telaMapa({ frascos: todos.map(f => ({ ideal: 20, chuva: 0, ...f })), ver: "bia" });
  assert.deepEqual([...mb.matchAll(/data-ficha="([^"]+)"/g)].map(m => m[1]), ["Delina"]);
  assert.match(mb, /data-mapa-ver="bia" aria-selected="true">Bia<small>1<\/small>/);
});

test("Camada Brasil separada no seletor da roda e do mapa: Grade + Custo + Brasil · Grade · Custo · Brasil · Bia", async () => {
  const { rodaSVG, telaRoda } = await import("../app/roda.js");
  const custo = frascos.find(f => f.nome === "Custo A"), br = { ...custo, nome: "Brasil B", brasil: true }, todos = [...frascos, br];
  const base = { frascos: todos, arquetipos: [{ nome: "Monge", cor: "#123" }], gaps: [], verGaps: false, usosPor: new Map() };
  const pontos = h => [...h.matchAll(/data-fr="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(pontos(rodaSVG(base)), ["Brasil B", "Custo A", "Grade S"]);
  assert.deepEqual(pontos(rodaSVG({ ...base, ver: "custo" })), ["Custo A"]);
  assert.deepEqual(pontos(rodaSVG({ ...base, ver: "brasil" })), ["Brasil B"]);
  assert.match(rodaSVG(base), /class="r-fr r-custo r-brasil" data-fr="Brasil B"/);
  const t = telaRoda(base);
  assert.deepEqual([...t.matchAll(/data-roda-ver="(\w+)"/g)].map(m => m[1]), ["tudo", "grade", "custo", "brasil"]);
  assert.match(t, />Custo<small>1<\/small></); assert.match(t, />Brasil<small>1<\/small></);
  const { telaMapa } = await import("../app/mapa.js");
  const mb = telaMapa({ frascos: todos.map(f => ({ ideal: 20, chuva: 0, ...f })), ver: "brasil" });
  assert.deepEqual([...mb.matchAll(/data-ficha="([^"]+)"/g)].map(m => m[1]), ["Brasil B"]);
});

test("Filtros da lista com múltipla escolha: várias camadas e várias casas (ou dentro do campo, e entre campos)", () => {
  assert.deepEqual(nomes(telaColecao(ctx({ camada: ["grade", "custo"] }))), ["Grade S", "Custo A"]);
  assert.deepEqual(nomes(telaColecao(ctx({ casa: ["Casa Grade S", "Casa Bedouin"] }))), ["Grade S", "Bedouin"]);
  assert.deepEqual(nomes(telaColecao(ctx({ camada: ["grade", "custo"], casa: ["Casa Grade S", "Casa Bedouin"] }))), ["Grade S"]);
  assert.deepEqual(nomes(telaColecao(ctx({ camada: [] }))), ["Grade S", "Custo A", "Bedouin"]);   // nada marcado = todas
  const h = telaColecao({ ...ctx({ camada: ["grade", "custo"] }), multiAberto: "col-camada" });
  assert.match(h, /data-multi="col-camada" open>\s*<summary[^>]*>Grade, Custo<\/summary>/);
  assert.match(h, /data-multi-col="camada" value="custo" checked/);
  assert.match(h, /data-multi-limpar="col-camada"/);
  assert.match(h, /data-acao="col-limpar"/);
});
