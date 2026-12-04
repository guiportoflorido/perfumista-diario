// nomes.js — nomes de frascos trocados na planilha em 3/dez/2026 (Coleção, Diário, Duelos, Tiers, Mercado e Fotos passaram
// ao nome completo do Mercado). Os dados da cadeia (data/*.json, spec, motor e testes de paridade) seguem com o nome antigo:
// o app traduz ao carregar e compara pelos dois nomes onde há regra fixa por nome (overrides e tetos do v60).
export const RENOMEADOS = {
  "Anelo": "Anelo (Odus)",
  "Apotecário": "Apotecário (Vintage)",
  "Bleu de Chanel": "Bleu de Chanel EDP",
  "Blonde Amber": "Blonde Amber (XXI Art Deco)",
  "Blue Talisman": "Blue Talisman EDP",
  "Brompton": "Brompton Immortals Extrait",
  "Crab Apple Blossom": "Crab Apple Blossom (Crown)",
  "Gris Charnel": "Gris Charnel Extrait",
  "Lucius": "Lucius (regular)",
  "Oud Satin Mood": "Oud Satin Mood Extrait",
  "Oudós Lux Solis": "Oudous Lux Solis",
  "Radical Rose": "Radical Rose Extrait",
  "Terre d'Hermès": "Terre d'Hermès Parfum",
  "Town & Country": "Town & Country (Crown)",
  "Tygar Extrait": "Le Gemme Tygar Extrait",
  "Sky": "Shiyaaka Sky",
  "Supremacy CE": "Supremacy Collector's Edition",
  "Symphony (Extraits)": "Symphony",
  "Musamam Black": "Musamam Black Intense",
};
const ANTIGOS = Object.fromEntries(Object.entries(RENOMEADOS).map(([a, n]) => [n, a]));

/** Nome de hoje (aceita o antigo). */
export const nomeAtual = n => RENOMEADOS[n] || n;
/** Nome que a cadeia usa (aceita o novo). */
export const nomeAntigo = n => ANTIGOS[n] || n;
/** Mesmo frasco, com nome antigo ou novo de qualquer lado. */
export const mesmoNome = (a, b) => Boolean(a) && Boolean(b) && nomeAtual(a) === nomeAtual(b);

/** Playbook no formato de data/playbook.json com os nomes de hoje (seguro, jogada, também). */
export function renomearPlaybook(pb) {
  if (!pb?.grade) return pb;
  const grade = Object.fromEntries(Object.entries(pb.grade).map(([fx, g]) => [fx, { ...g,
    celulas: Object.fromEntries(Object.entries(g.celulas || {}).map(([oc, c]) => [oc, { ...c,
      seguro: nomeAtual(c.seguro), jogada: nomeAtual(c.jogada), tambem: (c.tambem || []).map(nomeAtual) }])) }]));
  return { ...pb, grade };
}
/** Lista de frascos (data/frascos.json) com os nomes de hoje. */
export const renomearFrascos = l => (l || []).map(f => (RENOMEADOS[f.nome] ? { ...f, nome: nomeAtual(f.nome) } : f));
/** Fichas por nome (data/fichas.json) com os nomes de hoje. */
export const renomearFichas = o => Object.fromEntries(Object.entries(o || {}).map(([n, f]) => [nomeAtual(n), f]));
