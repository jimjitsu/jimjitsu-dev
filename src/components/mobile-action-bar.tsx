"use client";

import { useChat } from "./chat-provider";
import { ResumeLink } from "./resume-link";

interface MobileActionBarProps {
  resumeUrl: string;
  email: string;
}

/**
 * Fixed bottom bar below `lg`: the three things a visitor might want from any
 * page. Replaces the old floating chat button.
 */
export function MobileActionBar({ resumeUrl, email }: MobileActionBarProps) {
  const { openChat } = useChat();

  return (
    <div
      role="group"
      aria-label="Quick actions"
      className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t-2 border-ink bg-base pb-[calc(14px+env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-2.5 lg:hidden"
    >
      <ResumeLink
        href={resumeUrl}
        placement="action-bar"
        className="btn-primary min-w-0 flex-1 justify-center whitespace-nowrap px-2"
      >
        Resume <span aria-hidden="true">↓</span>
      </ResumeLink>
      <a
        href={`mailto:${email}`}
        className="btn-secondary min-w-0 flex-1 justify-center whitespace-nowrap px-2"
      >
        Email
      </a>
      {/* Amber is light in both themes, so the label stays dark rather than
          following --color-ink (which flips to cream in dark mode). */}
      <button
        type="button"
        data-chat-fallback-focus
        onClick={(e) => openChat({ opener: e.currentTarget })}
        className="min-w-0 flex-1 whitespace-nowrap border-2 border-ink bg-amber px-2 py-3 font-eyebrow text-[13px] font-bold text-[#1a1a1a] shadow-[3px_3px_0_0_rgb(var(--color-ink))] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-base active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        Ask Jimbo-t
      </button>
    </div>
  );
}
