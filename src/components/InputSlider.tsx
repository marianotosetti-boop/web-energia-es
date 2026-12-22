import { useEffect, useState } from 'preact/hooks';
import { locale } from '../config/site.config';

export interface InputSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  helperText?: string;
  onChange: (value: number) => void;
}

export default function InputSlider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  prefix,
  suffix,
  helperText,
  onChange,
}: InputSliderProps) {
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const clampValue = (num: number): number => {
    if (!Number.isFinite(num)) return min;
    return Math.min(Math.max(num, min), max);
  };

  const handleNumberInput = (e: Event) => {
    const raw = (e.target as HTMLInputElement).value;
    setDraft(raw);
    const parsed = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(parsed)) {
      if (parsed >= min && parsed <= max) {
        onChange(parsed);
      }
    }
  };

  const handleBlur = () => {
    const parsed = Number(draft);
    const clamped = clampValue(parsed);
    setDraft(String(clamped));
    onChange(clamped);
  };

  const handleRangeInput = (e: Event) => {
    const parsed = Number((e.target as HTMLInputElement).value);
    const clamped = clampValue(parsed);
    setDraft(String(clamped));
    onChange(clamped);
  };

  return (
    <div class="space-y-2">
      <div class="flex items-center justify-between gap-3">
        <label for={id} class="text-sm font-semibold text-[#14181F]">
          {label}
        </label>
        <div class="relative flex items-center">
          {prefix && (
            <span class="pointer-events-none absolute left-3 font-mono text-sm font-medium text-[#4B5563]">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={step}
            value={draft}
            onInput={handleNumberInput}
            onBlur={handleBlur}
            class={`w-36 rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] py-1.5 text-right font-mono text-sm font-semibold text-[#14181F] tabular-nums transition focus:border-[#1B4D3E] focus:bg-white focus:outline-none ${
              prefix ? 'pl-7' : 'pl-3'
            } ${suffix ? 'pr-8' : 'pr-3'}`}
          />
          {suffix && (
            <span class="pointer-events-none absolute right-2.5 text-xs font-medium text-[#4B5563]">
              {suffix}
            </span>
          )}
        </div>
      </div>

      <input
        aria-label={`${label} deslizador`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={clampValue(value)}
        onInput={handleRangeInput}
        class="fintech-slider w-full"
      />

      <div class="flex items-center justify-between font-mono text-xs text-[#4B5563] tabular-nums">
        <span>
          Mín: {prefix ? `${prefix} ` : ''}
          {min.toLocaleString(locale)}
          {suffix ? ` ${suffix}` : ''}
        </span>
        {helperText && <span class="hidden font-sans text-[#4B5563] sm:inline">{helperText}</span>}
        <span>
          Máx: {prefix ? `${prefix} ` : ''}
          {max.toLocaleString(locale)}
          {suffix ? ` ${suffix}` : ''}
        </span>
      </div>
    </div>
  );
}
