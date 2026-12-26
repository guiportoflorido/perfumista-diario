import { ehUso, notaNum, ocasiaoCod } from "./estatisticas.js";
import { esc, nf, ROT_OC } from "./util.js";

const pct = x => nf(x * 100) + "%";
const data = (hoje, dias) => new Date(Date.parse(hoje) - dias * 86400000).toISOString().slice(0, 10);
function grupos(itens, chave) {
  const mapa = new Map();
  for (const item of itens) {
    const k = chave(item);
    if (!mapa.has(k)) mapa.set(k, []);
    mapa.get(k).push(item);
  }
  return [...mapa].sort((a, b) => b[1].length - a[1].length);
}

export function perfil({ hist, hoje, frascos }, dias) {
  const ativos = new Map(frascos.map(f => [f.nome, f]));
  const inicio = data(hoje, dias - 1), anterior = data(hoje, dias * 2 - 1);
  const base = hist.filter(r => ehUso(r) && r.data >= anterior && r.data <= hoje && r.perfume);
  const usos = base.filter(r => r.data >= inicio), antes = base.filter(r => r.data < inicio);
  const porNome = grupos(usos, r => r.perfume);
  const porDia = grupos(usos, r => r.data);
  const pares = [];
  for (const [, registros] of porDia) {
    const m = registros.find(r => r.slot === "M"), n = registros.find(r => r.slot === "N");
    if (m && n) pares.push([m.perfume, n.perfume]);
  }
  const arq = r => ativos.get(r.perfume)?.arquetipo;
  const agora = usos.filter(arq), previa = antes.filter(arq);
  const atual = new Map(grupos(agora, arq)), passado = new Map(grupos(previa, arq));
  const variacoes = [...new Set([...atual.keys(), ...passado.keys()])].map(nome => {
    const a = (atual.get(nome)?.length || 0) / (agora.length || 1);
    const b = (passado.get(nome)?.length || 0) / (previa.length || 1);
    return { nome, a, b, delta: a - b };
  }).sort((x,y) => Math.abs(y.delta) - Math.abs(x.delta));
  const avaliados = porNome.map(([nome, lista]) => {
    const notas = lista.map(r => notaNum(r.notaDia)).filter(n => n != null);
    return { nome, notas, media: notas.reduce((s,n) => s+n,0) / (notas.length || 1) };
  }).filter(x => x.notas.length >= 3).sort((a,b) => b.media - a.media || b.notas.length - a.notas.length);
  return { ativos, inicio, usos, porNome, pares, variacoes, avaliados, n: agora.length, m: previa.length };
}

const controle = (campo, valores, valor, unidade) => `<div class="segmentos" role="group" aria-label="${campo === "dias" ? "Período" : "Tamanho da mala"}">${valores.map(v =>
  `<button data-dna="${campo}" data-valor="${v}" aria-pressed="${valor === v}">${v} ${unidade}</button>`).join("")}</div>`;
const trilho = x => `<div class="dna-trilho"><i style="width:${100*x}%"></i></div>`;
const bloco = (titulo, corpo) => `<section class="bloco dna"><h3>${titulo}</h3>${corpo}</section>`;
const nota = s => `<p class="nota">${s}</p>`;

