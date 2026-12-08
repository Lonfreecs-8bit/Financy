<script>
  import { onMount } from 'svelte';
  import { app } from '../state.svelte.js';
  import { THEMES, PINTEREST } from './themes.js';

  let canvas = $state();
  let imageUrl = $state(null);
  let reduced = $state(false);

  const theme = $derived(THEMES.find((t) => t.id === app.settings.bgId) || null);
  const pin = $derived(PINTEREST.find((p) => p.id === app.settings.bgId) || null);
  const custom = $derived(app.backgrounds.find((b) => b.id === app.settings.bgId) || null);
  const animate = $derived(!app.settings.staticBg && !reduced);

  // Accent de l'interface
  $effect(() => {
    const root = document.documentElement;
    if (theme) root.style.setProperty('--accent', theme.accent);
    else if (pin) root.style.setProperty('--accent', pin.accent);
    else if (custom) root.style.setProperty('--accent', custom.accent || '#9DB4FF');
    else root.style.setProperty('--accent', THEMES[0].accent);
  });

  // URL des images (Pinterest ou importée)
  $effect(() => {
    if (pin) { imageUrl = import.meta.env.BASE_URL + pin.src; return; }
    if (custom?.blob) {
      const u = URL.createObjectURL(custom.blob);
      imageUrl = u;
      return () => URL.revokeObjectURL(u);
    }
    imageUrl = null;
  });

  onMount(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    reduced = mq.matches;
    mq.onchange = () => (reduced = mq.matches);
  });

  // Moteur canvas
  $effect(() => {
    if (!canvas || !theme) return;
    const t = theme;
    const ctx = canvas.getContext('2d');
    let raf, last = 0, t0 = performance.now() - Math.random() * 60000;
    const resize = () => {
      canvas.width = Math.ceil(innerWidth / 4);
      canvas.height = Math.ceil(innerHeight / 4);
    };
    resize();
    addEventListener('resize', resize);

    const draw = (time) => {
      const W = canvas.width, H = canvas.height, S = Math.max(W, H);
      const s = (time - t0) / 1000;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = t.base;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      t.blobs.forEach(([color, r, x, y, amp, speed], i) => {
        const px = (x + Math.sin(s * 0.05 * speed + i * 1.7) * amp) * W;
        const py = (y + Math.cos(s * 0.04 * speed + i * 2.3) * amp) * H;
        const rad = r * S * (1 + Math.sin(s * 0.06 * speed + i) * 0.08);
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, color + 'D0');
        g.addColorStop(0.5, color + '50');
        g.addColorStop(1, color + '00');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      });
      if (t.lines) {
        ctx.lineWidth = 0.6;
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          for (let xx = 0; xx <= W; xx += 3) {
            const yy = H * (0.3 + k * 0.1) + Math.sin(xx * 0.04 + s * 0.15 + k * 1.3) * H * 0.08 + Math.sin(xx * 0.013 - s * 0.1 + k) * H * 0.06;
            xx === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
          }
          ctx.strokeStyle = `rgba(107,228,255,${0.18 + 0.1 * Math.sin(s * 0.3 + k)})`;
          ctx.stroke();
        }
      }
      if (t.streaks) {
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 7; k++) {
          ctx.beginPath();
          const off = k * 0.06;
          ctx.moveTo(-0.1 * W, H * (1.0 - off));
          ctx.quadraticCurveTo(W * (0.45 + Math.sin(s * 0.08 + k) * 0.05), H * (0.35 - off), W * 1.1, H * (0.1 + off * 0.5));
          const hue = (k * 50 + s * 6) % 360;
          ctx.strokeStyle = `hsla(${hue},100%,70%,0.35)`;
          ctx.stroke();
        }
      }
    };

    const loop = (time) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || time - last < 33) return;
      last = time;
      draw(time);
    };
    if (animate) raf = requestAnimationFrame(loop);
    else draw(t0 + 20000);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
  });
</script>

<div class="bg" aria-hidden="true">
  {#if theme}
    <canvas bind:this={canvas}></canvas>
  {:else if imageUrl}
    <div class="img" class:drift={animate} style="background-image:url('{imageUrl}')"></div>
  {/if}
  <svg class="grain" xmlns="http://www.w3.org/2000/svg">
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0" /></filter>
    <rect width="100%" height="100%" filter="url(#grain)" />
  </svg>
  <div class="veil"></div>
</div>

<style>
  .bg { position: fixed; inset: 0; z-index: -1; background: #05060a; overflow: hidden; }
  canvas { width: 100%; height: 100%; filter: blur(18px) saturate(1.15); transform: scale(1.08); display: block; }
  .img { position: absolute; inset: -4%; background-size: cover; background-position: center; }
  .drift { animation: drift 60s ease-in-out infinite alternate; }
  @keyframes drift { from { transform: scale(1) translate(0, 0); } to { transform: scale(1.08) translate(-2%, 1.5%); } }
  .grain { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0.09; mix-blend-mode: overlay; pointer-events: none; }
  .veil { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 30%, rgba(3, 4, 10, 0.25), rgba(3, 4, 10, 0.6)); }
</style>
