import React from 'react';
const {
  useState, useMemo, useCallback, useEffect, useLayoutEffect, useRef,
  useImperativeHandle, memo, forwardRef,
} = React;
import {
  resolveLocale, resolveCurrencyParts, clampToBounds, createDigitMap,
  hasDigits, stripAffixes, parseNumber, preserveAffixEdit,
  getDecimalSeparator, parsePastedNumber, parseDirectNumber, addStep,
} from './number.js';

export interface ControlsRenderProps {
  increment: (multiplier?: number) => void;
  decrement: (multiplier?: number) => void;
  setValue: (value: number) => void;
  value: number;
  min?: number;
  max?: number;
  disabled: boolean;
  readOnly?: boolean;
  step: number;
  precision: number;
  formattedValue: string;
}

type IntlNumberInputOwnProps = {
  locale?: string;
  currency?: string;
  prefix?: string;
  suffix?: string;
  precision?: number;
  value?: number | string | null;
  /** Opt in to keeping value authoritative when the parent rejects an edit. */
  controlled?: boolean;
  /** Allow clearing the input to an empty string (emits NaN as numeric value). */
  allowEmpty?: boolean;
  /** Input entry mode: 'atm' (implied decimal, default) or 'direct' (explicit decimal separator). */
  entryMode?: 'atm' | 'direct';
  /** Form submission value mode when `name` is set: 'masked' (default) or 'numeric' (hidden input). */
  formValueMode?: 'masked' | 'numeric';
  showStepButtons?: boolean;
  step?: number;
  minValue?: number;
  maxValue?: number;
  inputMode?: 'numeric' | 'decimal';
  onChange?: (event: React.ChangeEvent<HTMLInputElement>, value: number, maskedValue: string) => void;
  onBlur?: (event: React.FocusEvent<HTMLInputElement>, value: number, maskedValue: string) => void;
  renderControls?: (props: ControlsRenderProps) => React.ReactNode;
};

export type IntlNumberInputProps = IntlNumberInputOwnProps &
  Omit<React.ComponentPropsWithoutRef<'input'>,
    keyof IntlNumberInputOwnProps | 'value' | 'type' | 'defaultValue' | 'children'>;

