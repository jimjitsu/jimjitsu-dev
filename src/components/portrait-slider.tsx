"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export interface PortraitSliderProps {
  serious: { src: string; alt: string };
  notSerious: { src: string; alt: string };
  /** Captions for the serious end, the middle and the not-serious end. */
  captions: readonly [string, string, string];
}

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

/**
 * Before/after portrait. One value (0 = serious, 100 = not serious) drives the
 * divider, the clip and the caption; dragging the photo and the native range
 * input both set it. The range is the accessible control — the photo handle is
 * a pointer affordance only.
 *
 * The not-serious photo is the clipped top layer, revealed from the left as
 * the value grows, so the divider always sits under the range thumb.
 */
export function PortraitSlider({ serious, notSerious, captions }: PortraitSliderProps) {
  const [pos, setPos] = useState(50);
  const frameRef = useRef<HTMLDivElement>(null);
  // `active` is false while a touch could still turn out to be a page scroll.
  const drag = useRef<{ startX: number; active: boolean } | null>(null);

  const caption = pos <= 20 ? captions[0] : pos >= 80 ? captions[2] : captions[1];

  function setFromPointer(clientX: number) {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPos(clamp(((clientX - rect.left) / rect.width) * 100));
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const steps: Record<string, number> = {
      ArrowRight: 5,
      ArrowUp: 5,
      ArrowLeft: -5,
      ArrowDown: -5,
      PageUp: 20,
      PageDown: -20,
    };
    const step = steps[event.key];
    if (step === undefined) return; // Home / End are native.
    event.preventDefault();
    setPos((current) => clamp(current + step));
  }

  return (
    <div
      className="portrait-slider flex w-full flex-col gap-3 md:w-[272px]"
      style={{ "--pos": `${pos}%` } as React.CSSProperties}
    >
      {/* touch-action: pan-y keeps vertical page scroll but hands horizontal
          drags to the slider instead of the browser. */}
      <div
        ref={frameRef}
        onPointerDown={(event) => {
          if (event.button !== 0) return; // not right/middle click
          event.currentTarget.setPointerCapture(event.pointerId);
          // A mouse press moves the divider at once. A touch waits: it may be
          // the start of a vertical page scroll, which the browser reports as
          // pointercancel, and must not move the divider.
          const active = event.pointerType !== "touch";
          drag.current = { startX: event.clientX, active };
          if (active) setFromPointer(event.clientX);
        }}
        onPointerMove={(event) => {
          const state = drag.current;
          if (!state) return;
          if (!state.active) {
            if (Math.abs(event.clientX - state.startX) < 8) return;
            state.active = true;
          }
          setFromPointer(event.clientX);
        }}
        onPointerUp={(event) => {
          // A touch that never moved sideways is a tap: jump to it.
          if (drag.current && !drag.current.active) setFromPointer(event.clientX);
          drag.current = null;
        }}
        onPointerCancel={() => (drag.current = null)}
        className="relative aspect-[342/400] w-full cursor-ew-resize touch-pan-y select-none overflow-hidden border-2 border-ink bg-surface shadow-[3px_3px_0_0_rgb(var(--color-ink))] md:aspect-[272/330]"
      >
        <Image
          src={serious.src}
          alt={serious.alt}
          fill
          priority
          draggable={false}
          sizes="(min-width: 768px) 272px, 100vw"
          aria-hidden={pos >= 80 ? true : undefined}
          className="object-cover"
        />
        <Image
          src={notSerious.src}
          alt={notSerious.alt}
          fill
          draggable={false}
          sizes="(min-width: 768px) 272px, 100vw"
          aria-hidden={pos <= 20 ? true : undefined}
          className="portrait-slider-js object-cover [clip-path:inset(0_calc(100%-var(--pos))_0_0)]"
        />
        <div
          aria-hidden="true"
          className="portrait-slider-js absolute inset-y-0 left-[var(--pos)] w-[3px] -translate-x-1/2 bg-ink"
        />
        <div
          aria-hidden="true"
          className="portrait-slider-js absolute left-[var(--pos)] top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-base font-eyebrow text-[16px] font-bold text-ink shadow-[3px_3px_0_0_rgb(var(--color-ink))]"
        >
          ⟷
        </div>
      </div>

      <div className="portrait-slider-js flex items-center gap-2.5 font-eyebrow text-[10px] font-medium text-ink">
        <span aria-hidden="true">Serious</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(event) => setPos(clamp(Number(event.target.value)))}
          onKeyDown={onKeyDown}
          aria-label="Portrait: serious to not serious"
          aria-valuetext={caption}
          className="portrait-range min-w-0 flex-1"
        />
        <span aria-hidden="true" className="whitespace-nowrap">
          Not serious
        </span>
      </div>

      <p className="portrait-slider-js text-[13px] font-medium italic leading-5 text-ink">
        &ldquo;{caption}&rdquo;
      </p>

      {/* Without JS the slider can't move: show the serious photo only. */}
      <noscript>
        <style>{`.portrait-slider-js{display:none!important}`}</style>
      </noscript>
    </div>
  );
}
