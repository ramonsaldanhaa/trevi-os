// Funil animado da entrada, o mesmo do site da Trevi Recruiter: 100 pontos entram e 1 chega ao fim.
(() => {
  const tela = document.getElementById('funil'), c = tela.getContext('2d'), parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ETAPAS = ['Triagem', 'Dinâmica', 'Entrevista', 'Finalistas'], PASSAM = [34, 12, 4, 1], CICLO = 9.5;
  let w = 0, h = 0, pts = [], inicio = performance.now(), quadro = 0;
  const novos = () => Array.from({ length: 100 }, (_, i) => ({ x: Math.random() * 2 - 1, atraso: Math.random() * 2.2, vel: .85 + Math.random() * .3, lado: Math.random() < .5 ? -1 : 1, fim: PASSAM.filter((p) => i < p).length }));
  const fonte = (t) => { c.font = `600 ${t}px "Instrument Sans", system-ui, sans-serif`; };
  function mede() { const r = tela.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; tela.width = w * d; tela.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); }
  function desenha(t) {
    if (!w || !h) return;
    c.clearRect(0, 0, w, h);
    const topo = 96, base = h - 72, cx = w / 2, meia = (y) => Math.min(w * .42, 330) * (1 - Math.pow(Math.min(1, Math.max(0, (y - topo) / (base - topo))), .8)) + 10;
    const portas = ETAPAS.map((_, i) => topo + (base - topo) * (i + 1) / 5);
    c.strokeStyle = 'rgba(168,213,181,.22)'; c.lineWidth = 1;
    for (const s of [-1, 1]) { c.beginPath(); for (let y = topo; y <= base; y += 4) c.lineTo(cx + s * meia(y), y); c.stroke(); }
    c.textBaseline = 'middle';
    portas.forEach((y, i) => { const m = meia(y); c.setLineDash([3, 5]); c.strokeStyle = 'rgba(168,213,181,.4)'; c.beginPath(); c.moveTo(cx - m, y); c.lineTo(cx + m, y); c.stroke(); c.setLineDash([]); c.fillStyle = '#A8D5B5'; fonte(14); c.textAlign = 'left'; c.fillText(ETAPAS[i], cx + m + 16, y); });
    c.textAlign = 'center'; c.fillStyle = '#F7F8F5'; fonte(16); c.fillText('100 aplicações', cx, topo - 34);
    const k = parado ? CICLO * .34 : t % CICLO, some = k > CICLO - .8 ? (CICLO - k) / .8 : 1; let chegou = false;
    for (const p of pts) {
      const l = (k - p.atraso) * p.vel; if (l < 0) continue;
      const ult = p.fim === 4, para = ult ? base : portas[p.fim]; let y = topo - 20 + l * (base - topo + 20) / 5.2, x = cx + p.x * meia(y) * .9, a = 1;
      if (y >= para) { const o = (y - para) / 40; y = para; if (ult) { x = cx; chegou = true; } else { a = Math.max(0, 1 - o); x = cx + p.x * meia(para) * .9 + p.lado * o * 30; } }
      if (a <= 0) continue;
      c.beginPath(); c.fillStyle = ult ? '#E9A23B' : `rgba(168,213,181,${.85 * a * some})`; c.globalAlpha = ult ? some : 1; c.arc(x, y, ult ? 6 : 3.5, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    fonte(16); c.fillStyle = chegou ? '#E9A23B' : '#A8D5B5'; c.fillText('1 contratação', cx, base + 38);
  }
  function anda(agora) { let t = (agora - inicio) / 1000; if (t > CICLO) { inicio = agora; pts = novos(); t = 0; } desenha(t); quadro = requestAnimationFrame(anda); }
  pts = novos(); mede(); new ResizeObserver(() => { mede(); desenha(parado ? 0 : (performance.now() - inicio) / 1000); }).observe(tela);
  document.fonts?.ready.then(() => { if (parado) desenha(0); });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(quadro); if (!document.hidden && !parado) quadro = requestAnimationFrame(anda); });
  // o primeiro quadro já sai com o funil cheio; a animação segue dele
  if (parado) desenha(0); else { inicio -= 2200; desenha(2.2); quadro = requestAnimationFrame(anda); }
})();