// Keep the historical affix normalization for compatibility.
function sanitizeString(str: string): string {
  return str.replace(/<[^>]*>/g, '').replace(/on\w+\s*=\s*["'][^"']*["']/g, '');
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function createChangeEvent(input: HTMLInputElement): React.ChangeEvent<HTMLInputElement> {
  const nativeEvent = new Event('change', { bubbles: true, cancelable: true });
  return {
    target: input,
    currentTarget: input,
    nativeEvent,
    bubbles: true,
    cancelable: nativeEvent.cancelable,
    get defaultPrevented() { return nativeEvent.defaultPrevented; },
    eventPhase: nativeEvent.eventPhase,
    isTrusted: false,
    timeStamp: nativeEvent.timeStamp,
    type: 'change',
    preventDefault: () => nativeEvent.preventDefault(),
    stopPropagation: () => nativeEvent.stopPropagation(),
    isDefaultPrevented: () => nativeEvent.defaultPrevented,
    isPropagationStopped: () => nativeEvent.cancelBubble,
    persist: () => {},
  };
}

const IntlNumberInput = forwardRef<HTMLInputElement, IntlNumberInputProps>(
  function IntlNumberInput({
    locale = 'en-US', currency, prefix: prefixProp, suffix: suffixProp, precision: precisionProp, value,
    controlled = false, allowEmpty = false, entryMode = 'atm', formValueMode = 'masked',
    showStepButtons = false, step = 1, minValue, maxValue,
    inputMode: inputModeProp, onChange, onBlur, onKeyDown: onKeyDownProp, onPaste: onPasteProp,
    disabled = false, name, renderControls, ...inputProps
  }, ref) {
    const innerRef = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => innerRef.current!, []);
    const resolvedLocale = useMemo(() => resolveLocale(locale), [locale]);
    const decimalSeparator = useMemo(() => getDecimalSeparator(resolvedLocale), [resolvedLocale]);
    const currencyParts = useMemo(
      () => resolveCurrencyParts(resolvedLocale, currency),
      [resolvedLocale, currency],
    );
    const effectivePrecision = precisionProp ?? currencyParts?.precision ?? 2;
    const safePrecision = typeof effectivePrecision !== 'number' || Number.isNaN(effectivePrecision)
      ? 2 : Math.min(Math.max(Math.round(effectivePrecision), 0), 20);
    const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
    const rawPrefix = prefixProp ?? currencyParts?.prefix ?? '';
    const rawSuffix = suffixProp ?? currencyParts?.suffix ?? '';
    const safePrefix = useMemo(() => sanitizeString(rawPrefix), [rawPrefix]);
    const safeSuffix = useMemo(() => sanitizeString(rawSuffix), [rawSuffix]);
    const digitMap = useMemo(() => createDigitMap(resolvedLocale), [resolvedLocale]);
    const numberFormatter = useMemo(() => new Intl.NumberFormat(resolvedLocale, {
      minimumFractionDigits: safePrecision, maximumFractionDigits: safePrecision,
    }), [resolvedLocale, safePrecision]);
    const [effectiveMin, effectiveMax] = useMemo(() => {
      const min = Number.isFinite(minValue) ? minValue : undefined;
      const max = Number.isFinite(maxValue) ? maxValue : undefined;
      return min !== undefined && max !== undefined && min > max ? [max, min] : [min, max];
    }, [minValue, maxValue]);
    const normalize = useCallback((numeric: number) => {
      if (allowEmpty && Number.isNaN(numeric)) return NaN;
      return clampToBounds(Number.isFinite(numeric) ? numeric : 0, effectiveMin, effectiveMax);
    }, [allowEmpty, effectiveMin, effectiveMax]);
    const getNumberValue = useCallback((text: string) => {
      const stripped = stripAffixes(text, safePrefix, safeSuffix);
      if (allowEmpty && !hasDigits(stripped, digitMap)) return NaN;
      return parseNumber(stripped, digitMap, safePrecision);
    }, [allowEmpty, safePrefix, safeSuffix, digitMap, safePrecision]);
    const fromProp = () => {
      if (allowEmpty && (value === null || value === undefined || value === '')) return NaN;
      return normalize(typeof value === 'string' ? getNumberValue(value) : value ?? 0);
    };
    const [state, setState] = useState(() => ({ source: value, numeric: fromProp() }));
    const [editVersion, setEditVersion] = useState(0);
    const [directRaw, setDirectRaw] = useState<string | null>(null);
    // Synchronize changed external values before rendering. An unchanged value retains
    // the optimistic editing behavior of releases before controlled was introduced.
    let numericValue = controlled ? fromProp() : normalize(state.numeric);
    if (!Object.is(state.source, value)) {
      numericValue = value === undefined && !controlled ? normalize(state.numeric) : fromProp();
      setState({ source: value, numeric: numericValue });
      if (directRaw !== null) setDirectRaw(null);
    } else if (!controlled && !Object.is(state.numeric, numericValue)) {
      setState({ source: value, numeric: numericValue });
    }
    const formatNumber = useCallback((numeric: number) => {
      if (allowEmpty && Number.isNaN(numeric)) return '';
      return `${safePrefix}${numberFormatter.format(numeric)}${safeSuffix}`;
    }, [allowEmpty, safePrefix, safeSuffix, numberFormatter]);
    const maskedValue = formatNumber(numericValue);
    // Cache for several custom-control calls in one event; rendered state is numericValue.
    const numericValueRef = useRef(numericValue);
    const maskedValueRef = useRef(maskedValue);
    const selectionRef = useRef<{ digitsBefore: number } | null>(null);
    const countDigits = (text: string) => Array.from(text).filter((char) => digitMap.has(char)).length;

    useIsomorphicLayoutEffect(() => {
      numericValueRef.current = numericValue;
      maskedValueRef.current = maskedValue;
      if (!selectionRef.current || !innerRef.current) return;
      const input = innerRef.current;
      const { digitsBefore } = selectionRef.current;
      const numericText = stripAffixes(input.value, safePrefix, safeSuffix);
      let position = safePrefix.length;
      let found = 0;
      for (const character of numericText) {
        if (found >= digitsBefore) break;
        position += character.length;
        if (digitMap.has(character)) found++;
      }
      input.setSelectionRange(position, position);
      selectionRef.current = null;
    }, [numericValue, maskedValue, editVersion, safePrefix, safeSuffix, digitMap]);

    const readOnly = !!inputProps.readOnly;
    const commitValue = useCallback((next: number, event?: React.ChangeEvent<HTMLInputElement>) => {
      const isEmptyValue = allowEmpty && Number.isNaN(next);
      if (disabled || readOnly || (!Number.isFinite(next) && !isEmptyValue)) return;
      const nextValue = normalize(next);
      const nextMasked = formatNumber(nextValue);
      numericValueRef.current = nextValue;
      if (!controlled) {
        setState((previous) => ({ ...previous, numeric: nextValue }));
      }
      // Reapply the caret even if normalization leaves the formatted value unchanged.
      setEditVersion((previous) => previous + 1);
      if (event) {
        onChange?.(event, nextValue, nextMasked);
      } else if (innerRef.current) {
        const input = innerRef.current;
        input.value = nextMasked;
        try {
          onChange?.(createChangeEvent(input), nextValue, nextMasked);
        } finally {
          input.value = controlled ? maskedValueRef.current : nextMasked;
        }
      }
    }, [allowEmpty, disabled, readOnly, normalize, formatNumber, controlled, onChange]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled || readOnly) return;
      if (entryMode === 'direct') {
        const stripped = stripAffixes(event.target.value, safePrefix, safeSuffix);
        const next = parseDirectNumber(stripped, digitMap, decimalSeparator, safePrecision);
        selectionRef.current = null;
        if (allowEmpty && Number.isNaN(next)) {
          setDirectRaw(event.target.value === '' ? '' : event.target.value);
          commitValue(NaN, event);
          return;
        }
        if (!Number.isFinite(next)) {
          setDirectRaw(event.target.value);
          return;
        }
        const clamped = normalize(next);
        setDirectRaw(clamped === next ? event.target.value : null);
        commitValue(clamped, event);
        return;
      }
      const raw = preserveAffixEdit(maskedValue, event.target.value, safePrefix, safeSuffix);
      const next = getNumberValue(raw);
      if (allowEmpty && Number.isNaN(next)) {
        selectionRef.current = null;
        commitValue(NaN, event);
        return;
      }
      if (!Number.isFinite(next)) {
        selectionRef.current = null;
        return;
      }
      const selectionStart = event.target.selectionStart ?? 0;
      const caretBoundary = raw === maskedValue && event.target.value !== maskedValue
        ? Math.min(selectionStart, maskedValue.length - safeSuffix.length)
        : selectionStart;
      const numericTextBeforeCaret = stripAffixes(raw.slice(0, caretBoundary), safePrefix, '');
      selectionRef.current = { digitsBefore: countDigits(numericTextBeforeCaret) };
      commitValue(next, event);
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
      onPasteProp?.(event);
      if (event.defaultPrevented || disabled || readOnly) return;
      const pasted = event.clipboardData?.getData('text');
      if (!pasted) return;
      const parsed = parsePastedNumber(pasted, digitMap, decimalSeparator);
      if (!Number.isFinite(parsed)) return;
      event.preventDefault();
      setDirectRaw(null);
      commitValue(parsed);
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
      const raw = event.target.value;
      const parsed = raw === maskedValue || disabled || readOnly
        ? numericValue
        : (entryMode === 'direct'
          ? parseDirectNumber(stripAffixes(raw, safePrefix, safeSuffix), digitMap, decimalSeparator, safePrecision)
          : getNumberValue(raw));
      const nextValue = allowEmpty && Number.isNaN(parsed)
        ? NaN
        : normalize(Number.isFinite(parsed) ? parsed : numericValue);
      setDirectRaw(null);
      if (!controlled && !disabled && !readOnly) {
        numericValueRef.current = nextValue;
        setState((previous) => ({ ...previous, numeric: nextValue }));
      }
      onBlur?.(event, nextValue, formatNumber(nextValue));
    };

    const handleStep = useCallback((direction: number, multiplier = 1) => {
      if (!Number.isFinite(multiplier)) return;
      const delta = direction * (safeStep / Math.pow(10, safePrecision)) * multiplier;
      if (!Number.isFinite(delta)) return;
      setDirectRaw(null);
      const base = Number.isNaN(numericValueRef.current)
        ? clampToBounds(0, effectiveMin, effectiveMax)
        : numericValueRef.current;
      commitValue(addStep(base, delta));
    }, [safeStep, safePrecision, effectiveMin, effectiveMax, commitValue]);
    const increment = useCallback((multiplier = 1) => handleStep(1, multiplier), [handleStep]);
    const decrement = useCallback((multiplier = 1) => handleStep(-1, multiplier), [handleStep]);
    const setValue = useCallback((next: number) => commitValue(next), [commitValue]);
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDownProp?.(event);
      if (event.defaultPrevented || disabled || readOnly) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        handleStep(event.key === 'ArrowUp' ? 1 : -1, event.shiftKey ? 10 : 1);
      }
    };

    const displayValue = entryMode === 'direct' && directRaw !== null ? directRaw : maskedValue;
    const useHiddenFormInput = formValueMode === 'numeric' && !!name;
    const inputElement = <>
      <input
        ref={innerRef} type="text" role="spinbutton"
        name={useHiddenFormInput ? undefined : name}
        aria-valuenow={Number.isNaN(numericValue) ? undefined : numericValue}
        aria-valuemin={effectiveMin} aria-valuemax={effectiveMax}
        aria-valuetext={maskedValue || undefined}
        inputMode={inputModeProp || (safePrecision > 0 ? 'decimal' : 'numeric')}
        value={displayValue} disabled={disabled}
        onChange={handleChange} onBlur={handleBlur} onKeyDown={handleKeyDown} onPaste={handlePaste}
        {...inputProps}
      />
      {useHiddenFormInput && (
        <input type="hidden" name={name} value={Number.isNaN(numericValue) ? '' : String(numericValue)} />
      )}
    </>;
    if (renderControls) {
      return <>{inputElement}{renderControls({
        increment, decrement, setValue, value: numericValue,
        min: effectiveMin, max: effectiveMax, disabled, readOnly,
        step: safeStep, precision: safePrecision, formattedValue: maskedValue,
      })}</>;
    }
    if (!showStepButtons) return inputElement;
    const controlsDisabled = disabled || readOnly;
    const buttonStyle = {
      padding: '4px 8px', cursor: controlsDisabled ? 'not-allowed' : 'pointer',
      opacity: controlsDisabled ? 0.5 : 1,
    };
    return <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
      <button type="button" onClick={() => decrement()} disabled={controlsDisabled}
        aria-label="Decrease value" style={buttonStyle}>-</button>
      {inputElement}
      <button type="button" onClick={() => increment()} disabled={controlsDisabled}
        aria-label="Increase value" style={buttonStyle}>+</button>
    </div>;
  }
);

IntlNumberInput.displayName = 'IntlNumberInput';
export default memo(IntlNumberInput);
