import type { CSSProperties } from "react";
import type { AssistantState } from "../types.js";

interface AssistantInterfaceProps {
  assistantState: AssistantState;
  onToggle: () => void;
}

interface ParticleStyle extends CSSProperties {
  "--angle": string;
  "--distance": string;
  "--size": string;
  "--delay": string;
  "--duration": string;
}

const particles = Array.from({ length: 76 }, (_, index) => ({
  angle: (index * 137.508) % 360,
  distance: 184 + ((index * 53) % 172),
  size: index % 11 === 0 ? 3 : index % 4 === 0 ? 2 : 1,
  delay: `${(index % 23) * -0.29}s`,
  duration: `${3.2 + (index % 7) * 0.8}s`
}));

const stateLabels: Record<AssistantState, string> = {
  idle: "EN ESPERA",
  listening: "ESCUCHANDO",
  thinking: "PROCESANDO",
  speaking: "HABLANDO"
};

export function AssistantInterface({
  assistantState,
  onToggle
}: AssistantInterfaceProps) {
  return (
    <section className="assistant-stage" aria-label="Asistente de voz JARVIS">
      <div className="interface" aria-label="Interfaz holográfica de JARVIS">
        <div className="holo" aria-hidden="true">
          <div className="holo-ring ring-outer" />
          <div className="holo-ring ring-track" />
          <div className="holo-ring ring-mid" />
          <div className="holo-ring ring-inner" />
          <div className="ticks" />
          <div className="tick-arc" />
          <div className="orbit" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="orbit orbit-four" />
          <div className="particle-field">
            {particles.map((particle, index) => {
              const style: ParticleStyle = {
                "--angle": `${particle.angle}deg`,
                "--distance": `${particle.distance}px`,
                "--size": `${particle.size}px`,
                "--delay": particle.delay,
                "--duration": particle.duration
              };

              return <span key={index} className="particle" style={style} />;
            })}
          </div>
        </div>

        <button
          className="core-button"
          onClick={onToggle}
          aria-label={
            assistantState === "idle"
              ? "Activar el asistente de voz"
              : "Desactivar el asistente de voz"
          }
          title={assistantState === "idle" ? "Activar JARVIS" : "Desactivar JARVIS"}
        >
          <span className="core-glass" />
          <span className="energy-flare" />
          <span className="energy-flare flare-two" />
        </button>
      </div>

      <div className="readout">
        <div className="brand">J.A.R.V.I.S.</div>
        <div className="status">{stateLabels[assistantState]}</div>
      </div>
    </section>
  );
}
