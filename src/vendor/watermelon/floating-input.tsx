"use client";
// Adapted from Watermelon UI's Floating Input
// (https://github.com/WatermelonCorp/watermelon-platform,
// src/data/contents/animated-components/floating-input/original.tsx).
// MIT License, Copyright (c) 2026 Watermelon Platform Contributors — see ./LICENSE.
// SNOB changes: underline field instead of a box, controlled value drives the
// floating label (so autofill and typed values both lift it), error message,
// and labels wired with htmlFor/aria-describedby.
import { useId, useState, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface FloatingInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function FloatingInput({ label, error, className, id, value, onFocus, onBlur, onAnimationStart, ...props }: FloatingInputProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const errId = `${inputId}-error`;
  const [focused, setFocused] = useState(false);
  // Browsers fire this keyframe on autofill (see snob.css), before React sees a value.
  const [filled, setFilled] = useState(false);
  const up = focused || filled || String(value ?? "").length > 0;
  return (
    <div className="relative pt-5">
      <input
        id={inputId}
        value={value}
        placeholder=" "
        aria-invalid={!!error}
        aria-describedby={error ? errId : undefined}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        onAnimationStart={(e) => {
          if (e.animationName === "snob-autofill") setFilled(true);
          onAnimationStart?.(e);
        }}
        className={cn(
          "peer block w-full h-11 bg-transparent border-0 border-b-2 border-current rounded-none text-[19px] font-semibold outline-none transition-colors",
          "focus:border-[var(--flare)] aria-[invalid=true]:border-[var(--flare)]",
          className,
        )}
        {...props}
      />
      <label
        htmlFor={inputId}
        className={cn(
          "pointer-events-none absolute left-0 t-label origin-left transition-all duration-200 ease-out",
          up ? "top-0 text-[10px] opacity-70" : "top-[30px] text-[13px] opacity-50",
          focused && "text-[var(--flare)] opacity-100",
        )}
      >
        {label}
      </label>
      {error && (
        <span id={errId} className="block t-label text-flare mt-1.5">
          {error}
        </span>
      )}
    </div>
  );
}
