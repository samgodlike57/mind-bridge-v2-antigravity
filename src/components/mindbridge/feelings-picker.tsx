import { Compass, Grid2x2, Sparkles } from "lucide-react";
import { useState } from "react";

interface FeelingGroup {
  id: string;
  label: string;
  hint: string;
  words: readonly string[];
}

interface QuadrantZone {
  id: "high-unpleasant" | "high-pleasant" | "low-unpleasant" | "low-pleasant";
  title: string;
  axis: string;
  toneClass: string;
  words: readonly string[];
}

const EMOTION_QUADRANTS: readonly QuadrantZone[] = [
  {
    id: "high-unpleasant",
    title: "Tense or Restless",
    axis: "High energy · Heavy",
    toneClass: "quad-tense",
    words: ["Overwhelmed", "Panicky", "Pressured", "Worry-looping", "Irritable"],
  },
  {
    id: "high-pleasant",
    title: "Uplifted or Hopeful",
    axis: "High energy · Bright",
    toneClass: "quad-uplifted",
    words: ["Hopeful", "Relieved", "Proud", "Motivated", "Grateful"],
  },
  {
    id: "low-unpleasant",
    title: "Heavy or Drained",
    axis: "Low energy · Heavy",
    toneClass: "quad-heavy",
    words: ["Burned out", "Lonely", "Sleep-deprived", "Numb", "Disappointed"],
  },
  {
    id: "low-pleasant",
    title: "Calm or Grounded",
    axis: "Low energy · Steady",
    toneClass: "quad-calm",
    words: ["Calm", "Balanced", "Grounded", "Quiet", "Content"],
  },
];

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
  const [viewMode, setViewMode] = useState<"quadrant" | "zones">("quadrant");
  const [activeGroupId, setActiveGroupId] = useState<string>("restless");
  const activeGroup = FEELING_GROUPS.find((g) => g.id === activeGroupId) ?? FEELING_GROUPS[0]!;

  return (
    <div className="feelings-picker glass-inset" aria-label="Interactive feelings explorer">
      <div className="feelings-picker-head">
        <div>
          <strong>Not sure how to put it in words?</strong>
          <span>Tap 1–3 feelings using the 2D Energy × Comfort map or browse all word zones.</span>
        </div>
        <div className="feelings-head-actions">
          <div className="lang-switch" role="group" aria-label="Feelings view mode">
            <button
              type="button"
              className={viewMode === "quadrant" ? "active" : ""}
              onClick={() => setViewMode("quadrant")}
            >
              <Grid2x2 size={12} /> 2D Map
            </button>
            <button
              type="button"
              className={viewMode === "zones" ? "active" : ""}
              onClick={() => setViewMode("zones")}
            >
              <Compass size={12} /> 6 Zones
            </button>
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
      </div>

      {viewMode === "quadrant" ? (
        <div className="emotion-quadrant-wrap">
          <div className="quadrant-axis-top" aria-hidden="true">
            <span>↑ HIGHER ENERGY</span>
          </div>
          <div
            className="emotion-quadrant-grid"
            role="group"
            aria-label="Two-dimensional emotion quadrant map"
          >
            {EMOTION_QUADRANTS.map((quad) => (
              <div key={quad.id} className={`emotion-quad-cell ${quad.toneClass}`}>
                <div className="emotion-quad-head">
                  <strong>{quad.title}</strong>
                  <span>{quad.axis}</span>
                </div>
                <div className="feelings-words-grid">
                  {quad.words.map((word) => {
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
            ))}
          </div>
          <div className="quadrant-axis-bottom" aria-hidden="true">
            <span>← More draining</span>
            <span>↓ LOWER ENERGY</span>
            <span>More steadying →</span>
          </div>
        </div>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}
