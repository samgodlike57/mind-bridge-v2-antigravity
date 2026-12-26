import { Sparkles } from "lucide-react";
import { useState } from "react";

interface FeelingGroup {
  id: string;
  label: string;
  hint: string;
  words: readonly string[];
}

const FEELING_GROUPS: readonly FeelingGroup[] = [
  {
    id: "heavy",
    label: "Heavy or Sad",
    hint: "Low energy, hurt, or quiet weight",
    words: ["Lonely", "Disappointed", "Left out", "Tearful", "Hopeless", "Homesick"],
  },
  {
    id: "restless",
    label: "Restless or Anxious",
    hint: "Mind racing, tense, or worried",
    words: ["Overwhelmed", "On edge", "Pressured", "Worry-looping", "Uneasy", "Panicky"],
  },
  {
    id: "foggy",
    label: "Foggy or Drained",
    hint: "Tired, blank, or low battery",
    words: ["Burned out", "Numb", "Sleep-deprived", "Unmotivated", "Scattered", "Slow"],
  },
  {
    id: "frustrated",
    label: "Frustrated",
    hint: "Irritated, stuck, or misunderstood",
    words: ["Annoyed", "Unheard", "Stuck", "Impatient", "Self-critical", "Tense"],
  },
  {
    id: "steady",
    label: "Calm or Steady",
    hint: "Neutral, grounded, or breathing room",
    words: ["Calm", "Balanced", "Grounded", "Okay", "Quiet", "Present"],
  },
  {
    id: "warm",
    label: "Warm or Hopeful",
    hint: "Lighter moments, proud, or thankful",
    words: ["Relieved", "Proud", "Grateful", "Supported", "Hopeful", "Content"],
  },
];

interface FeelingsPickerProps {
  selectedWords: string[];
  onToggleWord: (word: string) => void;
  onStartChatWithFeelings?: (words: string[]) => void;
}

export function FeelingsPicker({
  selectedWords,
  onToggleWord,
  onStartChatWithFeelings,
}: FeelingsPickerProps) {
  const [activeGroupId, setActiveGroupId] = useState<string>("restless");
  const activeGroup = FEELING_GROUPS.find((g) => g.id === activeGroupId) ?? FEELING_GROUPS[0]!;

  return (
    <div className="feelings-picker glass-inset" aria-label="Interactive feelings explorer">
      <div className="feelings-picker-head">
        <div>
          <strong>Not sure how to put it in words?</strong>
          <span>Pick an energy zone, then tap 1–3 feelings that match.</span>
        </div>
        {selectedWords.length > 0 && onStartChatWithFeelings && (
          <button
            type="button"
            className="mini-action-link"
            onClick={() => onStartChatWithFeelings(selectedWords)}
          >
            <Sparkles size={13} /> Reflect on these
          </button>
        )}
      </div>

      <div className="feelings-zones-row" role="tablist" aria-label="Feeling zones">
        {FEELING_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            role="tab"
            aria-selected={group.id === activeGroupId}
            className={`feelings-zone-btn${group.id === activeGroupId ? " active" : ""}`}
            onClick={() => setActiveGroupId(group.id)}
          >
            <strong>{group.label}</strong>
            <span>{group.hint}</span>
          </button>
        ))}
      </div>

      <div
        className="feelings-words-grid"
        role="group"
        aria-label={`${activeGroup.label} feelings`}
      >
        {activeGroup.words.map((word) => {
          const isSelected = selectedWords.includes(word);
          return (
            <button
              key={word}
              type="button"
              aria-pressed={isSelected}
              className={`tag-chip${isSelected ? " active" : ""}`}
              onClick={() => onToggleWord(word)}
            >
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
}
