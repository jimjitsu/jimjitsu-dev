"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { BowlingPinIcon } from "./icons";

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

interface Message {
  id: string;
  role: "user" | "jimbot" | "stranger";
  text: string;
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface ApiResponse {
  jimbot?: { text: string; triggered_stranger: boolean };
  stranger?: { text: string };
  error?: string;
}

interface OpenChatOptions {
  /** Sent immediately, so the panel opens with the question already asked. */
  message?: string;
  /** Element that gets focus back when the panel closes. */
  opener?: HTMLElement | null;
  /** Desktop only: the flyout top-aligns with this element. */
  anchor?: HTMLElement | null;
}

interface ChatContextValue {
  open: boolean;
  /** A reply is pending; a new question would be dropped until it lands. */
  loading: boolean;
  suggestions: string[];
  openChat: (opts?: OpenChatOptions) => void;
  closeChat: () => void;
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                   */
/* -------------------------------------------------------------------------- */

const WELCOME =
  "Name's Jimbo-t — Jim Tierney's digital twin, here to talk you through the man's career. Projects, skills, the whole... what-have-you. Ask me anything about Jim.";

const GENERIC_ERROR = "Jimbo-t tripped over the mat.";

/** Matches Tailwind's `lg` — the sidebar/flyout vs header/sheet split. */
const DESKTOP_QUERY = "(min-width: 1024px)";

/** Height the flyout needs below its top edge before we nudge it upward. */
const FLYOUT_MIN_ROOM = 420;

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const ChatContext = createContext<ChatContextValue>({
  open: false,
  loading: false,
  suggestions: [],
  openChat: () => {},
  closeChat: () => {},
});

/** Open, close and read the state of the Jimbo-t chat from any client component. */
export function useChat() {
  return useContext(ChatContext);
}

function subscribeDesktop(callback: () => void) {
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function useIsDesktop() {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  );
}

function isVisible(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el || !el.isConnected) return false;
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
}

/* -------------------------------------------------------------------------- */
/* Bubbles                                                                     */
/* -------------------------------------------------------------------------- */

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] border border-ink bg-surface px-3 py-2 font-mono text-sm text-ink">
        {text}
      </div>
    </div>
  );
}

function JimbotBubble({ text, showLabel = true }: { text: string; showLabel?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      {showLabel && <p className="eyebrow-sm text-ink-muted">Jimbo-t</p>}
      <div className="border-2 border-l-4 border-ink border-l-amber bg-base px-3 py-2 font-mono text-sm text-ink">
        {text}
      </div>
    </div>
  );
}

