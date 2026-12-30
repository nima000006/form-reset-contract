# Form Reset Contract / قرارداد بازنشانی فرم

An offline-first React + TypeScript educational lab for frontend engineers integrating custom form controls into browser-native forms. No backend, API key, real customer data, accounts, persistence or automated external requests.

## Why

The [HTML reset algorithm](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#resetting-a-form) dispatches a cancelable reset event before restoring form controls. A custom control that mutates while dispatch is still in progress can discard the user's edits even when native fields correctly preserve them.

This is a repeated engineering concern, not a hypothetical product-market claim:

- [Radix issue #4452](https://github.com/radix-ui/primitives/issues/4452) reported custom controls resetting despite cancellation, including visible state and FormData. The maintainers' [independent #4460](https://github.com/radix-ui/primitives/pull/4460) was merged; this lab is not their fix and does not copy upstream code.
- [React #31695](https://github.com/react/react/issues/31695) reports controlled checkbox/radio resets on submission and `form.reset()`.
- [React Aria #10643](https://github.com/adobe/react-spectrum/issues/10643) reported a checkbox-group reset regression. It is a related reset-state concern, not identical to the cancellation case.

## Run

Requires Node 24 or newer and npm; modern Chromium with form-associated custom element support.

```bash
npm ci
npm run dev
```

Use the URL printed by Vite. The development server binds only to 127.0.0.1.

```bash
npm run build
```

This checks TypeScript, builds the production web app, and generates `artifacts/form-reset-contract.html`, an independent single-file local demo (open directly in a compatible browser). Bundled third-party notices are embedded. The artifact does not fetch its JavaScript or styles from the internet.

## Experiment

1. Load the edited sample in both cards.
2. Keep cancellation enabled. Click the native Reset button or invoke the programmatic Reset.
3. The conforming card preserves native and custom values, and its captured FormData matches the before-reset snapshot. In the deliberate negative control, only the custom checkbox becomes unchecked and disappears from FormData.
4. Disable cancellation and reset again. Both cards now return all controls to defaults.
5. Use Reset + submit in same task. The form invokes the native `reset()` and `requestSubmit()` synchronously and captures real FormData in the submit event without transmitting it.

The correct custom checkbox is an original form-associated custom element using `ElementInternals.setFormValue()` and `formResetCallback()`. The browser runs that callback when a reset is allowed. The negative control prematurely clears its value in a capture listener for the reset event. A separate delayed observer checks the completed event outcome and compares six independent observable fields (three visible values plus three payload entries); this observer does not implement the actual reset. The paired test gives a meaningful failing outcome without requiring a third-party package or patching a browser.

## Verification

```bash
npm test
npm run build
npx playwright install chromium
npm run test:browser
# Or use an existing compatible Chromium:
CHROMIUM_EXECUTABLE=/path/to/chromium npm run test:browser
```

Verified 30 Dec 2026: Node 24.24.0, npm 11.21.3, React 19.3.1, TypeScript 5.9.3, Vite 8.4.6, esbuild 0.27.7, Playwright 1.66.1; Linux Chromium 158.0.8127.0. Playwright's default v161 download returned HTTP 403 in the cloud, so the actual tests used the available compatible v158 executable.

- 15 unit tests, all passed.
- 18 real-browser scenarios through Vite production preview and the identical 18 through the standalone file entry point (36 successful browser executions).
- Production build and TypeScript check passed.
- Production dependency audit: zero known vulnerabilities at check time.
- Browser cases verify native click and programmatic reset, cancellation and allowed reset, synchronous submit, keyboard operation, per-form independence, bilingual direction, 320px layout, no automatic external requests or page errors. The negative control intentionally shows FAIL in the UI; the corresponding automated tests pass because they detect that intended failure.

## Limitations

This is a locally tested educational example, not a drop-in React library, automated production audit, accessibility compliance certificate or reproduction of the upstream implementation. Native text is uncontrolled. The example's custom checkbox has a fixed default of false, not generic defaults or disabled control support. React form actions, dynamically nested forms, actual screen readers, Firefox, WebKit, physical mobile devices and production APIs were not tested. Do not enter personal data. External references only navigate if clicked.

The application and tests were implemented with AI assistance.
