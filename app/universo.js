import { esc } from "./util.js";
import { ehUso, notaNum } from "./estatisticas.js";
import { catalogo, materiais, similar } from "./afinidade.js";

export function universo(ctx, mercado, candidato) {
  const lista = catalogo(ctx, mercado);
  if (candidato) lista.unshift({ ...candidato, notasSet: materiais(candidato), novo: true });
  if (!lista.length) return '<p class="nota">Adicione perfumes à coleção para começar.</p>';
  const arqs = ctx.arquetipos.map((a) => a.nome);
  const vazio = arqs.filter((a) => !lista.some((f) => !f.novo && f.arquetipo === a));
  const pontos = lista.map((f, i) => {
    const k = arqs.indexOf(f.arquetipo),
      j = k < 0 ? arqs.length : k;
    const a = j * 2.39996,
      y = 1 - (2 * (j + 0.5)) / (arqs.length + 1),
      r = Math.sqrt(1 - y * y);
    const registros = ctx.hist.filter((h) => ehUso(h) && h.perfume === f.nome);
    const notas = registros.map((h) => notaNum(h.notaDia)).filter((n) => n != null);
    const favoritos = notas.length
      ? notas.reduce((x, y) => x + y, 0) / notas.length
      : { S: 5, A: 4, B: 3, C: 2 }[f.tier] || 2;
    return {
      f,
      i,
      cor: ctx.arquetipos[k]?.cor || "#9baea5",
      usos: registros.length,
      luz: favoritos,
      pos: [r * Math.cos(a), y, r * Math.sin(a)],
    };
  });
  // Aproxima os vizinhos no espaço do arquétipo e separa pontos coincidentes.
  for (const p of pontos) {
    const grupo = pontos.filter((q) => q.f.arquetipo === p.f.arquetipo);
    const centro = grupo[0].f;
    const ordem = grupo.sort((a, b) => similar(b.f, centro) - similar(a.f, centro));
    const i = ordem.indexOf(p),
      d = 0.087 * Math.sqrt(i);
    p.pos = p.pos.map((v, k) => v + d * Math.cos(2.4 * i + 2.1 * k));
  }
  // Ajusta distâncias dentro de cada família, preservando a esfera e o centro do grupo.
  const ligacoes = [];
  for (const a of pontos)
    for (const b of pontos.slice(a.i + 1)) {
      if (a.f.arquetipo !== b.f.arquetipo) continue;
      ligacoes.push([a, b, 0.08 + 0.38 * (1 - similar(a.f, b.f))]);
    }
  for (let i = 0; i < 16; i++)
    for (const [a, b, ideal] of ligacoes) {
      const vetor = a.pos.map((v, k) => v - b.pos[k]),
        d = Math.hypot(...vetor) || 0.001;
      vetor.forEach((v, k) => {
        const passo = (0.045 * (ideal - d) * v) / d;
        a.pos[k] += passo;
        b.pos[k] -= passo;
      });
    }
  return {
    pontos, ligacoes,
    html: `<section class="cosmos"><div class="edicao">Universo olfativo · 3D</div>
    <div class="cosmo-campo"><canvas aria-label="Universo de perfumes. Arraste para girar ou selecione um nome abaixo."></canvas>
    <div class="cosmo-controles"><button data-zoom="-1" aria-label="Afastar">−</button><button data-zoom="1" aria-label="Aproximar">+</button><button data-girar aria-pressed="false">Girar</button></div></div>
    <select aria-label="Explorar perfume">${pontos.map((p) => `<option value="${p.i}">${p.f.novo ? "✦ " : ""}${esc(p.f.nome)} · ${esc(p.f.casa)}</option>`).join("")}</select>
    <div class="astro"></div>
    ${candidato ? "<button data-voltar-bb>Voltar à simulação</button>" : ""}
    <details><summary>Como explorar</summary>Arraste para girar, use + e − ou toque num planeta. Cores e grupos representam arquétipos. O tamanho acompanha os usos e o brilho vem da média de notas ou do tier. A posição é aproximada. As linhas unem os três vizinhos mais parecidos por notas e arquétipo.
    <p>Arquétipos ausentes da coleção ativa · ${esc(vazio.join(", ") || "nenhum")}</p></details></section>`,
  };
}