function StrangerBubble({ text }: { text: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className={`flex flex-col gap-1 transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      <p className="eyebrow-sm text-teal">The Stranger</p>
      <div className="border-2 border-l-4 border-dashed border-ink border-l-teal bg-surface px-3 py-2 font-mono text-sm text-ink">
        {text}
      </div>
    </div>
  );
}

function LoadingBubble() {
  return (
    <div className="flex flex-col gap-1">
      <p className="sr-only">Jimbo-t is typing</p>
      <p className="eyebrow-sm text-ink-muted" aria-hidden="true">
        Jimbo-t
      </p>
      <div className="border-2 border-l-4 border-ink border-l-amber bg-base px-3 py-2">
        <span className="flex items-center gap-1.5">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="inline-block h-1.5 w-1.5 animate-pulse bg-ink-muted"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Provider + panel                                                            */
/* -------------------------------------------------------------------------- */

interface ChatProviderProps {
  children: React.ReactNode;
  /** Suggestion chips, shared by the sidebar box and the panel's empty state. */
  suggestions: string[];
  /** Used for the "Email the real Jim" fallback when the chat API fails. */
  email: string;
}

/**
 * Owns the Jimbo-t conversation and renders its panel. The same panel is a
 * non-modal flyout beside the sidebar on desktop and a modal bottom sheet on
 * mobile; entry points (sidebar box, action bar) open it through `useChat()`.
 */
export function ChatProvider({ children, suggestions, email }: ChatProviderProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasUserMessage, setHasUserMessage] = useState(false);
  const [error, setError] = useState<{ text: string; retryText: string } | null>(null);
  const [flyoutTop, setFlyoutTop] = useState(16);
  const [dragY, setDragY] = useState(0);

  const isDesktop = useIsDesktop();

  const panelRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const loadingRef = useRef(false);
  const dragStartRef = useRef<number | null>(null);
  // history is kept in a ref to avoid stale closure issues in sendMessage
  const historyRef = useRef<ChatTurn[]>([]);
  // Pending Stranger reveal — tracked so a rapid next send can flush it in
  // order instead of letting it land after the user's next message.
  const strangerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingStrangerRef = useRef<string | null>(null);

  const sendMessage = useCallback(async (text: string, opts: { isRetry?: boolean } = {}) => {
    const trimmed = text.trim().slice(0, 500);
    if (!trimmed || loadingRef.current) return;

    // If a Stranger reveal is still pending from the last exchange, flush it
    // now so it lands before the new user message instead of after it.
    if (strangerTimerRef.current) {
      clearTimeout(strangerTimerRef.current);
      strangerTimerRef.current = null;
    }
    if (pendingStrangerRef.current) {
      const pendingText = pendingStrangerRef.current;
      pendingStrangerRef.current = null;
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "stranger", text: pendingText },
      ]);
    }

    setError(null);
    setHasUserMessage(true);

    // A retry re-asks the question that's already on screen.
    if (!opts.isRetry) {
      setInput("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", text: trimmed }]);
    }

    loadingRef.current = true;
    setLoading(true);

    const history = [...historyRef.current];
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20_000);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history }),
        signal: controller.signal,
      });

      const data = (await res.json()) as ApiResponse;

      if (!res.ok || !data.jimbot) {
        // Rate-limit copy tells the visitor to slow down; everything else gets
        // the generic line.
        setError({
          text: res.status === 429 && data.error ? data.error : GENERIC_ERROR,
          retryText: trimmed,
        });
        return;
      }

      const jimbot = data.jimbot;
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "jimbot", text: jimbot.text },
      ]);

      // Update conversation history for next request
      const assistantContent = data.stranger?.text
        ? `[Jimbo-t]: ${jimbot.text}\n[The Stranger]: ${data.stranger.text}`
        : `[Jimbo-t]: ${jimbot.text}`;

      historyRef.current = [
        ...historyRef.current,
        { role: "user" as const, content: trimmed },
        { role: "assistant" as const, content: assistantContent },
      ].slice(-20); // keep last 10 exchanges (20 turns)

      // Delayed Stranger reveal — tracked in refs so the next send can
      // cancel the timer and flush the text in order.
      if (jimbot.triggered_stranger && data.stranger?.text) {
        const strangerText = data.stranger.text;
        pendingStrangerRef.current = strangerText;
        strangerTimerRef.current = setTimeout(() => {
          strangerTimerRef.current = null;
          pendingStrangerRef.current = null;
          setMessages((prev) => [
            ...prev,
            { id: crypto.randomUUID(), role: "stranger", text: strangerText },
          ]);
        }, 800);
      }
    } catch {
      setError({ text: GENERIC_ERROR, retryText: trimmed });
    } finally {
      clearTimeout(timeoutId);
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  const openChat = useCallback(
    (opts: OpenChatOptions = {}) => {
      openerRef.current = opts.opener ?? (document.activeElement as HTMLElement | null);
      if (opts.anchor) {
        const top = opts.anchor.getBoundingClientRect().top;
        setFlyoutTop(Math.max(16, Math.min(top, window.innerHeight - FLYOUT_MIN_ROOM)));
      }
      setDragY(0);
      setOpen(true);
      if (opts.message) void sendMessage(opts.message);
    },
    [sendMessage],
  );

  const closeChat = useCallback(() => {
    setOpen(false);
    // Return focus to whatever opened the panel. If that's now hidden (the
    // sidebar box inside a closed mobile drawer), fall back to the action bar.
    const opener = openerRef.current;
    const fallback = document.querySelector<HTMLElement>("[data-chat-fallback-focus]");
    if (isVisible(opener)) opener.focus();
    else if (isVisible(fallback)) fallback.focus();
  }, []);

  // Auto-scroll on new messages, loading or error.
  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading, error]);

  // Focus the textarea when the panel opens and again when it re-enables after
  // a send (disabled={loading} ejects focus, stranding keyboard users).
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const active = document.activeElement;
    const inside = Boolean(panel && active && panel.contains(active));

    if (isDesktop) {
      // The flyout is non-modal: don't pull focus out of a field elsewhere on
      // the page that the visitor is in the middle of typing in.
      const typingElsewhere =
        !inside &&
        (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) &&
        active.value !== "";
      if (!loading && !typingElsewhere) textareaRef.current?.focus();
      return;
    }

    // The sheet is modal, so focus has to be inside it even while the textarea
    // is disabled (opened with a question already sent).
    if (!loading) textareaRef.current?.focus();
    else if (!inside) panel?.focus();
  }, [open, loading, isDesktop]);

  // Clear any pending Stranger reveal on unmount.
  useEffect(() => {
    return () => {
      if (strangerTimerRef.current) clearTimeout(strangerTimerRef.current);
    };
  }, []);

  // The sheet is modal: lock body scroll behind it. The desktop flyout isn't.
  useEffect(() => {
    if (!open || isDesktop) return;
    return lockBodyScroll();
  }, [open, isDesktop]);

  // Escape closes both. The sheet also traps focus; focusables are recomputed
  // per keydown because the panel's DOM changes while open.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeChat();
        return;
      }
      if (e.key !== "Tab" || isDesktop) return;

      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      // Focus escaped the sheet (or never got in): pull it back.
      if (!panel.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, isDesktop, closeChat]);

  // Desktop flyout: a click anywhere outside it closes it — except in the
  // sidebar box it came out of, where another chip just asks another question.
  useEffect(() => {
    if (!open || !isDesktop) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || panelRef.current?.contains(target)) return;
      if (target.closest("[data-jimbo-inline]")) return;
      setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, isDesktop]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Auto-resize up to 3 lines (~72px)
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 72)}px`;
  };

  // Swipe the sheet down by its handle to dismiss.
  const onHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onHandlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current === null) return;
    setDragY(Math.max(0, e.clientY - dragStartRef.current));
  };
  const onHandlePointerEnd = () => {
    if (dragStartRef.current === null) return;
    dragStartRef.current = null;
    if (dragY > 80) closeChat();
    else setDragY(0);
  };

  const context = useMemo(
    () => ({ open, loading, suggestions, openChat, closeChat }),
    [open, loading, suggestions, openChat, closeChat],
  );

  const charCount = input.length;

  const panelClass = isDesktop
    ? "fixed left-[304px] z-40 w-[380px] shadow-[4px_4px_0_0_rgb(var(--color-ink))]"
    : `fixed inset-x-0 bottom-0 z-[61] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] ${hasUserMessage ? "h-[90dvh]" : "max-h-[90dvh]"}`;

  const panelStyle: React.CSSProperties = isDesktop
    ? { top: flyoutTop, maxHeight: `min(520px, calc(100dvh - ${flyoutTop}px - 16px))` }
    : dragY > 0
      ? { transform: `translateY(${dragY}px)` }
      : {};

  return (
    <ChatContext.Provider value={context}>
      {children}

      {/* Sheet scrim — mobile only. Hidden from AT: Escape and the close button
          are the accessible affordances. */}
      {open && !isDesktop && (
        <button
          type="button"
          onClick={closeChat}
          aria-hidden="true"
          tabIndex={-1}
          className="fixed inset-0 z-[60] bg-ink/20"
        />
      )}

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Chat with Jimbo-t"
          aria-modal={isDesktop ? undefined : true}
          tabIndex={-1}
          style={panelStyle}
          className={`chat-panel-enter flex flex-col border-2 border-ink bg-base outline-none ${panelClass}`}
        >
          {/* Amber accent bar */}
          <div className="h-2 flex-shrink-0 bg-amber" />

          {/* Drag handle — sheet only. */}
          {!isDesktop && (
            <div
              aria-hidden="true"
              onPointerDown={onHandlePointerDown}
              onPointerMove={onHandlePointerMove}
              onPointerUp={onHandlePointerEnd}
              onPointerCancel={onHandlePointerEnd}
              className="absolute left-1/2 top-0 flex h-11 w-24 -translate-x-1/2 touch-none justify-center pt-3.5"
            >
              <span className="h-[5px] w-11 rounded-full bg-ink/30" />
            </div>
          )}

          {/* Header */}
          <div className="flex-shrink-0 border-b-2 border-ink">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <BowlingPinIcon size={16} className="text-teal" />
                <span className="font-display text-xl leading-none text-ink">Jimbo-t</span>
              </div>
              <button
                type="button"
                onClick={closeChat}
                aria-label="Close chat"
                className="-m-3 inline-flex size-11 items-center justify-center text-ink-muted transition hover:text-ink"
              >
                <CloseIcon />
              </button>
            </div>
            <p className="eyebrow-sm px-4 pb-3 text-ink-muted">Ask about Jim&apos;s career</p>
          </div>

          {/* Conversation area — role="log" is a polite live region. */}
          <div
            role="log"
            aria-label="Conversation"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3"
          >
            {/* Static welcome bubble (not in history) */}
            <JimbotBubble text={WELCOME} showLabel={false} />

            {/* Suggested question chips — disappear after first user message */}
            {!hasUserMessage && suggestions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void sendMessage(s)}
                    className="min-h-11 border border-ink bg-surface px-3 py-1.5 font-mono text-xs text-ink transition-colors hover:bg-ink hover:text-[rgb(var(--color-base))] lg:min-h-0"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Message history */}
            {messages.map((msg) => {
              if (msg.role === "user") return <UserBubble key={msg.id} text={msg.text} />;
              if (msg.role === "stranger") return <StrangerBubble key={msg.id} text={msg.text} />;
              return <JimbotBubble key={msg.id} text={msg.text} />;
            })}

            {loading && <LoadingBubble />}

            {error && !loading && (
              <div className="border-2 border-l-4 border-ink border-l-red bg-base px-3 py-2 font-mono text-sm text-ink">
                <p>
                  {error.text}{" "}
                  <button
                    type="button"
                    onClick={() => void sendMessage(error.retryText, { isRetry: true })}
                    className="underline decoration-amber decoration-2 underline-offset-4"
                  >
                    Try again?
                  </button>
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  Or{" "}
                  <a
                    href={`mailto:${email}`}
                    className="text-ink underline decoration-amber decoration-2 underline-offset-4"
                  >
                    email the real Jim
                  </a>
                  .
                </p>
              </div>
            )}

            <div ref={scrollAnchorRef} />
          </div>

          {/* Input area */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-shrink-0 items-end gap-2 border-t-2 border-ink p-3"
          >
            <div className="flex flex-1 flex-col gap-1">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleTextareaChange}
                onKeyDown={handleKeyDown}
                placeholder="Ask about Jim's career..."
                aria-label="Message Jimbo-t"
                rows={1}
                maxLength={500}
                disabled={loading}
                className="w-full resize-none bg-base font-mono text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-50"
              />
              {charCount > 400 && (
                <p className="eyebrow-sm self-end text-ink-muted">{charCount}/500</p>
              )}
            </div>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-primary flex-shrink-0 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </ChatContext.Provider>
  );
}
