/** One flame, 106 tall and standing on 0,0. `fill` is the color of its outer part. */
export function Flame({ fill }: { fill: string }) {
  return (
    <>
      <path d="M0 6C-20 6-31-8-27-27C-23-43-9-50-8-73C-7-84 0-93 7-100C6-83 15-75 22-58C31-38 32-14 19-2C13 4 7 6 0 6Z" fill={fill} />
      <path d="M-1 6C-15 6-22-7-19-22C-16-35-5-41-3-60C2-67 4-70 5-76C8-58 21-44 21-24C21-8 13 6-1 6Z" fill="#ffd93d" />
    </>
  );
}

/** The outer color of a flame. Use it as `url(#id)`. */
export function FlameColor({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#f0641e" />
        <stop offset="0.55" stopColor="#fb9a20" />
        <stop offset="1" stopColor="#ffc52e" />
      </linearGradient>
    </defs>
  );
}
