// momentos.js — o dia em cartões na aba Registrar: treino, dia, praia e noite, cada um com o que foi usado ou vazio.
// Funções puras (sem DOM): o main.js desenha e trata os toques.
import { slotBase } from "./util.js";

/** Ordem em que o dia acontece na tela. Só E, M e N aparecem vazios; Praia e 2ª aplicação entram pelos botões do rodapé. */
export const ORDEM_MOMENTOS = ["E", "M", "M2", "P", "N", "N2"];
const FIXOS = ["E", "M", "N"];

/** Cartões e botões de um dia. cartoes: [{slot, reg | null}] (mais de um registro no mesmo slot = um cartão cada);
 *  extras: slots que dá para acrescentar (2ª aplicação só depois da 1ª). */
export function momentosDoDia(hist, data) {
  const regs = hist.filter(r => r.data === data), tem = s => regs.some(r => r.slot === s);
  const cartoes = ORDEM_MOMENTOS.flatMap(slot => {
    const doSlot = regs.filter(r => r.slot === slot);
    return doSlot.length ? doSlot.map(reg => ({ slot, reg })) : FIXOS.includes(slot) ? [{ slot, reg: null }] : [];
  });
  const extras = [tem("M") && !tem("M2") && "M2", !tem("P") && "P", tem("N") && !tem("N2") && "N2"].filter(Boolean);
  return { cartoes, extras };
}

/** Os últimos perfumes diferentes usados neste momento (2ª aplicação junta com o período), do mais recente ao mais antigo. */
export function recentesDoMomento(hist, slot, n = 6) {
  const nomes = new Set();
  for (const r of [...hist].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0))) {
    if (slotBase(r.slot) !== slotBase(slot) || !r.perfume) continue;
    nomes.add(r.perfume);
    if (nomes.size === n) break;
  }
  return [...nomes];
}

/** Soma n dias a uma data AAAA-MM-DD. */
export function somarDias(data, n) {
  const d = new Date(data + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
