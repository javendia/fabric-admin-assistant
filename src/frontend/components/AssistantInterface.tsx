import type { AssistantState } from "../types.js";
import { Hologram } from "./Hologram/Hologram.js";

interface AssistantInterfaceProps {
  assistantState: AssistantState;
  onToggle: () => void;
}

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
          <Hologram mode={assistantState} className="holo-canvas" />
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
        </button>
      </div>

      <div className="readout">
        <div className="brand">J.A.R.V.I.S.</div>
        <div className="status">{stateLabels[assistantState]}</div>
      </div>
    </section>
  );
}
