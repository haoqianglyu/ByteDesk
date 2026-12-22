import { importFresh } from '../lib/chunkReload';
import type { SolarScene } from '../lib/solarScene';

const running = new Set<() => void>();
for (const root of document.querySelectorAll<HTMLElement>('[data-scene]')) {
  const host = root.querySelector<HTMLElement>('[data-canvas]')!;
  const stage = root.querySelector<HTMLElement>('.scene-stage')!;
  const run = root.querySelector<HTMLButtonElement>('[data-run]')!;
  const full = root.querySelector<HTMLButtonElement>('[data-fullscreen]')!;
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const title = root.querySelector('h3')!.textContent;
  let scene: SolarScene | undefined, paused = false, visible = true, loading = false;
  let controller = new AbortController();
  const label = (text: string) => { run.textContent = text; run.setAttribute('aria-label', `${text} · ${title}`); };
  const sync = () => scene?.setState(paused, !visible, true);
  const pause = () => { if (paused || !(scene || loading)) return; paused = true; if (scene) label(run.dataset.resumeLabel!); sync(); };
  running.add(pause);
  new IntersectionObserver(([entry]) => { visible = entry!.isIntersecting; sync(); }).observe(stage);

  function fail() {
    controller.abort(); controller = new AbortController();
    scene?.dispose(); scene = undefined; paused = false;
    root.classList.remove('live'); full.hidden = true; run.hidden = false;
    label(run.dataset.runLabel!); status.textContent = status.dataset.failed!;
  }
  function onState(state: string) {
    if (state === 'fallback') { queueMicrotask(fail); return; }
    // With reduced motion the scene draws one still frame and never moves; say so instead of offering a dead button.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    run.hidden = still && Boolean(scene);
    status.textContent = still ? status.dataset.reduced! : '';
  }
  run.addEventListener('click', async () => {
    if (loading) return;
    // Two scenes at once would only fight over the graphics chip.
    for (const other of running) if (other !== pause) other();
    if (scene) { paused = !paused; label(paused ? run.dataset.resumeLabel! : run.dataset.pauseLabel!); sync(); return; }
    loading = true; paused = false; status.textContent = status.dataset.loading!;
    try {
      scene = root.dataset.scene === 'solar'
        ? (await importFresh(() => import('../lib/solarScene'))).createSolarScene(host, onState)
        : await (await importFresh(() => import('../lib/earthScene'))).createEarthScene(host, onState, controller.signal);
      label(paused ? run.dataset.resumeLabel! : run.dataset.pauseLabel!); onState('running'); sync();
      root.classList.add('live');
      full.hidden = !stage.requestFullscreen;
    } catch (error) { console.error('Scene failed to start', error); fail(); }
    finally { loading = false; }
  });
  full.addEventListener('click', () => { stage.requestFullscreen().catch(() => {}); });
}
