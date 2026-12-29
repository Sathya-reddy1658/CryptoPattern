"use client";

import { useId } from "react";
import { readNumber } from "@/lib/ui/money";

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  prefix?: string;
  suffix?: string;
  invalid?: string;
}

/** Number box that accepts Indian commas and opens the number pad on a phone. */
export function NumberField({ label, value, onChange, hint, prefix, suffix, invalid }: Props) {
  const id = useId();
  const bad = value.trim() !== "" && Number.isNaN(readNumber(value));
  return (
    <div>
      <label htmlFor={id} className="block font-bold">
        {label}
      </label>
      <div className="relative mt-1.5">
        {prefix && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-xl font-semibold text-[var(--ink)]">{prefix}</span>}
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={bad}
          aria-describedby={hint || bad ? `${id}-hint` : undefined}
          className={`field ${prefix ? "pl-9" : ""} ${suffix ? "pr-10" : ""}`}
        />
        {suffix && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-xl font-semibold text-[var(--ink)]">{suffix}</span>}
      </div>
      {(hint || bad) && (
        <p id={`${id}-hint`} className={`mt-1.5 text-base ${bad ? "font-semibold text-down" : "text-muted"}`}>
          {bad ? invalid : hint}
        </p>
      )}
    </div>
  );
}
