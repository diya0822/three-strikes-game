"use client";

import { useRef, useState, type PointerEvent } from "react";
import { STRIKE_PX, STRIKE_SHARE_OF_WIDTH } from "@/game/config";
import { prefersReducedMotion, wait } from "./motion";

/** Heights in pixels from the top of the drag area. They match globals.css. */
const REST_Y = 34;
const STRIKER_TOP = 104;
const STRIP_MIDDLE = 179;
/** The burning head is held up here, just left of center, so the stick slants clear of the "Lit!" label. */
const LIT_Y = 62;
const LIT_LEFT_OF_CENTER = 20;
/** The center of the match head inside the drawing, which is shown 78px by 234px. */
const HEAD = { x: 39, y: 197.6 };

type Props = { lit: boolean; onStrike: () => void };

/** The matchbook's stapled flap, with a match to strike on it. Drag the match across the striker to light it. The link plays the same strike for anyone who can't drag. */
export default function Striker({ lit, onStrike }: Props) {
  /** Where the match head is, or null while the match lies flat above the flap. */
  const [head, setHead] = useState<{ x: number; y: number } | null>(null);
  const [glide, setGlide] = useState<"none" | "return" | "swipe" | "lift">("none");
  const areaRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; x: number; travel: number } | null>(null);
  const busy = useRef(false);

  function light() {
    drag.current = null;
    busy.current = true;
    // Lift off the strip; the CSS turns the match head-up at the same time.
    setGlide("lift");
    setHead({ x: areaRef.current!.clientWidth / 2 - LIT_LEFT_OF_CENTER, y: LIT_Y });
    onStrike();
  }

  function headAt(event: PointerEvent) {
    const area = areaRef.current!.getBoundingClientRect();
    return {
      x: Math.min(Math.max(event.clientX - area.left, 0), area.width),
      y: Math.min(Math.max(event.clientY - area.top, REST_Y), STRIP_MIDDLE),
      width: area.width,
    };
  }

  function pickUp(event: PointerEvent) {
    if (busy.current || drag.current || event.button !== 0) return;
    if ((event.target as Element).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = headAt(event);
    drag.current = { pointer: event.pointerId, x, travel: 0 };
    setGlide("none");
    setHead({ x, y });
  }

  function move(event: PointerEvent) {
    const current = drag.current;
    if (current?.pointer !== event.pointerId) return;
    const { x, y, width } = headAt(event);
    if (y > STRIKER_TOP) current.travel += Math.abs(x - current.x);
    current.x = x;
    setHead({ x, y });
    if (current.travel >= Math.min(STRIKE_PX, width * STRIKE_SHARE_OF_WIDTH)) light();
  }

  function letGo(event: PointerEvent) {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    setGlide("return");
    setHead(null);
  }

  async function strikeForMe() {
    if (busy.current) return;
    busy.current = true;
    const width = areaRef.current!.clientWidth;
    if (!prefersReducedMotion()) {
      setGlide("return");
      setHead({ x: width * 0.15, y: STRIP_MIDDLE });
      await wait(280);
      setGlide("swipe");
      setHead({ x: width * 0.85, y: STRIP_MIDDLE });
      await wait(340);
    }
    light();
  }

  return (
    <div className="strike">
      <div
        ref={areaRef}
        className="strike-area"
        data-lit={lit}
        onPointerDown={pickUp}
        onPointerMove={move}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      >
        <div className="striker">
          <div className="staple" />
          <span role="status">{lit ? "Lit!" : "Strike here to start"}</span>
          <div className="strip" />
        </div>
        <button className="link-button" onClick={strikeForMe} aria-disabled={lit}>
          Drag the match across the striker, or tap here
        </button>
        <div
          className="match"
          data-glide={glide}
          data-resting={head === null}
          style={head ? { transform: `translate(${head.x - HEAD.x}px, ${head.y - HEAD.y}px)` } : undefined}
        >
          <svg width="78" height="234" viewBox="0 0 60 180" aria-hidden="true">
            {/* The flames thin out toward the bottom, so the burnt head shows through. */}
            <defs>
              <linearGradient id="char" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0.2" stopColor="#1d1311" />
                <stop offset="1" stopColor="#1d1311" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="fire" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e8501a" />
                <stop offset="0.5" stopColor="#f7861f" />
                <stop offset="0.72" stopColor="#f7861f" stopOpacity="0.3" />
                <stop offset="1" stopColor="#f7861f" stopOpacity="0.25" />
              </linearGradient>
              <linearGradient id="fire-core" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0.35" stopColor="#ffd24a" />
                <stop offset="0.65" stopColor="#ffd24a" stopOpacity="0.12" />
                <stop offset="1" stopColor="#ffd24a" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="glow">
                <stop offset="0" stopColor="#ffb347" stopOpacity="0.55" />
                <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
              </radialGradient>
            </defs>
            {lit && <circle cx="30" cy="152" r="66" fill="url(#glow)" />}
            <rect x="25" y="0" width="10" height="150" rx="2" fill="#e8c48a" stroke="#3c191d" strokeWidth="2" />
            <rect className="charred" x="24" y="102" width="12" height="48" fill="url(#char)" />
            <ellipse className="match-head" cx="30" cy="152" rx="11" ry="16" stroke="#3c191d" strokeWidth="2" />
            {/* Turns opposite to the match, so the flame always points up. */}
            <g className="flame-upright">
              {lit && (
                <g transform="translate(0 50)">
                  <g className="flame">
                    <path d="M30 125C9 125 4 104 12 87C18 73 28 62 28 32C41 50 57 72 55 97C54 116 45 125 30 125z" fill="url(#fire)" />
                    <path d="M30 121C17 121 14 107 19 95C23 85 30 77 30 59C40 72 47 87 46 101C45 114 40 121 30 121z" fill="url(#fire-core)" />
                  </g>
                </g>
              )}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
