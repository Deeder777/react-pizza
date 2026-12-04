import type { InputHTMLAttributes } from 'react';

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  error?: string;
  hint?: string;
};

// A labelled input with its validation message underneath. The message is
// linked with aria-describedby so screen readers read it out too.
function FormField({ label, name, error, hint, className = '', ...inputProps }: FormFieldProps) {
  const messageId = `${name}-message`;
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input
        name={name}
        className={`input ${error ? 'input-error' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
        {...inputProps}
      />
      {error ? (
        <span id={messageId} className="mt-1 block text-xs text-red-600">
          {error}
        </span>
      ) : (
        hint && (
          <span id={messageId} className="mt-1 block text-xs text-gray-text">
            {hint}
          </span>
        )
      )}
    </label>
  );
}

export default FormField;
