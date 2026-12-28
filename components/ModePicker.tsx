import type { AnswerMode } from "@/game/view";
import { MODES } from "./ModeToggle";

type Props = { mode: AnswerMode; onChange: (mode: AnswerMode) => void; disabled: boolean };

/** The start screen's dropdown. Phones open their own list for it. */
export default function ModePicker({ mode, onChange, disabled }: Props) {
  return (
    <label className="mode-picker">
      How do you want to answer?
      <select value={mode} disabled={disabled} onChange={(event) => onChange(event.target.value as AnswerMode)}>
        {MODES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
  );
}
