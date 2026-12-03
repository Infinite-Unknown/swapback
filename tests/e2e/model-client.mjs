import { run, check, HF } from './helpers.mjs';

run('model-client', ['src/model/model.worker.ts', 'src/model/client.ts'], async ({ browser, page, url }) => {
  // a page without the app, so nothing else starts the model first
  await page.goto(url + 'tests/e2e/blank.html');
  const r = await page.evaluate(async () => {
    const m = await import('/src/model/client.ts');
    const c = m.modelClient;
    const statuses = [];
    c.subscribe((s) => statuses.push(s.status));
    c.load();
    c.load(); // a second call while loading must do nothing
    await new Promise((res, rej) => {
      const t = setInterval(() => {
        if (c.status === 'ready') { clearInterval(t); res(); }
        if (c.status === 'failed') { clearInterval(t); rej(new Error(c.error)); }
      }, 200);
    });
    const toks = await c.classify('Hi, this is Daniel Okafor.');
    return { statuses, progress: c.progress, toks };
  });
  check(r.statuses.includes('loading'), 'status passed through loading');
  check(r.statuses[r.statuses.length - 1] === 'ready', 'status ended at ready');
  check(r.progress === 100, 'progress is 100 when ready');
  check(r.toks.some((t) => t.word === 'daniel' && t.entity === 'B-PERSON'), 'worker classify tags daniel as B-PERSON');

  // With the model host blocked the client must fail cleanly.
  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await p2.route(HF, (route) => route.abort());
  await p2.goto(url + 'tests/e2e/blank.html');
  const f = await p2.evaluate(async () => {
    const m = await import('/src/model/client.ts');
    const c = m.modelClient;
    c.load();
    await new Promise((res) => {
      const t = setInterval(() => { if (c.status !== 'loading') { clearInterval(t); res(); } }, 200);
    });
    let rejected = false;
    try { await c.classify('x'); } catch { rejected = true; }
    return { status: c.status, error: c.error, rejected };
  });
  check(f.status === 'failed', 'status is failed when the model host is blocked');
  check(typeof f.error === 'string' && f.error.length > 0, 'failed state carries an error message');
  check(f.rejected, 'classify rejects when the model is not ready');
});
