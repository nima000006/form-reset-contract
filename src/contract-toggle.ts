// An original form-associated custom element, not a library patch.
const css = `
  :host { display: inline-flex; align-items: center; }
  button { display: inline-flex; align-items: center; gap: .6rem; font: inherit; font-weight: 600;
    color: #172b39; background: #f4f8fb; border: 1px solid #748b95; border-radius: 8px;
    min-height: 44px; padding: 8px 12px; cursor: pointer; text-align: start; }
  button:focus-visible { outline: 3px solid #1464a1; outline-offset: 3px; }
  .box { width: 1.2em; height: 1.2em; border: 1px solid #617b85; border-radius: 4px;
    display: grid; place-items: center; flex: 0 0 auto; color: white; }
  button[aria-checked="true"] .box { background: #17645c; border-color: #17645c; }
`;

export class ContractToggle extends HTMLElement {
  static formAssociated = true;
  private internals = this.attachInternals();
  private button: HTMLButtonElement;
  private box: HTMLElement;
  private owner: HTMLFormElement | null = null;
  private state = false;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = css;
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.setAttribute('role', 'checkbox');
    this.button.setAttribute('aria-checked', 'false');
    this.box = document.createElement('span');
    this.box.className = 'box';
    this.box.setAttribute('aria-hidden', 'true');
    const label = document.createElement('slot');
    this.button.append(this.box, label);
    this.button.addEventListener('click', () => this.setChecked(!this.state));
    root.append(style, this.button);
  }

  get checked(): boolean { return this.state; }

  setChecked(value: boolean): void {
    this.state = value;
    this.internals.setFormValue(value ? 'yes' : null);
    this.button.setAttribute('aria-checked', String(value));
    this.box.textContent = value ? '✓' : '';
  }

  // Intentionally wrong mode: mutating during a cancelable event, before its outcome.
  private prematureReset = () => {
    if (this.dataset.mode === 'negative') this.setChecked(false);
  };

  connectedCallback(): void {
    this.setChecked(this.state);
    this.bindOwner(this.internals.form);
  }

  disconnectedCallback(): void { this.bindOwner(null); }

  formAssociatedCallback(form: HTMLFormElement | null): void { this.bindOwner(form); }

  private bindOwner(form: HTMLFormElement | null): void {
    if (form === this.owner) return;
    this.owner?.removeEventListener('reset', this.prematureReset, true);
    this.owner = form;
    this.owner?.addEventListener('reset', this.prematureReset, true);
  }

  // The native form algorithm calls this only after an allowed reset.
  formResetCallback(): void { this.setChecked(false); }
}

if (!customElements.get('contract-toggle')) customElements.define('contract-toggle', ContractToggle);
