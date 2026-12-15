// Efeitos decorativos. Os dados e controles já estão prontos antes da animação.
const reduzir = matchMedia("(prefers-reduced-motion: reduce)");
const suave = "cubic-bezier(.2,.8,.24,1)";
const mola = "cubic-bezier(.22,1.45,.42,1)";
const efeitos = new Set();
let observador;
function animar(el, quadros, duration, delay = 0, easing = suave) {
  if (!el?.animate || reduzir.matches) return;
  const a = el.animate(quadros, { duration, delay, easing, fill: "backwards" });
  efeitos.add(a);
  a.onfinish = a.oncancel = () => efeitos.delete(a);
  return a;
}
reduzir.addEventListener("change", () => {
  if (!reduzir.matches) return;
  observador?.disconnect();
  for (const a of efeitos) a.cancel();
});

function faiscas(alvo, quantidade, bruma = false) {
  if (reduzir.matches || !alvo?.animate) return;
  const { left, top, width, height } = alvo.getBoundingClientRect();
  const camada = document.createElement("div");
  camada.className = "faiscas";
  camada.setAttribute("aria-hidden", "true");
  document.body.append(camada);
  for (let i = 0; i < quantidade; i++) {
    const ponto = document.createElement("i");
    const angulo = i * Math.PI * 2 / quantidade;
    const raio = (bruma ? width * .36 : 32) + (i % 3) * 7;
    ponto.style.left = left + width / 2 + "px";
    ponto.style.top = top + height / 2 + "px";
    ponto.textContent = i % 3 ? "•" : "✦";
    camada.append(ponto);
    const x = Math.cos(angulo) * raio, y = Math.sin(angulo) * raio;
    animar(ponto, [
      { transform: `translate(${x*.56}px,${y*.56}px) scale(.3)`, opacity: 0 },
      { opacity: 1, offset: .25 },
      { transform: `translate(${x}px,${y - (bruma ? 24 : 6)}px) scale(1.15) rotate(55deg)`, opacity: 0 }
    ], bruma ? 780 : 490, (i%4)*35, "ease-out");
  }
  setTimeout(() => camada.remove(), 950);
}

export function reagirNota(botao) {
  animar(botao, [{transform:"scale(.84)"}, {transform:"scale(1.15)"}, {transform:"none"}], 340);
  if (botao.dataset.nota === "5") faiscas(botao, 10);
}

function navegar(anterior, atual) {
  if (!atual || anterior === atual) return;
  if (anterior) {
    const a = anterior.getBoundingClientRect(), b = atual.getBoundingClientRect();
    const fundo = document.createElement("span");
    fundo.className = "aba-deslizante";
    atual.append(fundo);
    const efeito = animar(fundo, [{transform:`translateX(${a.left-b.left}px) scaleX(${a.width/b.width})`}, {transform:"none"}], 320);
    if (efeito) efeito.finished.then(() => fundo.remove(), () => fundo.remove());
    else fundo.remove();
  }
  const giro = { hoje: 90, colecao: -22, registrar: 25, dna: 180, mercado: -12, analises: 0, mais: 0 };
  animar(atual.querySelector("svg"), [
    { transform: `translateY(4px) scale(.75) rotate(${giro[atual.dataset.aba] || 0}deg)` },
    { transform: "none" }
  ], 410, 30, mola);
}

function revelar(el) {
  const onda = (seletor, estilo, tempo, passo) => {
    el.querySelectorAll(seletor).forEach((item,i) => {
      animar(item, [estilo, {transform:"none", opacity:1}], tempo, Math.min(i,15)*passo);
    });
  };
  onda(".trilho span, .dna-trilho i", {transform:"scaleX(0)"}, 580, 40);
  onda(".dna-dist i", {transform:"scaleY(0)"}, 520, 55);
  onda(".dna-notas span", {transform:"scale(.15)",opacity:0}, 310, 23);
  onda(".periodo .chip", {transform:"translateY(6px)",opacity:.35}, 270, 32);
  onda(".sem", {transform:"translateY(9px)",opacity:0}, 320, 24);
  onda(".kpi", {transform:"translateY(10px) scale(.93)",opacity:.3}, 430, 70);
  onda(".r-orb", {transform:"rotate(-28deg) scale(.86)",opacity:0}, 680, 65);
  onda(".mp-fr", {transform:"translateY(-12px)",opacity:0}, 420, 12);
  onda(".campos > label", {transform:"translateX(-9px)",opacity:.25}, 320, 35);
  onda(".nota-chips button", {transform:"translateY(7px) scale(.8)"}, 300, 52);
  onda(".tabelao tbody tr:nth-child(-n+8)", {opacity:.1}, 350, 38);
  onda(".dna-anel", {transform:"rotate(-20deg) scale(.78)",opacity:.35}, 540, 0);
  const frasco = el.querySelector(".vitrine");
  if (frasco) {
    animar(frasco, [{transform:"translateY(12px) rotate(-8deg)"}, {transform:"none"}], 670, 40, mola);
    faiscas(frasco, 12, true);
  }
}

// Só observa blocos com efeitos. Digitar ou sincronizar não reinicia a sequência.
export function cena(tela, anterior, entrada, filtro) {
  observador?.disconnect();
  if (entrada) document.querySelectorAll(".faiscas").forEach(el => el.remove());
  if (reduzir.matches || !tela.animate || (!entrada && !filtro)) return;
  navegar(anterior, document.querySelector("#abas [aria-current]"));
  const alvos = new Set();
  const seletor = ".vitrine, .kpis, .barras, .dna, .cal, .periodo, .roda, .mapa-clima, #formRegistro, .tabelao";
  for (const el of tela.querySelectorAll(seletor)) {
    if (filtro === "mala" && !el.querySelector("[data-dna=mala]")) continue;
    alvos.add(el.closest(".capa") || el);
  }
  if (!("IntersectionObserver" in window)) return;
  observador = new IntersectionObserver((entradas, obs) => {
    for (const {target, isIntersecting} of entradas) {
      if (!isIntersecting || !target.isConnected || obs !== observador) continue;
      obs.unobserve(target);
      revelar(target);
    }
  });
  for (const el of alvos) observador.observe(el);
}
