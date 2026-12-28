export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
