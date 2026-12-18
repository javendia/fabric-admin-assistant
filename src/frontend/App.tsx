import { useCallback, useEffect, useState } from "react";
import {
  ensureApiSuccess,
  getUserMessage
} from "./http.js";
import { AssistantInterface } from "./components/AssistantInterface.js";
import { PermissionPanel } from "./components/PermissionPanel.js";
import { USER_MESSAGES } from "./messages.js";
import { useVoiceAssistant } from "./hooks/useVoiceAssistant.js";
import type {
  PermissionDecision,
  PermissionRequest
} from "./types.js";

export function App() {
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [showPermissions, setShowPermissions] = useState(false);
  const [permissionError, setPermissionError] = useState("");
  const [actionError, setActionError] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const { assistantState, errorMessage, toggleAssistant } =
    useVoiceAssistant();

  const loadPermissions = useCallback(async () => {
    try {
      const response = await fetch("/api/permissions/pending");
      await ensureApiSuccess(response, USER_MESSAGES.permissionLoadFailed);
      const data = await response.json();
      setPermissions(data.permissions ?? []);
      setPermissionError("");
    } catch (error) {
      setPermissionError(
        getUserMessage(error, USER_MESSAGES.permissionLoadFailed)
      );
    }
  }, []);

  const decidePermission = useCallback(async (
    id: string,
    decision: PermissionDecision
  ) => {
    setProcessingId(id);
    setActionError("");
    try {
      const response = await fetch(`/api/permissions/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision })
      });
      await ensureApiSuccess(response, USER_MESSAGES.permissionDecisionFailed);
      await loadPermissions();
    } catch (error) {
      setActionError(
        getUserMessage(error, USER_MESSAGES.permissionDecisionFailed)
      );
    } finally {
      setProcessingId(null);
    }
  }, [loadPermissions]);

  useEffect(() => {
    void loadPermissions();
    const interval = window.setInterval(() => void loadPermissions(), 2000);
    return () => window.clearInterval(interval);
  }, [loadPermissions]);

  return (
    <main className={`jarvis-shell state-${assistantState}`}>
      <div className="ambient-glow" />
      <PermissionPanel
        permissions={permissions}
        show={showPermissions}
        error={permissionError}
        processingId={processingId}
        onToggle={() => setShowPermissions(value => !value)}
        onClose={() => setShowPermissions(false)}
        onDecide={(id, decision) => void decidePermission(id, decision)}
      />
      <AssistantInterface
        assistantState={assistantState}
        onToggle={() => void toggleAssistant()}
      />
      {(actionError || errorMessage) && (
        <div className="error-readout">{actionError || errorMessage}</div>
      )}
    </main>
  );
}
