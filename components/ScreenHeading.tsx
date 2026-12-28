"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Takes focus when its screen appears, so keyboard and screen reader players start at the top. */
export default function ScreenHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return <h1 ref={ref} tabIndex={-1} className="screen-heading">{children}</h1>;
}
