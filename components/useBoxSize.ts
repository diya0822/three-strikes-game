import { useEffect, useRef, useState } from "react";

/** An element's size, kept up to date, for drawings that must fit it exactly. Zero until it's on screen. */
export function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const observer = new ResizeObserver(([box]) => setSize(box.contentRect));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return { ref, width: size.width, height: size.height };
}
