import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { CancelReason } from "./editTypes";

interface InlineNameInputProps {
  depth?: number; // indentation for create rows
  inline?: boolean; // true = sits inside a tree row (rename)
  initialValue: string;
  error: string | null;
  onConfirm: (value: string) => boolean; // true = the edit is finished
  onCancel: (reason: CancelReason) => void;
  onChange: () => void; // called when the user types
}

function InlineNameInput({
  depth = 0,
  inline = false,
  initialValue,
  error,
  onConfirm,
  onCancel,
  onChange,
}: InlineNameInputProps) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);
  // Stops confirm/cancel from running twice (for example Enter, then a blur
  // while the input is being removed).
  const done = useRef(false);

  // Focus on mount and select the part of the name before the extension.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    input.focus();
    const dotIndex = input.value.lastIndexOf(".");
    const end = dotIndex > 0 ? dotIndex : input.value.length;
    input.setSelectionRange(0, end);
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Keys typed here must never reach the explorer's F2/Delete handler.
    e.stopPropagation();

    if (e.key === "Enter") {
      e.preventDefault();
      if (onConfirm(value)) {
        done.current = true;
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      done.current = true;
      onCancel("escape");
    }
  };

  const handleBlur = () => {
    if (done.current) return;
    done.current = true;
    onCancel("blur");
  };

  return (
    <div
      className={`inline-input${inline ? " inline-input--inline" : ""}`}
      style={inline ? undefined : { paddingLeft: `${42 + depth * 16}px` }}
      // Clicks inside the input must not reach the tree row (which would
      // select it and toggle the folder).
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={inputRef}
        className="inline-input__field"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          onChange();
        }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        aria-label="Name"
        aria-invalid={error !== null}
        spellCheck={false}
      />
      {error && (
        <p className="inline-input__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default InlineNameInput;