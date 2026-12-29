import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MindBridgeLayout } from "@/components/mindbridge/layout";

export const Route = createFileRoute("/sounds")({
  head: () => ({ meta: [{ title: "Calm Soundscapes — MindBridge" }] }),
  component: SoundsPage,
});

type SoundId = "brown" | "pink" | "green" | "white" | "ocean" | "drone";
type Filter = "All" | "Focus" | "Anxiety" | "Sleep" | "Stress";
type Timer = "off" | "5" | "10" | "20";

interface SoundPreset {
  id: SoundId;
  name: string;
  bestFor: string;
  tags: readonly string[];
  filter: Exclude<Filter, "All">;
  accent: string;
}

interface AudioGraph {
  context: AudioContext;
  master: GainNode;
  nodes: AudioScheduledSourceNode[];
}

const SOUNDS: readonly SoundPreset[] = [
  {
    id: "brown",
    name: "Brown Noise",
    bestFor: "Deep Focus, Studying & Quieting Racing Thoughts",
    tags: ["Focus", "Overthinking"],
    filter: "Focus",
    accent: "sage",
  },
  {
    id: "pink",
    name: "Pink Noise",
    bestFor: "Deep Sleep, Winding Down & Light Reading",
    tags: ["Sleep", "Relaxation"],
    filter: "Sleep",
    accent: "lilac",
  },
  {
    id: "green",
    name: "Green Noise",
    bestFor: "Anxiety Relief, Grounding & Feeling Overwhelmed",
    tags: ["Anxiety", "Grounding"],
    filter: "Anxiety",
    accent: "sage",
  },
  {
    id: "white",
    name: "White Noise",
    bestFor: "Blocking Background Distractions & Exam/Work Focus",
    tags: ["Distraction Blocking", "Focus"],
    filter: "Focus",
    accent: "ocean",
  },
  {
    id: "ocean",
    name: "Gentle Ocean Wash",
    bestFor: "Stress Relief & Paced Breathing",
    tags: ["Stress", "Breathing"],
    filter: "Stress",
    accent: "ocean",
  },
  {
    id: "drone",
    name: "432 Hz Calm Drone",
    bestFor: "Meditation, Emotional Reset & Quiet Reflection",
    tags: ["Meditation", "Calm Reset"],
    filter: "Anxiety",
    accent: "oat",
  },
] as const;

function makeNoiseBuffer(context: AudioContext, kind: SoundId) {
  const length = context.sampleRate * 6;
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    let brown = 0;
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (kind === "brown") {
        brown = (brown + 0.02 * white) / 1.02;
        data[i] = brown * 3.5;
      } else if (kind === "pink") {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      } else {
        data[i] = white;
      }
    }
  }
  return buffer;
}

function rampGain(gain: GainNode, context: AudioContext, value: number, duration = 0.8) {
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(value, now + duration);
}

