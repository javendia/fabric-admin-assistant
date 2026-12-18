import type { PermissionDecision, PermissionRequest } from "../types.js";

interface PermissionPanelProps {
  permissions: PermissionRequest[];
  show: boolean;
  error: string;
  processingId: string | null;
  onToggle: () => void;
  onClose: () => void;
  onDecide: (id: string, decision: PermissionDecision) => void;
}

export function PermissionPanel({
  permissions,
  show,
  error,
  processingId,
  onToggle,
  onClose,
  onDecide
}: PermissionPanelProps) {
  return (
    <>
      <button
        className="permission-button"
        onClick={onToggle}
        title="Aprobaciones pendientes"
        aria-label="Aprobaciones pendientes"
      >
        {permissions.length > 0 ? `!${permissions.length}` : "⋯"}
      </button>

      {show && (
        <aside className="permission-panel">
          <div className="permission-panel-header">
            <h2>Aprobaciones pendientes ({permissions.length})</h2>
            <button onClick={onClose} className="permission-close">
              ×
            </button>
          </div>
          {error && <p className="permission-error">{error}</p>}
          {permissions.length === 0 && !error && (
            <p>No hay solicitudes de autorización pendientes.</p>
          )}
          {permissions.map(permission => (
            <article key={permission.id}>
              <strong>{permission.toolTitle || permission.toolName}</strong>
              <p>{permission.serverName} / {permission.toolName}</p>
              <details>
                <summary>Detalles de la operación</summary>
                <pre>{JSON.stringify(permission.args ?? {}, null, 2)}</pre>
              </details>
              <div className="permission-actions">
                <button
                  disabled={processingId !== null}
                  onClick={() => onDecide(permission.id, "approve")}
                  className="permission-approve"
                >
                  {processingId === permission.id ? "Procesando…" : "Aprobar una vez"}
                </button>
                <button
                  disabled={processingId !== null}
                  onClick={() => onDecide(permission.id, "reject")}
                  className="permission-reject"
                >
                  Rechazar
                </button>
              </div>
            </article>
          ))}
        </aside>
      )}
    </>
  );
}
