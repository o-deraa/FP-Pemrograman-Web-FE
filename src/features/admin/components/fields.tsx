import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { focusRing } from "./ui";

const inputClass = `mt-1 block h-10 w-full rounded-control border bg-kapur-0 px-3 text-sm text-kapur-900 placeholder:text-kapur-500 ${focusRing}`;

function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  const list = ids.filter(Boolean).join(" ");
  return list || undefined;
}

function FieldMessages({ hintId, hint, errorId, error }: { hintId: string; hint?: ReactNode; errorId: string; error?: string }) {
  return (
    <>
      {hint && <p id={hintId} className="mt-1 text-xs text-kapur-500">{hint}</p>}
      {error && <p id={errorId} className="mt-1 text-sm font-medium text-st-invalid-fg">{error}</p>}
    </>
  );
}

function FieldLabel({ htmlFor, label, required }: { htmlFor: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-kapur-900">
      {label}
      {required && <span className="text-st-invalid-fg" aria-hidden="true"> *</span>}
    </label>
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
      <FieldLabel htmlFor={id} label={label} required={required} />
      <input
        {...rest}
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint !== undefined && hintId, error && errorId)}
        className={`${inputClass} ${error ? "border-st-invalid-fg" : "border-kapur-300"} read-only:bg-kapur-100`}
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
      <legend className="text-sm font-medium text-kapur-900">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-4">
        {options.map((option) => (
          <label key={option.value} className="inline-flex items-center gap-2 text-sm text-kapur-900">
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className={`h-4 w-4 accent-laut-600 ${focusRing}`}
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
      <FieldLabel htmlFor={id} label={label} required={required} />
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as V)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint !== undefined && hintId, error && errorId)}
        className={`${inputClass} ${error ? "border-st-invalid-fg" : "border-kapur-300"}`}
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
      <FieldLabel htmlFor={id} label={label} required={required} />
      <textarea
        id={id}
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint !== undefined && hintId, error && errorId)}
        className={`${inputClass} h-auto py-2 ${error ? "border-st-invalid-fg" : "border-kapur-300"}`}
      />
      <FieldMessages hintId={hintId} hint={hint} errorId={errorId} error={error} />
    </div>
  );
}
