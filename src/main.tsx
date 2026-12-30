import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DEFAULT_SNAPSHOT, evaluateReset, readPayload, type Payload, type Snapshot, type Result } from './contract.ts';
import type { ContractToggle } from './contract-toggle.ts';
import './contract-toggle.ts';
import './style.css';

type Language = 'en' | 'fa';
const dictionary = {
  en: {
    eyebrow: 'BROWSER BEHAVIOR LAB', title: 'Form Reset Contract', sub: 'The same form, two implementations. Cancel Reset and compare the UI with the data that would actually be submitted.',
    note: 'Local synthetic example. Nothing is uploaded. Do not enter personal data.',
    good: 'Native contract', bad: 'Intentional negative control',
    goodInfo: 'Custom checkbox uses a native form-associated reset callback.', badInfo: 'Custom checkbox mutates on the cancelable reset event too early.',
    titleField: 'Sample record', native: 'Native checkbox', custom: 'Custom checkbox',
    cancel: 'Cancel the next reset', fill: 'Load edited sample', reset: 'Reset (native button)', program: 'Reset via API', chain: 'Reset + submit in same task', submit: 'Capture submit',
    idle: 'Load the edited sample, then choose whether to cancel Reset.', pass: 'PASS: contract preserved', fail: 'FAIL: contract broken', visible: 'Visible fields', payload: 'Would-submit FormData', expected: 'Expected after reset', observed: 'Observed after reset', submitted: 'Last submitted payload',
    canceled: 'Canceled reset', allowed: 'Allowed reset', yes: 'checked', no: 'unchecked', absent: 'not submitted',
    how: 'Try this', steps: '1. Load the edited sample. 2. Keep cancellation enabled and press Reset. 3. Compare the cards. 4. Disable cancellation and repeat, or check same-task submission.',
    schema: 'Both checkboxes submit “yes” when checked; unchecked fields are omitted. The negative control is deliberately incorrect.'
  },
  fa: {
    eyebrow: 'آزمایشگاه رفتار مرورگر', title: 'قرارداد بازنشانی فرم', sub: 'یک فرم، دو پیاده‌سازی. بازنشانی را لغو کنید و وضعیت ظاهری را با داده‌ای که ارسال می‌شود مقایسه کنید.',
    note: 'نمونهٔ ساختگی و محلی. هیچ داده‌ای ارسال نمی‌شود. اطلاعات شخصی وارد نکنید.',
    good: 'قرارداد بومی مرورگر', bad: 'نمونهٔ منفی عمدی',
    goodInfo: 'چک‌باکس سفارشی از فراخوان بازنشانی عنصر وابسته به فرم استفاده می‌کند.', badInfo: 'چک‌باکس سفارشی پیش از مشخص شدن نتیجهٔ رویداد، مقدار را تغییر می‌دهد.',
    titleField: 'رکورد نمونه', native: 'چک‌باکس بومی', custom: 'چک‌باکس سفارشی',
    cancel: 'لغو بازنشانی بعدی', fill: 'بارگذاری نمونهٔ ویرایش‌شده', reset: 'بازنشانی (دکمه بومی)', program: 'بازنشانی با API', chain: 'بازنشانی و ارسال در یک تسک', submit: 'ثبت دادهٔ ارسالی',
    idle: 'نمونهٔ ویرایش‌شده را بارگذاری کنید و سپس لغو بازنشانی را انتخاب کنید.', pass: 'موفق: قرارداد حفظ شد', fail: 'خطا: قرارداد نقض شد', visible: 'مقادیر ظاهری', payload: 'داده‌های FormData', expected: 'مقدار مورد انتظار', observed: 'مقدار مشاهده‌شده', submitted: 'آخرین دادهٔ ارسالی',
    canceled: 'بازنشانی لغوشده', allowed: 'بازنشانی مجاز', yes: 'انتخاب‌شده', no: 'انتخاب‌نشده', absent: 'ارسال نمی‌شود',
    how: 'روش آزمایش', steps: '۱. نمونهٔ ویرایش‌شده را بارگذاری کنید. ۲. با فعال بودن لغو، بازنشانی کنید. ۳. کارت‌ها را مقایسه کنید. ۴. لغو را غیرفعال کنید و دوباره یا با ارسال هم‌زمان امتحان کنید.',
    schema: 'هر دو چک‌باکس در حالت انتخاب مقدار «yes» دارند؛ فیلد انتخاب‌نشده ارسال نمی‌شود. نمونهٔ منفی عمداً نادرست است.'
  }
};
type Words = typeof dictionary.en;

function readSnapshot(form: HTMLFormElement): Snapshot {
  const text = form.elements.namedItem('title') as HTMLInputElement;
  const checkbox = form.elements.namedItem('native') as HTMLInputElement;
  const custom = form.querySelector('contract-toggle') as ContractToggle;
  return { visible: { title: text.value, native: checkbox.checked, custom: custom.checked }, payload: readPayload(new FormData(form)) };
}

const editSample = (form: HTMLFormElement) => {
  (form.elements.namedItem('title') as HTMLInputElement).value = 'Edited example';
  (form.elements.namedItem('native') as HTMLInputElement).checked = true;
  (form.querySelector('contract-toggle') as ContractToggle).setChecked(true);
};