export function montarUniverso(box, { pontos, ligacoes }) {
  const cv = box.querySelector("canvas"),
    c = cv.getContext("2d"),
    select = box.querySelector("select");
  let yaw = 0,
    pitch = 0,
    zoom = 1,
    selecionado,
    perto = [],
    dedo,
    girando = false,
    frame;
  function desenhar() {
    const w = cv.clientWidth,
      h = cv.clientHeight,
      dpr = Math.min(devicePixelRatio, 2);
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#fff5";
    for (let j = 1; j <= 125; j++)
      c.fillRect((j * j * 13.19) % w, (j * j * 31.71 + j * 137.21) % h, j % 3 ? 1.2 : 2, 1.2);
    for (const p of pontos) {
      const [x, y, z] = p.pos,
        a = x * Math.cos(yaw) - z * Math.sin(yaw),
        b = x * Math.sin(yaw) + z * Math.cos(yaw);
      p.z = b * Math.cos(pitch) + y * Math.sin(pitch);
      const s = 3.6 / (4 - p.z);
      const escala = Math.min(w, h) * 0.365 * zoom * s;
      p.x = w / 2 + a * escala;
      p.y = h / 2 + (y * Math.cos(pitch) - b * Math.sin(pitch)) * escala;
      p.r = (p.f.novo ? 10 : 4 + Math.min(7, Math.sqrt(p.usos))) * s * Math.sqrt(zoom);
    }
    c.strokeStyle = "#9dd5dc25";
    c.lineWidth = 0.8;
    for (const [a, b] of ligacoes) {
      if (Math.hypot(a.x - b.x, a.y - b.y) > 30 * zoom) continue;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
    c.strokeStyle = "#ffe2a8ce";
    c.setLineDash([3, 4]);
    for (const p of perto) {
      c.beginPath();
      c.moveTo(selecionado.x, selecionado.y);
      c.lineTo(p.x, p.y);
      c.stroke();
    }
    c.setLineDash([]);
    for (const p of [...pontos].sort((a, b) => a.z - b.z)) {
      c.globalAlpha = Math.min(1, 0.7 + p.z * 0.22);
      c.shadowColor = p.cor;
      c.shadowBlur = p.luz * 2.6;
      const g = c.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.35, 0, p.x, p.y, p.r);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.48, p.cor);
      g.addColorStop(1, "#183044");
      c.fillStyle = g;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    c.shadowBlur = 0;
    if (selecionado.f.arquetipo) {
      c.font = "600 12px system-ui";
      c.textAlign = "center";
      c.fillStyle = "#fff2d9";
      c.shadowBlur = 6;
      c.shadowColor = "#000";
      c.fillText(selecionado.f.arquetipo, selecionado.x, selecionado.y - selecionado.r - 12);
      c.shadowBlur = 0;
    }
    c.strokeStyle = "#ffe4a6";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(selecionado.x, selecionado.y, selecionado.r + 5, 0, Math.PI * 2);
    c.stroke();
  }
  function escolher(p, centralizar = true) {
    selecionado = p;
    select.value = p.i;
    if (centralizar) {
      const [x, y, z] = p.pos;
      yaw = Math.atan2(x, z);
      pitch = Math.atan2(y, Math.hypot(x, z));
    }
    perto = pontos
      .filter((q) => q !== p && similar(p.f, q.f) > 0)
      .sort((a, b) => similar(p.f, b.f) - similar(p.f, a.f))
      .slice(0, 3);
    box.querySelector(".astro").innerHTML = `<h2>${esc(p.f.nome)}</h2>
    ${esc(p.f.arquetipo || "Sem arquétipo")} · ${p.f.novo ? "Simulação" : p.usos + " usos"}
    <div>${perto.map((q) => `<button data-vizinho="${q.i}">${esc(q.f.nome)} · ${Math.round(100 * similar(p.f, q.f))}%</button>`).join("")}</div>
    ${p.f.novo ? "" : '<button data-ficha="' + esc(p.f.nome) + '">Abrir ficha</button>'}`;
    desenhar();
  }
  function giro(on) {
    girando = on;
    cancelAnimationFrame(frame);
    const botao = box.querySelector("[data-girar]");
    botao.textContent = on ? "Pausar" : "Girar";
    botao.setAttribute("aria-pressed", String(on));
    function passo() {
      if (!box.isConnected || !girando) return;
      yaw += 0.004;
      desenhar();
      frame = requestAnimationFrame(passo);
    }
    if (on) passo();
  }
  select.onchange = () => {
    giro(false);
    escolher(pontos[+select.value]);
  };
  box.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.zoom) {
      zoom = Math.min(2.6, Math.max(0.6, zoom + Number(b.dataset.zoom) * 0.25));
      desenhar();
    }
    if (b.hasAttribute("data-girar")) giro(!girando);
    if (b.dataset.vizinho) {
      giro(false);
      escolher(pontos[+b.dataset.vizinho]);
    }
  };
  cv.onpointerdown = (e) => {
    giro(false);
    dedo = { x: e.clientX, y: e.clientY, yaw, pitch };
    cv.setPointerCapture(e.pointerId);
  };
  cv.onpointermove = (e) => {
    if (!dedo) return;
    yaw = dedo.yaw + (e.clientX - dedo.x) * 0.012;
    pitch = dedo.pitch - (e.clientY - dedo.y) * 0.012;
    desenhar();
  };
  cv.onpointerup = (e) => {
    if (!dedo) return;
    const rect = cv.getBoundingClientRect();
    const dist = (p) => Math.hypot(e.clientX - rect.left - p.x, e.clientY - rect.top - p.y);
    if (Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) < 6) {
      const p = [...pontos].sort((a, b) => dist(a) - dist(b))[0];
      if (dist(p) < p.r + 12) escolher(p);
    }
    dedo = null;
  };
  cv.onpointercancel = () => {
    dedo = null;
  };
  escolher(pontos[0]);
  const resize = new ResizeObserver(desenhar);
  resize.observe(cv);
  return () => {
    resize.disconnect();
    cancelAnimationFrame(frame);
  };
}
