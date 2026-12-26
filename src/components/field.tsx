import type { ComponentProps, ReactNode } from "react";

type Shared = { label: string; name: string; error?: string; hint?: string };
type Props = Shared & (({ children: ReactNode } & ComponentProps<"select">) | ({ children?: never } & ComponentProps<"input">));

/** A labelled input, or a select when it receives options as children. */
export function Field({ label, name, error, hint, children, ...rest }: Props) {
  const id = `field-${name}`;
  const shared = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children ? (
        <select {...shared} {...(rest as ComponentProps<"select">)}>
          {children}
        </select>
      ) : (
        <input {...shared} {...(rest as ComponentProps<"input">)} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="error">
          {error}
        </p>
      )}
    </div>
  );
}
