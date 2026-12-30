import { test, expect, type Locator, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const edited = {title:'Edited example', native:'yes', custom:'yes'};
const defaults = {title:'Original example', native:null, custom:null};
const broken = {title:'Edited example', native:'yes', custom:null};
type Payload = {title:string; native:string|null;custom:string|null};
async function verifyUi(card: Locator, expected: Payload) {
  await expect(card.getByRole('textbox',{name:'Sample record'})).toHaveValue(expected.title);
  await expect(card.getByRole('checkbox',{name:'Native checkbox',exact:true})).toBeChecked({checked:expected.native === 'yes'});
  await expect(card.getByRole('checkbox',{name:'Custom checkbox',exact:true})).toBeChecked({checked:expected.custom === 'yes'});
}
async function verifyPayload(card: Locator, expected: Payload) {
  const actual = card.getByTestId('live-snapshot').locator('pre');
  await expect(actual).toHaveText(JSON.stringify(expected, null, 2));
}
const sample = (card: Locator) => card.getByRole('button',{name:'Load edited sample'}).click();
for(const entry of ['web','offline'] as const) {
  test.describe(entry, () => {
    test.beforeEach(async({page}) => {
      await page.goto(entry === 'web' ? '/' : pathToFileURL(resolve('artifacts/form-reset-contract.html')).href);
      await expect(page.getByRole('heading',{name:'Form Reset Contract'})).toBeVisible();
    });
    for(const mode of ['contract','negative'] as const) {
      for(const action of ['Reset (native button)','Reset via API','Reset + submit in same task'] as const) {
        for(const canceled of [true,false]) {
          test(`${mode} ${canceled ? 'canceled' : 'allowed'} – ${action}`, async({page}) => {
            const card = page.getByTestId(mode);
            await sample(card);
            await verifyUi(card,edited);
            await verifyPayload(card,edited);
            if(!canceled) await card.getByRole('checkbox',{name:'Cancel the next reset'}).uncheck();
            await card.getByRole('button',{name:action,exact:true}).click();
            const expected = canceled ? mode==='negative' ? broken : edited : defaults;
            await expect(card.getByTestId('verdict')).toContainText(canceled && mode==='negative' ? 'FAIL' : 'PASS');
            await verifyUi(card,expected);
            await verifyPayload(card,expected);
            if(action === 'Reset + submit in same task') {
              await expect(card.getByTestId('submission').locator('pre')).toHaveText(JSON.stringify(expected,null,2));
            }
          });
        }
      }
    }
    test('custom checkbox uses Space and Enter as a native button', async({page}) => {
      const card=page.getByTestId('contract');
      const custom=card.getByRole('checkbox',{name:'Custom checkbox',exact:true});
      await custom.focus();
      await expect(custom).toBeFocused();
      await custom.press('Space');
      await expect(custom).toBeChecked();
      await card.getByRole('button',{name:'Capture submit'}).click();
      await expect(card.getByTestId('submission').locator('pre')).toHaveText(JSON.stringify({...defaults, custom:'yes'},null,2));
      await custom.focus();
      await custom.press('Enter');
      await expect(custom).not.toBeChecked();
      await verifyPayload(card,defaults);
    });
    test('manual text and native checkbox edits are captured on submit',async({page})=>{
      const card=page.getByTestId('contract');
      await card.getByRole('textbox',{name:'Sample record'}).fill('Other example');
      await card.getByRole('checkbox',{name:'Native checkbox',exact:true}).check();
      await card.getByRole('button',{name:'Capture submit'}).click();
      await expect(card.getByTestId('submission').locator('pre')).toHaveText(JSON.stringify({ title:'Other example',native:'yes',custom:null},null,2));
    });
    test('changing languages preserves form edits and switches document direction',async({page})=>{
      const card=page.getByTestId('contract');
      await sample(card);
      await page.getByRole('button',{name:'فارسی'}).click();
      await expect(page.locator('html')).toHaveAttribute('dir','rtl');
      await expect(page.locator('html')).toHaveAttribute('lang','fa');
      await expect(page.getByRole('heading',{name:'قرارداد بازنشانی فرم',exact:true})).toBeVisible();
      await expect(card.getByRole('textbox',{name:'رکورد نمونه'})).toHaveValue('Edited example');
      await expect(card.getByRole('checkbox',{name:'چک‌باکس سفارشی',exact:true})).toBeChecked();
      await page.getByRole('button',{name:'English'}).click();
      await expect(page.locator('html')).toHaveAttribute('dir','ltr');
      await verifyUi(card,edited);
    });
    test('320px has no layout overflow in English and Persian',async({page})=>{
      await page.setViewportSize({width:320,height:812});
      for(const lang of ['English','فارسی']) {
        await page.getByRole('button',{name:lang}).click();
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      }
    });
    test('the two form owners remain independent',async({page})=>{
      const a=page.getByTestId('contract'), b=page.getByTestId('negative');
      await sample(a); await verifyUi(b,defaults);
      await sample(b);
      await a.getByRole('checkbox',{name:'Cancel the next reset'}).uncheck();
      await a.getByRole('button',{name:'Reset (native button)',exact:true}).click();
      await verifyUi(a,defaults); await verifyUi(b,edited);
    });
    test('no external requests or page errors',async({page})=>{
      const external:string[]=[]; const errors:string[]=[];
      page.on('request',r=>{ if(!r.url().startsWith('http://127.0.0.1:4177')&&!r.url().startsWith('file:')&&!r.url().startsWith('data:'))external.push(r.url()) });
      page.on('pageerror',e=>errors.push(e.message));
      await page.reload();
      const card=page.getByTestId('contract');
      await sample(card);
      await card.getByRole('button',{name:'Reset + submit in same task'}).click();
      await expect(card.getByTestId('verdict')).toContainText('PASS');
      expect(external).toEqual([]); expect(errors).toEqual([]);
    });
  });
}