export function telaDNA(ctx, { dias, mala }) {
  const { ativos, inicio, usos, porNome, pares, variacoes, avaliados, n, m } = perfil(ctx, dias);
  const perfume = nome => ativos.has(nome) && ctx.fichas[nome]
    ? `<button class="dna-link" data-ficha="${esc(nome)}">${esc(nome)}</button>` : esc(nome);
  const cab = `<h2>DNA olfativo</h2>${controle("dias", [30,90,180,365], dias, "dias")}
    ${nota(inicio.split("-").reverse().join("/") + " a " + ctx.hoje.split("-").reverse().join("/") + " · Dia, praia e noite, incluindo reaplicações. Esporte fica fora.")}`;
  const classificados = ctx.frascos.filter(f => f.arquetipo);
  const familias = grupos(classificados, f => f.arquetipo);
  const contagem = new Map(grupos(usos, r => ativos.get(r.perfume)?.arquetipo));
  const contraste = familias.map(([nome, fs]) => {
    const peso = fs.length / classificados.length;
    const uso = (contagem.get(nome)?.length || 0) / (n || 1);
    return { nome, fs, peso, uso };
  });
  if (n) contraste.sort((a,b) => Math.abs(b.uso-b.peso) - Math.abs(a.uso-a.peso));
  const estante = familias.length ? bloco(n ? "Estante × pele" : "Retrato da estante",
    nota(n ? `Os maiores contrastes entre a participação na coleção (${classificados.length} frascos) e no diário (${n} usos com arquétipo identificado).` :
      `${classificados.length} frascos ativos em ${familias.length} arquétipos. Abra cada família para explorar os perfumes.`) +
    contraste.slice(0,5).map(({nome, fs, peso, uso}) =>
      `<details><summary>${esc(nome)} · ${pct(peso)}${n ? " → " + pct(uso) : ""}</summary>
      ${nota(fs.length + " na coleção" + (n ? " · " + (contagem.get(nome)?.length || 0) + " usos" : ""))}
      ${fs.map(f => perfume(f.nome)).join(" · ")}</details>`).join("")) : "";
  if (!usos.length) return cab + (ctx.inteligencia || "") + estante + bloco("Sua primeira pista", nota("Sem usos neste período. Experimente uma janela maior ou registre o perfume de hoje.") +
    '<button class="btn" data-dna="registro">Registrar uso</button>');
  const total = usos.length;
  const efetiva = total ** 2 / porNome.reduce((s,[,rs]) => s + rs.length ** 2, 0);
  const faixas = [0,0,0,0,0,0,0];
  for (const [,rs] of porNome) faixas[Math.min(rs.length,7)-1]++;
  const anel = `<div class="dna-anel" style="--p:${efetiva/porNome.length*100}%"><b>${nf(efetiva)}</b><small>de ${porNome.length}</small></div>`;
  const assinatura = `<section class="dna dna-capa">
    <div><span class="edicao">Rotação efetiva</span><h3>${total} aplicações</h3>
    <p>Você usou ${porNome.length} perfumes. A distribuição equivale a alternar ${nf(efetiva)} com a mesma frequência.</p></div>${anel}
    <div class="dna-dist">${faixas.map((v,i) => `<div><strong>${v}</strong><i style="height:${42*v/Math.max(...faixas)}px"></i><small>${i+1}${i===6?"+":""}×</small></div>`).join("")}</div>
    <details><summary>Como ler a rotação</summary>As colunas contam perfumes por número de aplicações. O anel compara a rotação efetiva com o total de perfumes usados. Quanto mais você repete poucos favoritos, menor a rotação. Cálculo: inverso da soma dos quadrados das participações de cada perfume.</details></section>`;

  const selecionados = porNome.filter(([nome]) => ativos.has(nome)).slice(0,mala);
  const dentro = selecionados.flatMap(([,rs]) => rs);
  const ocasioes = rs => new Set(rs.map(r => ocasiaoCod(r.ocasiao)).filter(Boolean));
  const cobertas = ocasioes(dentro), todas = ocasioes(usos);
  const fora = [...todas].filter(o => !cobertas.has(o)).map(o => esc(ROT_OC[o])).join(", ");
  const viagem = bloco("Se a mala só levasse…", controle("mala",[3,5,10],mala,"frascos") +
    `<div class="dna-frase"><b>${pct(dentro.length/total)}</b> dos seus usos</div>${trilho(dentro.length/total)}` +
    nota(`Os ${selecionados.length} mais usados da coleção ativa respondem por ${dentro.length} de ${total} aplicações. ${todas.size ? `Cobrem ${cobertas.size} de ${todas.size} ocasiões registradas.` : ""}`) +
    selecionados.map(([nome,rs]) => `<div class="dna-linha">${perfume(nome)}<b>${rs.length}×</b></div>`).join("") +
    (fora ? nota("Ficariam de fora: " + fora + ".") : ""));

  const mudanca = bloco("Para onde vai seu gosto", nota(`Participação por arquétipo da coleção ativa. Últimos ${dias} dias (${n} usos identificados) contra os ${dias} anteriores (${m}).`) +
    (n >= 5 && m >= 5 ? variacoes.slice(0,5).map(({nome,a,b,delta}) =>
      `<div><div class="dna-linha"><strong>${esc(nome)}</strong><b>${delta>0?"+":""}${nf(delta*100)} p.p.</b></div>
      <div class="dna-mudanca">${pct(b)} → ${pct(a)}${trilho(a)}</div></div>`).join("") :
      nota("A comparação aparece com pelo menos 5 usos identificados em cada período.")));

  const duplas = grupos(pares, p => JSON.stringify(p)).filter(([,rs]) => rs.length > 1);
  const trocas = pares.filter(([a,b]) => a !== b).length;
  const ritual = bloco("Do dia para a noite", pares.length ?
    `<div class="dna-frase"><b>${pct(trocas/pares.length)}</b> de trocas</div>` +
    nota(`Você mudou de perfume em ${trocas} de ${pares.length} dias com os dois registros principais. As duplas abaixo se repetiram na mesma ordem.`) +
    (duplas.slice(0,4).map(([,rs]) => `<div class="dna-par"><div>${perfume(rs[0][0])}</div>→<div>${perfume(rs[0][1])}</div><b>${rs.length}×</b></div>`).join("") ||
      nota("Cada dupla apareceu uma única vez.")) : nota("Registre dia e noite na mesma data para descobrir suas duplas."));
  const notas = bloco("Favoritos na pele", nota("Melhores médias de NotaDia, com pelo menos três avaliações por perfume. Cada ponto representa uma nota de 1 a 5.") +
    (avaliados.slice(0,5).map(({nome,media,notas}) => `<div><div class="dna-linha">${perfume(nome)}<b>${nf(media)} / 5</b></div>
    <div class="dna-notas">${notas.slice(-20).map(x => `<span title="${nf(x)}" style="--nota:${x*20}%"></span>`).join("")}
    <small>${notas.length > 20 ? "20 últimas de " : ""}${notas.length} notas</small></div></div>`).join("") ||
    nota("Avalie o mesmo perfume em três usos para começar a comparar.")));

  return cab + assinatura + (ctx.inteligencia || "") + viagem + estante + mudanca + ritual + notas;
}
