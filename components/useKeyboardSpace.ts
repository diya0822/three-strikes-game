import { useEffect, useState } from "react";

/** Anything that covers less than this, in pixels, is a browser bar and not a keyboard. */
const KEYBOARD_MIN = 120;

/**
 * The part of the screen above the on-screen keyboard, or null while it's closed.
 * iPhones lay the keyboard over the page and slide the page up, so the page has to fit itself into what's left.
 */
export function useKeyboardSpace() {
  const [space, setSpace] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    const visible = window.visualViewport;
    if (!visible) return;
    const measure = () => {
      const open = visible.scale < 1.05 && document.documentElement.clientHeight - visible.height > KEYBOARD_MIN;
      setSpace(open ? { top: visible.offsetTop, height: visible.height } : null);
    };
    measure();
    visible.addEventListener("resize", measure);
    visible.addEventListener("scroll", measure);
    return () => {
      visible.removeEventListener("resize", measure);
      visible.removeEventListener("scroll", measure);
    };
  }, []);

  return space;
}
