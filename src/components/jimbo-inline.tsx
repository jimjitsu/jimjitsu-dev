"use client";

import { useRef, useState } from "react";
import { useChat } from "./chat-provider";

/**
 * The sidebar's front door to Jimbo-t. Typing a question or tapping a chip
 * opens the chat (flyout on desktop, sheet on mobile) with it already sent.
 */
export function JimboInline() {
  const { openChat, suggestions, loading } = useChat();
  const [value, setValue] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const ask = (message: string) => {
    // While a reply is pending the chat drops new questions, so keep the text.
    if (!message.trim() || loading) return;
    openChat({ message, opener: inputRef.current, anchor: boxRef.current });
    setValue("");
  };

  return (
    <div
      ref={boxRef}
      data-jimbo-inline
      className="flex flex-col gap-2.5 border-2 border-ink bg-surface pb-3.5"
    >
      <div className="h-1.5 bg-amber" />
      <div className="flex flex-col gap-2.5 px-3.5 pt-1">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-lg leading-5 text-ink">Ask Jimbo-t</span>
          <span className="font-eyebrow text-[10px] font-medium text-ink-muted">
            · my digital twin
          </span>
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(value);
          }}
          className="flex items-center gap-2 border-2 border-ink bg-base py-1 pl-3 pr-1.5 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-amber"
        >
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Ask about Jim…"
            aria-label="Ask Jimbo-t about Jim"
            maxLength={500}
            className="min-w-0 flex-1 bg-transparent py-1 font-mono text-xs text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !value.trim()}
            aria-label="Ask Jimbo-t"
            className="inline-flex size-7 shrink-0 items-center justify-center bg-ink font-eyebrow text-xs font-bold text-[rgb(var(--color-base))] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true">→</span>
          </button>
        </form>

        {suggestions.length > 0 && (
          <ul className="flex flex-col items-start gap-1.5">
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => ask(s)}
                  disabled={loading}
                  className="min-h-11 border border-ink bg-surface px-3 py-1.5 text-left font-mono text-xs text-ink transition-colors hover:bg-ink hover:text-[rgb(var(--color-base))] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-ink lg:min-h-0"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
