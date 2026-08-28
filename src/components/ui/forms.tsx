"use client";

import { useEffect, useId, useRef, useState } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

type FieldFrameProps = {
  id?: string | undefined;
  label: string;
  description?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  optional?: boolean | undefined;
  children: (ids: { id: string; describedBy?: string }) => ReactNode;
};

export function FieldFrame({
  id: providedId,
  label,
  description,
  error,
  required,
  optional,
  children,
}: FieldFrameProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy =
    [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="ui-field">
      <label className="ui-label" htmlFor={id}>
        {label}{" "}
        {required ? (
          <span className="ui-required" aria-label="الزامی">
            *
          </span>
        ) : null}
        {optional ? (
          <span className="ui-field-description"> (اختیاری)</span>
        ) : null}
      </label>
      {children({ id, ...(describedBy ? { describedBy } : {}) })}
      {description ? (
        <p className="ui-field-description" id={descriptionId}>
          {description}
        </p>
      ) : null}
      {error ? (
        <p className="ui-field-error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Input({
  label,
  description,
  error,
  required,
  optional,
  id,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & Omit<FieldFrameProps, "children">) {
  return (
    <FieldFrame
      id={id}
      label={label}
      description={description}
      error={error}
      required={required}
      optional={optional}
    >
      {({ id: fieldId, describedBy }) => (
        <input
          id={fieldId}
          className={`ui-input ${className}`.trim()}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
      )}
    </FieldFrame>
  );
}

export function Textarea({
  label,
  description,
  error,
  required,
  optional,
  id,
  className = "",
  defaultValue,
  value,
  onChange,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> &
  Omit<FieldFrameProps, "children">) {
  const [localValue, setLocalValue] = useState(defaultValue ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const renderedValue = value ?? localValue;
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || value !== undefined) return;
    const adoptNativeValue = () => setLocalValue(textarea.value);
    const eventTarget = textarea.form ?? textarea;
    eventTarget.addEventListener("input", adoptNativeValue);
    return () => eventTarget.removeEventListener("input", adoptNativeValue);
  }, [value]);
  return (
    <FieldFrame
      id={id}
      label={label}
      description={description}
      error={error}
      required={required}
      optional={optional}
    >
      {({ id: fieldId, describedBy }) => (
        <textarea
          ref={textareaRef}
          id={fieldId}
          className={`ui-textarea ${className}`.trim()}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          value={renderedValue}
          onChange={(event) => {
            if (value === undefined) setLocalValue(event.currentTarget.value);
            onChange?.(event);
          }}
          {...props}
        />
      )}
    </FieldFrame>
  );
}

export function Select({
  label,
  description,
  error,
  required,
  optional,
  id,
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> &
  Omit<FieldFrameProps, "children">) {
  return (
    <FieldFrame
      id={id}
      label={label}
      description={description}
      error={error}
      required={required}
      optional={optional}
    >
      {({ id: fieldId, describedBy }) => (
        <select
          id={fieldId}
          className={`ui-select ${className}`.trim()}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        >
          {children}
        </select>
      )}
    </FieldFrame>
  );
}

export function Checkbox({
  label,
  description,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  description?: string;
}) {
  return (
    <label className={`ui-choice ${className}`.trim()}>
      <input type="checkbox" {...props} />
      <span>
        <strong>{label}</strong>
        {description ? (
          <>
            <br />
            <span className="ui-field-description">{description}</span>
          </>
        ) : null}
      </span>
    </label>
  );
}

export type RadioOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

export function RadioGroup({
  legend,
  name,
  options,
  required,
  disabled,
}: {
  legend: string;
  name: string;
  options: readonly RadioOption[];
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <fieldset className="ui-control-group" disabled={disabled}>
      <legend className="ui-legend">
        {legend}
        {required ? (
          <span className="ui-required" aria-label="الزامی">
            {" "}
            *
          </span>
        ) : null}
      </legend>
      {options.map((option) => (
        <label className="ui-choice" key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            required={required}
            disabled={option.disabled}
          />
          <span>
            <strong>{option.label}</strong>
            {option.description ? (
              <>
                <br />
                <span className="ui-field-description">
                  {option.description}
                </span>
              </>
            ) : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
