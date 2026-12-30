import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { DEFAULT_SNAPSHOT as defaults, evaluateReset, readPayload, type Snapshot } from '../src/contract.ts';
const edited: Snapshot = { visible: { title: 'Edited example', native: true, custom: true }, payload: { title: 'Edited example', native: 'yes', custom: 'yes' } };
const copy = <T>(value: T): T => structuredClone(value);
test('allowed reset restores defaults', () => assert.equal(evaluateReset(edited, defaults, false).passed, true));
test('canceled reset keeps all edited values', () => assert.equal(evaluateReset(edited, edited, true).passed, true));
for (const field of ['title', 'native', 'custom'] as const) {
  test('canceled reset detects visible ' + field + ' changed', () => {
    const after = copy(edited);
    if (field === 'title') after.visible.title = defaults.visible.title;
    else after.visible[field] = false;
    assert.deepEqual(evaluateReset(edited, after, true).differences, ['visible.' + field]);
  });
  test('canceled reset detects payload ' + field + ' changed', () => {
    const after = copy(edited);
    after.payload[field] = defaults.payload[field];
    assert.deepEqual(evaluateReset(edited, after, true).differences, ['payload.' + field]);
  });
}
test('detects a custom checkbox resetting its UI and form value', () => {
  const after = copy(edited); after.visible.custom = false; after.payload.custom = null;
  assert.deepEqual(evaluateReset(edited, after, true).differences, ['visible.custom', 'payload.custom']);
});
test('allowed reset detects unchanged edit, even if UI and payload agree', () => {
  assert.equal(evaluateReset(edited, edited, false).differences.length, 6);
});
test('does not mutate the source or default fixtures', () => {
  const before = copy(edited), after = copy(defaults);
  evaluateReset(before, after, true);
  assert.deepEqual(before, edited); assert.deepEqual(after, defaults);
});
test('FormData omits unchecked fields', () => {
  const data = new FormData(); data.append('title', 'Example');
  assert.deepEqual(readPayload(data), {title:'Example', native:null, custom:null});
});
test('FormData includes both checked values', () => {
  const data = new FormData(); data.set('title','Edited example'); data.set('native','yes'); data.set('custom','yes');
  assert.deepEqual(readPayload(data), edited.payload);
});
test('empty text is distinct from absent text', () => {
  const data = new FormData(); data.set('title','');
  assert.equal(readPayload(data).title, '');
  assert.equal(readPayload(new FormData()).title, null);
});
test('file payload is not mistaken for text', () => {
  const data = new FormData(); data.set('title',new Blob(['example']),'example.txt');
  assert.equal(readPayload(data).title, null);
});