function SoundsPage() {
  const [playing, setPlaying] = useState(false);
  const [soundId, setSoundId] = useState<SoundId>("brown");
  const [filter, setFilter] = useState<Filter>("All");
  const [volume, setVolume] = useState(0.65);
  const [muted, setMuted] = useState(false);
  const [timer, setTimer] = useState<Timer>("off");
  const graphRef = useRef<AudioGraph | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeSound = SOUNDS.find((sound) => sound.id === soundId) ?? SOUNDS[0]!;
  const visibleSounds = useMemo(
    () => SOUNDS.filter((sound) => filter === "All" || sound.filter === filter),
    [filter],
  );

  useEffect(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    if (!playing || timer === "off") return;
    timerRef.current = window.setTimeout(
      () => {
        stopAudio();
        setPlaying(false);
      },
      Number(timer) * 60 * 1000,
    );
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [playing, timer]);

  useEffect(
    () => () => {
      const graph = graphRef.current;
      graphRef.current = null;
      if (!graph) return;
      rampGain(graph.master, graph.context, 0, 0.2);
      window.setTimeout(() => {
        graph.nodes.forEach((node) => {
          try {
            node.stop();
          } catch {
            // Already stopped.
          }
          node.disconnect();
        });
        graph.context.close().catch(() => undefined);
      }, 220);
    },
    [],
  );

  function stopAudio() {
    const graph = graphRef.current;
    graphRef.current = null;
    if (!graph) return;
    rampGain(graph.master, graph.context, 0, 0.45);
    window.setTimeout(() => {
      graph.nodes.forEach((node) => {
        try {
          node.stop();
        } catch {
          // Already stopped.
        }
        node.disconnect();
      });
      graph.context.close().catch(() => undefined);
    }, 480);
  }

  function createGraph(sound: SoundPreset) {
    const context = new AudioContext();
    const master = context.createGain();
    const nodes: AudioScheduledSourceNode[] = [];
    master.gain.value = 0;
    master.connect(context.destination);

    if (sound.id === "drone") {
      [432, 216, 648, 864].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = index % 2 === 0 ? "sine" : "triangle";
        oscillator.frequency.value = frequency;
        gain.gain.value = [0.018, 0.012, 0.006, 0.003][index]!;
        oscillator.connect(gain);
        gain.connect(master);
        oscillator.start();
        nodes.push(oscillator);
      });
    } else {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const noiseGain = context.createGain();
      source.buffer = makeNoiseBuffer(context, sound.id);
      source.loop = true;
      filter.type = sound.id === "green" ? "bandpass" : "lowpass";
      filter.frequency.value =
        sound.id === "brown"
          ? 420
          : sound.id === "green"
            ? 520
            : sound.id === "white"
              ? 5200
              : sound.id === "ocean"
                ? 780
                : 4200;
      filter.Q.value = sound.id === "green" ? 0.55 : 0.35;
      noiseGain.gain.value = sound.id === "brown" ? 0.24 : sound.id === "pink" ? 0.18 : 0.12;
      source.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(master);
      source.start();
      nodes.push(source);

      if (sound.id === "ocean") {
        const lfo = context.createOscillator();
        const lfoGain = context.createGain();
        lfo.frequency.value = 0.12;
        lfoGain.gain.value = 260;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        nodes.push(lfo);
      }
    }

    graphRef.current = { context, master, nodes };
    rampGain(master, context, muted ? 0 : volume * 0.42);
  }

  async function startAudio(sound = activeSound) {
    if (graphRef.current) stopAudio();
    createGraph(sound);
    const context = graphRef.current?.context;
    if (context?.state === "suspended") await context.resume();
    setPlaying(true);
  }

  async function togglePlayback() {
    if (playing) {
      stopAudio();
      setPlaying(false);
      return;
    }
    await startAudio();
  }

  async function selectSound(sound: SoundPreset) {
    setSoundId(sound.id);
    if (!playing) return;
    stopAudio();
    window.setTimeout(() => void startAudio(sound), 480);
  }

  function updateVolume(next: number) {
    setVolume(next);
    setMuted(next === 0);
    const graph = graphRef.current;
    if (graph) rampGain(graph.master, graph.context, next === 0 ? 0 : next * 0.42);
  }

  function toggleMute() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    const graph = graphRef.current;
    if (graph) rampGain(graph.master, graph.context, nextMuted ? 0 : volume * 0.42);
  }

  return (
    <MindBridgeLayout active="home">
      <main className="sounds-page">
        <Link to="/" className="sounds-back">
          <ArrowLeft size={15} /> Back to Home
        </Link>

        <section className="sounds-feature" aria-label="Selected calm soundscape">
          <div className={`sounds-orb ${activeSound.accent}${playing ? " playing" : ""}`}>
            <div>
              <span>{playing ? "Breathing" : "Ready"}</span>
              <strong>{activeSound.name}</strong>
            </div>
          </div>
          <h1>{activeSound.name}</h1>
          <p>Best for: {activeSound.bestFor}</p>
          <div className="sounds-controls">
            <button type="button" onClick={() => void togglePlayback()}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={muted ? 0 : volume}
              onChange={(event) => updateVolume(Number(event.target.value))}
              aria-label="Calm sound volume"
            />
            <select
              value={timer}
              onChange={(event) => setTimer(event.target.value as Timer)}
              aria-label="Sleep timer"
            >
              <option value="off">Off</option>
              <option value="5">5m</option>
              <option value="10">10m</option>
              <option value="20">20m</option>
            </select>
          </div>
        </section>

        <div className="sounds-filters" aria-label="Filter calming sounds">
          {(["All", "Focus", "Anxiety", "Sleep", "Stress"] as const).map((item) => (
            <button
              type="button"
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <section className="sounds-grid" aria-label="Calming noises">
          {visibleSounds.map((sound) => (
            <button
              type="button"
              key={sound.id}
              className={`sound-card ${sound.accent}${sound.id === soundId ? " active" : ""}`}
              onClick={() => void selectSound(sound)}
            >
              <span className="sound-card-title">
                {sound.name}
                {sound.id === soundId && playing && <i>Playing</i>}
              </span>
              <span>Best for: {sound.bestFor}</span>
              <span className="sound-tags">
                {sound.tags.map((tag) => (
                  <b key={tag}>{tag}</b>
                ))}
              </span>
            </button>
          ))}
        </section>
      </main>
    </MindBridgeLayout>
  );
}
