/** The label never names the restaurant, so it can't give the answer away. */
export default function MatchbookCover({ src }: { src: string }) {
  return <img className="matchbook-photo" src={src} alt="Mystery matchbook cover" draggable={false} />;
}
