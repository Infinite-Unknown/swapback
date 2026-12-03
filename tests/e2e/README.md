# Browser checks and the UI contract

Each file in this folder is one browser check. Run one with `node tests/e2e/<name>.mjs`, or all with `npm run test:e2e`.
A check starts the Vite dev server on port 5199 (core-flow builds and uses `vite preview` on 5198) and drives headless Chromium.

The checks find elements by the `data-testid` values and class names below. Components must render exactly these.

## Every screen

```html
<header class="topbar">
  <div class="topbar-inner">
    <h1 class="wordmark">Swapback</h1>
    <nav class="tabs">
      <a class="tab" data-testid="tab-redact" href="#/redact" aria-current="page">Redact</a>
      <a class="tab" data-testid="tab-restore" href="#/restore">Restore</a>
      <a class="tab" data-testid="tab-benchmark" href="#/benchmark">Benchmark</a>
      <a class="tab" data-testid="tab-how" href="#/how">How it works</a>
    </nav>
    <span class="badge" data-testid="model-badge" data-status="loading|ready|failed">...</span>
  </div>
  <div class="progress" data-testid="model-progress"><div class="progress-bar" style="transform: scaleX(0.42)"></div></div>
</header>
<main class="page">
  <section class="panel" data-testid="panel" data-route="redact|restore|benchmark|how"> ...screen... </section>
</main>
```

- Only the current tab has `aria-current="page"`.
- Badge text: loading = `Loading model 42%`, ready = `Runs on this device` (after a `<span class="badge-dot"></span>`), failed = `Validators only`.
- The progress element is always rendered. Its bar is `transform: scaleX(progress / 100)`.
- Buttons: `<button class="btn btn-primary">` or `<button class="btn btn-secondary">`.
- Banner: `<div class="banner banner-warning" data-testid="banner" data-kind="warning">text</div>` (kinds: `warning`, `danger`).
- Toast: `<div class="toast" data-testid="toast" role="status">Copied</div>`, shown for 1600 ms after a copy.

## Redact (`#/redact`)

```html
<div class="panes">
  <div class="pane">
    <div class="pane-header"><h2>Your text</h2><button class="btn btn-secondary" data-testid="btn-load-sample">Load sample</button></div>
    <div class="pane-body">
      <textarea class="text-input" data-testid="input-text" placeholder="Paste an email, a log or a contract. Nothing leaves this page."></textarea>
      <p class="input-error" data-testid="input-error">Text is over 50,000 characters. Split it and redact in parts.</p>  <!-- only when too long -->
    </div>
    <div class="pane-footer">
      <button class="btn btn-primary" data-testid="btn-redact">Redact</button>   <!-- "Redacting..." while running -->
      <button class="btn btn-secondary" data-testid="btn-clear">Clear</button>
      <span class="char-count" data-testid="char-count">1,284 chars</span>
    </div>
  </div>
  <div class="pane">
    <div class="pane-header"><h2>Safe to send</h2><button class="btn btn-secondary" data-testid="btn-copy-redacted">Copy redacted</button></div>
    <div class="pane-body">
      <div class="text-output" data-testid="output">
        Hi <span class="chip" data-testid="chip" data-placeholder="[PERSON_1]" data-type="PERSON" style="--i: 0">[PERSON_1]</span>, ...
      </div>
    </div>
    <div class="pane-footer"><span data-testid="replaced-count">9 items replaced</span></div>
  </div>
</div>
<section class="findings" data-testid="findings">
  <h2 data-testid="findings-title">Findings (9)</h2>
  <ul class="findings-list">
    <li class="finding-row" data-testid="finding-row" data-type="PERSON" data-value="Priya Raman" data-source="model" data-kept="false">
      <input type="checkbox" checked aria-label="Redact Priya Raman" />
      <span class="finding-type">PERSON</span>
      <span class="finding-value">Priya Raman</span>
      <span class="finding-source">model 0.98</span>            <!-- validator rows: "validator (luhn)" -->
      <span class="chip chip-static">[PERSON_1]</span>           <!-- kept rows: <span class="finding-kept">kept</span> -->
    </li>
  </ul>
</section>
```

