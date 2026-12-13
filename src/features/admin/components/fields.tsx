import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { focusRing } from "./ui";

const inputClass =
  "block w-full rounded-control border border-ink-muted bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15";

const labelClass = "mb-1.5 block text-xs font-semibold text-ink";

function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  const list = ids.filter(Boolean).join(" ");
  return list || undefined;
}

function FieldMessages({ hintId, hint, errorId, error }: { hintId: string; hint?: ReactNode; errorId: string; error?: string }) {
  return (
    <>
      {hint && <p id={hintId} className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
      {error && <p id={errorId} className="mt-1.5 text-xs font-medium text-ink">{error}</p>}
    </>
  );
}

type NativeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange" | "required">;

interface TextFieldProps extends NativeInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
}

/** Labelled text input. Uses `aria-required` instead of `required` so forms control validation (noValidate). */
export function TextField({ label, value, onChange, required, hint, error, className, ...rest }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <span className="text-ink-muted" aria-hidden="true">*</span>}
      </label>
      <input
        {...rest}
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint !== undefined && hintId, error && errorId)}
        className={`${inputClass} ${error ? "border-marka bg-marka-tint" : ""} read-only:bg-road-white read-only:text-ink-muted`}
      />
      <FieldMessages hintId={hintId} hint={hint} errorId={errorId} error={error} />
    </div>
  );
}

interface ChoiceOption<V extends string> {
  value: V;
  label: string;
}

interface RadioGroupFieldProps<V extends string> {
  legend: string;
  value: V;
  options: readonly ChoiceOption<V>[];
  onChange: (value: V) => void;
  hint?: ReactNode;
  error?: string;
}

export function RadioGroupField<V extends string>({ legend, value, options, onChange, hint, error }: RadioGroupFieldProps<V>) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <fieldset aria-describedby={describedBy(hint !== undefined && hintId, error && errorId)}>
      <legend className={labelClass}>{legend}</legend>
      <div className="mt-1 flex flex-wrap gap-4">
        {options.map((option) => (
          <label key={option.value} className="inline-flex items-center gap-2 text-sm text-ink">
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className={`h-4 w-4 accent-asphalt ${focusRing}`}
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldMessages hintId={hintId} hint={hint} errorId={errorId} error={error} />
    </fieldset>
  );
}

interface SelectFieldProps<V extends string> {
  label: string;
  value: V;
  options: readonly ChoiceOption<V>[];
  onChange: (value: V) => void;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function SelectField<V extends string>({
  label, value, options, onChange, hint, error, required, disabled, className,
}: SelectFieldProps<V>) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <span className="text-ink-muted" aria-hidden="true">*</span>}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as V)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint !== undefined && hintId, error && errorId)}
        className={`${inputClass} ${error ? "border-marka bg-marka-tint" : ""}`}
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <FieldMessages hintId={hintId} hint={hint} errorId={errorId} error={error} />
    </div>
  );
}

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  error?: string;
  rows?: number;
  required?: boolean;
  disabled?: boolean;
}

export function TextAreaField({ label, value, onChange, hint, error, rows = 3, required, disabled }: TextAreaFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <span className="text-ink-muted" aria-hidden="true">*</span>}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint !== undefined && hintId, error && errorId)}
        className={`${inputClass} ${error ? "border-marka bg-marka-tint" : ""}`}
      />
      <FieldMessages hintId={hintId} hint={hint} errorId={errorId} error={error} />
    </div>
  );
}
