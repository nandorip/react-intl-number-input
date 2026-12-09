import React, { useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import IntlNumberInput, { IntlNumberInputProps } from '../src';

interface DemoCardProps {
  title: string;
  description: string;
  hint?: string;
  initialValue?: number;
  initialMasked?: string;
  inputProps?: Partial<IntlNumberInputProps>;
  renderExtra?: (ref: React.RefObject<HTMLInputElement | null>) => React.ReactNode;
}

function DemoCard({
  title,
  description,
  hint,
  initialValue = 0,
  initialMasked,
  inputProps,
  renderExtra,
}: DemoCardProps) {
  const [value, setValue] = useState(initialValue);
  const [maskedValue, setMaskedValue] = useState(initialMasked);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (
    _event: React.ChangeEvent<HTMLInputElement>,
    nextValue: number,
    nextMaskedValue: string
  ) => {
    setValue(nextValue);
    setMaskedValue(nextMaskedValue);
  };

  const headingId = `heading-${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
  const fieldClass = [
    'demo-field',
    inputProps?.renderControls ? 'with-custom' : '',
    renderExtra ? 'ref-row' : '',
  ].filter(Boolean).join(' ');

  return (
    <article className="demo-card">
      <h2 id={headingId}>{title}</h2>
      <p className="desc">{description}</p>
      {hint ? <p className="hint">{hint}</p> : null}
      <div className={fieldClass}>
        <IntlNumberInput
          ref={inputRef}
          controlled
          aria-labelledby={headingId}
          className="demo-input"
          value={value}
          onChange={handleChange}
          {...inputProps}
        />
        {renderExtra ? renderExtra(inputRef) : null}
      </div>
      <dl className="readout">
        <dt>value</dt>
        <dd>{value}</dd>
        <dt>maskedValue</dt>
        <dd>{maskedValue ?? '—'}</dd>
      </dl>
    </article>
  );
}

const EXAMPLES: DemoCardProps[] = [
  {
    title: 'Default',
    description: 'Two decimal places with en-US formatting.',
    hint: 'Type 1234 → 12.34',
    initialValue: 0,
    initialMasked: '0.00',
    inputProps: {},
  },
  {
    title: 'High precision',
    description: 'Four fraction digits for rates or FX.',
    hint: 'Type 123456 → 12.3456',
    initialValue: 0,
    initialMasked: '0.0000',
    inputProps: { precision: 4 },
  },
  {
    title: 'Currency prefix',
    description: 'Dollar prefix before the formatted number.',
    hint: 'Type 1234567 → $12,345.67',
    initialValue: 0,
    initialMasked: '$0.00',
    inputProps: { prefix: '$' },
  },
  {
    title: 'Percentage',
    description: 'Suffix with two decimal places.',
    hint: 'Type 1250 → 12.50%',
    initialValue: 0,
    initialMasked: '0.00%',
    inputProps: { suffix: '%', precision: 2 },
  },
  {
    title: 'Brazilian Real',
    description: 'pt-BR locale with comma decimals.',
    hint: 'Type 123456 → R$ 1.234,56',
    initialValue: 0,
    initialMasked: 'R$ 0,00',
    inputProps: { locale: 'pt-BR', prefix: 'R$ ', precision: 2 },
  },
  {
    title: 'Step buttons',
    description: 'Increment and decrement with min/max bounds.',
    hint: 'Starts at 50, step 5, range 0–100',
    initialValue: 50,
    initialMasked: '50',
    inputProps: {
      minValue: 0,
      maxValue: 100,
      step: 5,
      precision: 0,
      showStepButtons: true,
    },
  },
  {
    title: 'Custom controls',
    description: 'renderControls for your own stepper UI and layout.',
    hint: 'Starts at 12.34, step 0.01, range 0–100',
    initialValue: 12.34,
    initialMasked: '12.34',
    inputProps: {
      minValue: 0,
      maxValue: 100,
      step: 1,
      precision: 2,
      renderControls: ({ increment, decrement, disabled, readOnly }) => (
        <div className="demo-controls">
          <button type="button" className="round-btn" aria-label="Decrease amount" onClick={() => decrement()} disabled={disabled || readOnly}>
            −
          </button>
          <button type="button" className="round-btn round-btn-plus" aria-label="Increase amount" onClick={() => increment()} disabled={disabled || readOnly}>
            +
          </button>
        </div>
      ),
    },
  },
  {
    title: 'Ref & Imperative API',
    description: 'Use forwardRef to access the underlying input or focus it.',
    hint: 'Click the button to focus the input programmatically.',
    initialValue: 100,
    initialMasked: '100.00',
    inputProps: { id: 'ref-example' },
    renderExtra: (inputRef: React.RefObject<HTMLInputElement | null>) => (
      <button type="button" className="focus-btn" onClick={() => inputRef.current?.focus()}>
        Focus Input
      </button>
    ),
  },
];

function Playground() {
  const [locale, setLocale] = useState('pt-BR');
  const [currency, setCurrency] = useState('BRL');
  const [precision, setPrecision] = useState('2');
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [allowEmpty, setAllowEmpty] = useState(false);
  const [entryMode, setEntryMode] = useState<'atm' | 'direct'>('atm');
  const [showStepButtons, setShowStepButtons] = useState(true);
  const [value, setValue] = useState<number>(1234.56);
  const [maskedValue, setMaskedValue] = useState('R$\u00a01.234,56');
  const [copied, setCopied] = useState(false);

  const parsedPrecision = precision === '' ? undefined : Number(precision);
  const jsxLines = [
    '<IntlNumberInput',
    `  locale="${locale}"`,
    currency ? `  currency="${currency}"` : null,
    parsedPrecision !== undefined ? `  precision={${parsedPrecision}}` : null,
    prefix ? `  prefix="${prefix}"` : null,
    suffix ? `  suffix="${suffix}"` : null,
    entryMode === 'direct' ? '  entryMode="direct"' : null,
    allowEmpty ? '  allowEmpty\n  placeholder="Type an amount"' : null,
    showStepButtons ? '  showStepButtons' : null,
    '  value={value}',
    '  onChange={(_e, nextValue) => setValue(nextValue)}',
    '/>',
  ].filter(Boolean).join('\n');

  const copySnippet = () => {
    navigator.clipboard?.writeText(jsxLines).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };

  return (
    <section className="playground" aria-label="Interactive Playground">
      <div className="playground-header">
        <h2>Interactive Playground</h2>
        <span className="playground-badge">Zero dependencies · Live JSX</span>
      </div>
      <div className="playground-controls">
        <label className="playground-control">
          Locale
          <select value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="en-US">en-US</option>
            <option value="pt-BR">pt-BR</option>
            <option value="de-DE">de-DE</option>
            <option value="ja-JP">ja-JP</option>
            <option value="ar-EG">ar-EG</option>
          </select>
        </label>
        <label className="playground-control">
          Currency (ISO 4217)
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="">None</option>
            <option value="BRL">BRL</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="JPY">JPY</option>
          </select>
        </label>
        <label className="playground-control">
          Precision
          <select value={precision} onChange={(e) => setPrecision(e.target.value)}>
            <option value="">Auto (currency)</option>
            <option value="0">0</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
          </select>
        </label>
        <label className="playground-control">
          Prefix override
          <input value={prefix} placeholder="Auto" onChange={(e) => setPrefix(e.target.value)} />
        </label>
        <label className="playground-control">
          Suffix override
          <input value={suffix} placeholder="Auto" onChange={(e) => setSuffix(e.target.value)} />
        </label>
      </div>
      <div className="playground-toggles">
        <label>
          <input type="checkbox" checked={entryMode === 'direct'} onChange={(e) => setEntryMode(e.target.checked ? 'direct' : 'atm')} />
          entryMode=&quot;direct&quot;
        </label>
        <label>
          <input type="checkbox" checked={allowEmpty} onChange={(e) => setAllowEmpty(e.target.checked)} />
          allowEmpty
        </label>
        <label>
          <input type="checkbox" checked={showStepButtons} onChange={(e) => setShowStepButtons(e.target.checked)} />
          showStepButtons
        </label>
      </div>
      <div className="demo-field">
        <IntlNumberInput
          controlled
          aria-label="Playground input"
          className="demo-input"
          locale={locale}
          currency={currency || undefined}
          precision={parsedPrecision}
          prefix={prefix || undefined}
          suffix={suffix || undefined}
          entryMode={entryMode}
          allowEmpty={allowEmpty}
          placeholder={allowEmpty ? 'Type an amount' : undefined}
          showStepButtons={showStepButtons}
          value={value}
          onChange={(_e, nextValue, nextMasked) => {
            setValue(nextValue);
            setMaskedValue(nextMasked);
          }}
        />
      </div>
      <dl className="readout">
        <dt>value</dt>
        <dd>{Number.isNaN(value) ? 'NaN (empty)' : value}</dd>
        <dt>maskedValue</dt>
        <dd>{maskedValue || '""'}</dd>
      </dl>
      <div className="playground-code">
        <div className="playground-code-top">
          <span>JSX Snippet</span>
          <button type="button" className="copy-btn" onClick={copySnippet}>
            {copied ? 'Copied!' : 'Copy JSX'}
          </button>
        </div>
        <pre><code>{jsxLines}</code></pre>
      </div>
    </section>
  );
}

function App() {
  return (
    <div className="demo">
      <header className="demo-header">
        <p className="install">npm i react-intl-number-input</p>
        <h1>react-intl-number-input</h1>
        <p className="demo-lead">
          <strong>How to type:</strong> enter digits only — the decimal separator
          is implied by <code>precision</code>. For <code>precision={'{2}'}</code>,
          typing 1250 becomes 12.50.
        </p>
      </header>

      <Playground />

      <main className="demo-grid">
        {EXAMPLES.map((example) => (
          <DemoCard key={example.title} {...example} />
        ))}
      </main>

      <footer className="demo-footer">
        v0.9.1 · MIT License ·{' '}
        <a href="https://github.com/nandorip/react-intl-number-input" target="_blank" rel="noreferrer">
          GitHub
        </a>
        {' · '}
        <a href="https://www.npmjs.com/package/react-intl-number-input" target="_blank" rel="noreferrer">
          npm
        </a>
        {' · '}
        <a href="https://github.com/nandorip/react-intl-number-input#readme" target="_blank" rel="noreferrer">
          Documentation
        </a>
      </footer>
    </div>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
}