function Values({ snapshot, w }: { snapshot: Snapshot; w: Words }) {
  return <dl aria-label={w.visible} className="values">
    <div><dt>{w.titleField}</dt><dd dir="auto">{snapshot.visible.title}</dd></div>
    <div><dt>{w.native}</dt><dd>{snapshot.visible.native ? w.yes : w.no}</dd></div>
    <div><dt>{w.custom}</dt><dd>{snapshot.visible.custom ? w.yes : w.no}</dd></div>
  </dl>;
}
function Json({ payload, label }: { payload: Payload; label: string }) {
  return <div><h4>{label}</h4><pre dir="ltr">{JSON.stringify(payload, null, 2)}</pre></div>;
}
function Lab({ negative, w }: { negative: boolean; w: Words }) {
  const mode = negative ? 'negative' : 'contract';
  const ref = useRef<HTMLFormElement>(null);
  const before = useRef<Snapshot | null>(null);
  const pending = useRef<number | undefined>(undefined);
  const [cancel, setCancel] = useState(true);
  const [result, setResult] = useState<{ canceled: boolean; result: Result } | null>(null);
  const [live, setLive] = useState<Snapshot>(DEFAULT_SNAPSHOT);
  const [submitted, setSubmitted] = useState<Payload | null>(null);
  useEffect(() => () => window.clearTimeout(pending.current), []);
  const current = () => { if (ref.current) setLive(readSnapshot(ref.current)); };
  const reset = (submitAfter: boolean) => {
    const form = ref.current;
    if (!form) return;
    form.reset();
    if (submitAfter) form.requestSubmit();
  };
  const onReset = (event: React.FormEvent<HTMLFormElement>) => {
    if (cancel) event.preventDefault();
    const nativeEvent = event.nativeEvent;
    const form = event.currentTarget;
    const previous = before.current;
    // Observation only. A task waits for native reset dispatch/default actions;
    // business state in the positive control is handled synchronously by the browser.
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => {
      if (!previous) return;
      const after = readSnapshot(form);
      setLive(after);
      setResult({ canceled: nativeEvent.defaultPrevented, result: evaluateReset(previous, after, nativeEvent.defaultPrevented) });
    }, 0);
  };
  return <section className={'lab ' + mode} data-testid={mode} aria-labelledby={mode + '-heading'}>
    <header><span className="tag">{negative ? 'B' : 'A'}</span><h2 id={mode + '-heading'}>{negative ? w.bad : w.good}</h2><p>{negative ? w.badInfo : w.goodInfo}</p></header>
    <label className="cancel"><input type="checkbox" checked={cancel} onChange={e => setCancel(e.target.checked)} />{w.cancel}</label>
    <form ref={ref} aria-labelledby={mode + '-heading'}
      onResetCapture={e => { before.current = readSnapshot(e.currentTarget); }}
      onReset={onReset}
      onInput={current}
      onClick={e => { if ((e.target as HTMLElement).tagName.toLowerCase() === 'contract-toggle') current(); }}
      onSubmit={e => { e.preventDefault(); setSubmitted(readPayload(new FormData(e.currentTarget))); current(); }}>
      <label className="text-field">{w.titleField}<input name="title" type="text" defaultValue={DEFAULT_SNAPSHOT.visible.title} autoComplete="off"/></label>
      <div className="checkboxes">
        <label><input name="native" type="checkbox" value="yes"/>{w.native}</label>
        {React.createElement('contract-toggle', { name: 'custom', 'data-mode': mode }, w.custom)}
      </div>
      <div className="buttons">
        <button type="button" className="primary" onClick={() => { if(ref.current) { editSample(ref.current); current(); setResult(null); setSubmitted(null); } }}>{w.fill}</button>
        <button type="reset">{w.reset}</button>
        <button type="button" onClick={() => reset(false)}>{w.program}</button>
        <button type="button" onClick={() => reset(true)}>{w.chain}</button>
        <button type="submit">{w.submit}</button>
      </div>
    </form>
    <div role="status" className={'verdict ' + (result ? result.result.passed ? 'pass' : 'fail' : '')} data-testid="verdict">
      {result ? <><strong>{result.result.passed ? w.pass : w.fail}</strong><span>{result.canceled ? w.canceled : w.allowed}</span>{result.result.differences.length > 0 && <code dir="ltr">{result.result.differences.join(', ')}</code>}</> : w.idle}
    </div>
    <div data-testid="live-snapshot"><Values snapshot={live} w={w}/><Json payload={live.payload} label={w.payload}/></div>
    {result && <div className="comparison" data-testid="comparison"><Json payload={result.result.expected.payload} label={w.expected}/><Json payload={result.result.actual.payload} label={w.observed}/></div>}
    {submitted && <section className="submission" data-testid="submission"><Json payload={submitted} label={w.submitted}/></section>}
  </section>;
}

function App() {
  const [language, setLanguage] = useState<Language>('en');
  const w = dictionary[language];
  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr'; document.title = w.title; }, [language, w.title]);
  return <main>
    <nav aria-label="Language" className="lang"><button type="button" aria-pressed={language === 'en'} lang="en" onClick={() => setLanguage('en')}>English</button><button type="button" aria-pressed={language === 'fa'} lang="fa" onClick={() => setLanguage('fa')}>فارسی</button></nav>
    <div className="hero"><p className="eyebrow">{w.eyebrow}</p><h1>{w.title}</h1><p>{w.sub}</p><p className="note">{w.note}</p></div>
    <aside className="instructions"><h2>{w.how}</h2><p>{w.steps}</p><p>{w.schema}</p></aside>
    <div className="grid"><Lab negative={false} w={w}/><Lab negative w={w}/></div>
    <footer><a href="https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#resetting-a-form" target="_blank" rel="noopener noreferrer" lang="en">HTML reset algorithm ↗</a> · <a href="https://github.com/radix-ui/primitives/issues/4452" target="_blank" rel="noopener noreferrer">Radix #4452 ↗</a></footer>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App/>);
