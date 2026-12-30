export type Payload = { title: string | null; native: string | null; custom: string | null };
export type Snapshot = {
  visible: { title: string; native: boolean; custom: boolean };
  payload: Payload;
};
export type Result = { passed: boolean; differences: string[]; expected: Snapshot; actual: Snapshot };

export const DEFAULT_SNAPSHOT: Snapshot = {
  visible: { title: 'Original example', native: false, custom: false },
  payload: { title: 'Original example', native: null, custom: null },
};

export function evaluateReset(before: Snapshot, after: Snapshot, canceled: boolean): Result {
  const expected = canceled ? before : DEFAULT_SNAPSHOT;
  const differences: string[] = [];
  for (const section of ['visible', 'payload'] as const) {
    for (const field of ['title', 'native', 'custom'] as const) {
      if (after[section][field] !== expected[section][field]) differences.push(section + '.' + field);
    }
  }
  return { passed: differences.length === 0, differences, expected, actual: after };
}

export function readPayload(data: FormData): Payload {
  const read = (name: string) => {
    const value = data.get(name);
    return typeof value === 'string' ? value : null;
  };
  return { title: read('title'), native: read('native'), custom: read('custom') };
}