- Empty output: `<p class="empty">Redacted text appears here.</p>` inside `[data-testid=output]`.
- While redacting: three `<div class="skeleton"></div>` inside `[data-testid=output]`.
- Only chips in the output carry `data-testid="chip"`. The chips in the findings list do not.

## Restore (`#/restore`)

```html
<div class="panes">
  <div class="pane">
    <div class="pane-header"><h2>Paste the reply</h2><button class="btn btn-secondary" data-testid="btn-load-sample-reply">Load sample reply</button></div>
    <div class="pane-body">
      <textarea class="text-input" data-testid="reply-text"></textarea>
      <p class="note" data-testid="sample-reply-note">Sample reply written for this demo. It was not produced by any assistant.</p>  <!-- after Load sample reply -->
    </div>
    <div class="pane-footer">
      <button class="btn btn-primary" data-testid="btn-restore">Restore</button>
      <button class="btn btn-secondary" data-testid="btn-clear-reply">Clear</button>
      <span data-testid="mapping-count">Mapping: 9 items</span>
    </div>
  </div>
  <div class="pane">
    <div class="pane-header"><h2>Restored</h2><button class="btn btn-secondary" data-testid="btn-copy-restored">Copy restored</button></div>
    <div class="pane-body">
      <div class="text-output" data-testid="restored-output">
        Dear <mark class="restored" data-testid="restored" data-placeholder="[PERSON_1]" style="--i: 0">Priya Raman</mark>, ...
        <span class="chip chip-unknown" data-testid="unknown" title="Not in this session's mapping">[PERSON_9]</span>
      </div>
    </div>
    <div class="pane-footer"><span data-testid="restore-summary">7 restored, 1 unknown</span></div>
  </div>
</div>
```

## Benchmark (`#/benchmark`)

```html
<div class="section-head"><h3>Benchmark</h3><button class="btn btn-primary" data-testid="btn-run-benchmark">Run benchmark</button></div>
<p class="caption" data-testid="bench-caption">Synthetic test set written for this project: 30 samples, 140 labelled items. Runs in your browser.</p>
<p class="small" data-testid="bench-progress">Sample 12 of 30</p>             <!-- once a run has started -->
<table class="bench-table" data-testid="bench-table">
  <thead><tr><th>Type</th><th>Model P / R / F1</th><th>Validators P / R / F1</th><th>Combined P / R / F1</th></tr></thead>
  <tbody>
    <tr data-type="PERSON"><td>PERSON</td><td data-mode="model">0.91 / 0.88 / 0.89</td><td data-mode="validators">0.00 / 0.00 / 0.00</td><td data-mode="combined">0.91 / 0.88 / 0.89</td></tr>
    <tr data-type="ALL">...</tr>
  </tbody>
</table>
<p class="empty" data-testid="bench-empty">Press Run benchmark to score all three modes on 30 samples.</p>   <!-- before the first run -->
<p class="small" data-testid="bench-speed">Speed: 3.10 ms per 1,000 characters (combined), measured on this device.</p>
```

## How it works (`#/how`)

```html
<h3>How it works</h3>
<ol class="pipeline">
  <li class="pipeline-step" data-testid="pipeline-step"><h4>Detect (model + validators)</h4><p>...</p></li>
  <li class="pipeline-step" data-testid="pipeline-step"><h4>Merge overlaps</h4><p>...</p></li>
  <li class="pipeline-step" data-testid="pipeline-step"><h4>Swap in placeholders</h4><p>...</p></li>
  <li class="pipeline-step" data-testid="pipeline-step"><h4>Swap back</h4><p>...</p></li>
</ol>
<button class="btn btn-primary" data-testid="btn-try-sample">Try the sample</button>
<p class="credit" data-testid="credit">...</p>
```
