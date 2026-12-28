import type { AnswerMode } from "@/game/view";

export const MODES: { value: AnswerMode; label: string }[] = [
  { value: "type", label: "Free type" },
  { value: "choice", label: "Multiple choice" },
];

type Props = {
  mode: AnswerMode;
  onChange: (mode: AnswerMode) => void;
  labelledBy: string;
};

export default function ModeToggle({ mode, onChange, labelledBy }: Props) {
  return (
    <div className="mode-toggle" role="group" aria-labelledby={labelledBy}>
      {MODES.map(({ value, label }) => (
        <button
          key={value}
          aria-pressed={mode === value}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
