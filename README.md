# Swapback

Strip private details out of text before it goes to a cloud chat assistant, then swap them back into the answer. Everything runs in your browser tab. Your text is never uploaded.

**Live demo:** https://infinite-unknown.github.io/swapback/

![Redacted thread with findings list](assets/screenshots/03-redact-result.png)

## The problem

People paste customer emails, logs and contracts into chat assistants at work. Those pastes carry names, phone numbers, card numbers, IBANs and API keys. Swapback replaces each one with a typed placeholder such as `[PERSON_1]` or `[CARD_1]`, lets you send the safe text anywhere, and puts the real values back into the reply.

## How to use it

1. Open the site. A 28.7 MB open model downloads once and is cached by the browser. The badge then reads "Runs on this device".
2. Paste text (or press "Load sample") and press **Redact**. Every detected item becomes a placeholder. The same value always gets the same placeholder.
3. Review the findings list: type, value, which detector found it (model or validator) and its confidence. Untick a false positive to keep that value as it is. Press **Copy redacted**.
4. Send the redacted text to any assistant. Paste its reply into **Restore**. Placeholders come back as the real values, including ones the assistant rewrote ("Person 2", `PERSON_1` without brackets). Placeholders that are not in this session are flagged in red.
5. **Benchmark** runs the detectors against a bundled labelled test set, live in your browser.

The mapping from placeholders to real values lives in memory for the open tab only. It is not saved and not sent anywhere.

## Privacy: what is and is not downloaded

- The model file is downloaded once from huggingface.co (the model's own hosting) and cached by the browser. That is the only network request the app makes for its work.
- Your text never leaves the device. There is no backend, no API key, no analytics and no call to any AI service. You copy and paste between Swapback and your assistant yourself.
- The ONNX Runtime WebAssembly files are served from this site (copied into `public/ort` at build time), not from a third-party CDN.

## Architecture

```
text --> chunker (800 chars) --> Web Worker: token classifier (ONNX, WASM)
                                      |
                                      v
                              token-to-character aligner
                                      |
 validators (regex + checksums) ------+--> span merger --> repeat pass --> pseudonymizer --> redacted text + findings
                                                                                  |
 assistant reply --> tolerant restorer <------------------ session mapping -------+
```

| Module | File | What it does |
|---|---|---|
| Chunker | `src/core/chunk.ts` | Splits long input at newlines, sentence ends or spaces so each piece stays inside the model's 512-token window |
| Model client and worker | `src/model/client.ts`, `src/model/model.worker.ts`, `src/model/classifier.ts` | Loads the token-classification pipeline in a Web Worker so the page stays responsive; reports download progress |
| Aligner | `src/core/align.ts` | Turns word-piece tokens and their labels into character spans of the original text |
| Validators | `src/core/validators.ts` | Email, card numbers (Luhn checksum), IBAN (mod-97 checksum), IPv4, phone numbers, secret keys by known prefix (`sk_live_`, `AKIA`, `ghp_`, `xox`, `AIza`, private-key blocks) |
| Merger | `src/core/merge.ts` | Resolves overlaps: a validator span always wins; among model spans the higher score wins |
| Detect orchestrator | `src/core/detect.ts` | Runs chunker, model, validators and merger; a repeat pass marks other occurrences of a found value; falls back to validators only if the model errors |
| Session | `src/core/session.ts` | Pseudonymizer: one placeholder per distinct value; links a lone first or last name to the one full name it belongs to |
| Restorer | `src/core/restore.ts` | Matches `[PERSON_1]`, `Person 1`, `PERSON_1` and similar, restores known values, flags unknown ones |
| Benchmark | `src/bench/` | Labelled dataset, precision / recall / F1 per type, timing |
| Screens | `src/screens/`, `src/components/`, `src/state/` | Redact, Restore, Benchmark and How it works |

Error handling and failure states: if the model cannot be downloaded or loaded, the badge reads "Validators only", a banner explains it and offers Retry, and redaction keeps working with the validators. Empty, loading and long-input states are covered by browser checks.

## Benchmark method

The Benchmark tab runs three modes over the same test set and reports precision, recall and F1 per entity type: model only, validators only, and combined (the app's real pipeline).

- **The test set is synthetic.** It is 47 short samples with 129 labelled items, written for this project. Every name, number and key is made up. The screen says so. It is a smoke test of the pipeline, not a claim about accuracy on real-world data.
- A prediction counts as correct when it overlaps a labelled item of the same type.
- Overall F1 on this set: model alone 0.84, validators alone 0.55, combined 0.97. The two detectors fail in different places (the model misses card numbers, IBANs and keys; validators cannot find names, places or organisations), which is the reason for the hybrid design.
- Speed is measured on your own device and shown as milliseconds per 1,000 characters (about 180 ms in the recorded demo run, on a laptop in headless Chromium). Numbers vary by device.

![Benchmark result](assets/screenshots/06-benchmark-result.png)

## Run it

Needs Node 20 or newer.

```
npm ci
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (relative paths, works on any host or sub-path)
npm run preview    # serve the production build locally
```

The build is a plain static site. Deploy `dist/` to any static host.

## Tests

```
npm test           # 11 unit test files, 53 tests (chunker, aligner, validators, merger, session, restorer, detect, dataset, benchmark, real model)
npm run test:e2e   # browser checks with Playwright (needs `npx playwright install chromium` once)
npm run typecheck
npm run lint
```

The first unit-test run downloads the model once into the Transformers.js cache.

## Credits and third-party components

- **Model:** [`onnx-community/bert-small-pii-detection-ONNX`](https://huggingface.co/onnx-community/bert-small-pii-detection-ONNX), Apache-2.0, hosted on huggingface.co, used as the 8-bit quantised ONNX file.
- **[Transformers.js](https://github.com/huggingface/transformers.js)** (`@huggingface/transformers`, Apache-2.0) and **ONNX Runtime Web** (MIT, bundled with Transformers.js): run the model in the browser.
- **[React](https://react.dev)** (MIT) for the interface.
- **[Vite](https://vite.dev)** (MIT) and **TypeScript** (Apache-2.0) for the build.
- **[IBM Plex Sans and IBM Plex Mono](https://github.com/IBM/plex)** via Fontsource (SIL Open Font License 1.1).
- Test tooling: Vitest (MIT), Playwright (Apache-2.0), oxlint (MIT).

All application code, the benchmark dataset and the sample texts were written for this project.

## Limits

- Text only. No files, images or PDFs.
- Detection is not perfect. Review the findings before sending anything sensitive; the untick control is there for false positives, and misses are possible.
- English-language model. Other languages will be weaker.
- No browser extension and no automatic send: copy and paste is the interface by design.
- The mapping is not kept across reloads.
