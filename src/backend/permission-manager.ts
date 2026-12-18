
import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";

export interface PermissionRequestDetails {
  id: string;
  serverName: string;
  toolName: string;
  toolTitle: string;
  args?: unknown;
  createdAt: string;
}

type PermissionDecision = "approve" | "reject";

interface PendingPermission {
  details: PermissionRequestDetails;
  resolve: (decision: PermissionDecision) => void;
  timeout: NodeJS.Timeout;
}

const events = new EventEmitter();
const pendingPermissions = new Map<string, PendingPermission>();

const PERMISSION_TIMEOUT_MS = 120_000;

function sanitizeArgs(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sanitizeArgs);
  }

  if (value && typeof value === "object") {
    const sanitized: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(value)) {
      if (/token|secret|password|credential|authorization|key/i.test(key)) {
        sanitized[key] = "[REDACTED]";
      } else {
        sanitized[key] = sanitizeArgs(item);
      }
    }

    return sanitized;
  }

  return value;
}

export function getPendingPermissions(): PermissionRequestDetails[] {
  return Array.from(pendingPermissions.values()).map(
    permission => permission.details
  );
}

export function subscribeToPermissions(
  listener: (permission: PermissionRequestDetails) => void
): () => void {
  events.on("permission-requested", listener);

  return () => {
    events.off("permission-requested", listener);
  };
}

export function requestUserApproval(
  request: Omit<PermissionRequestDetails, "id" | "createdAt">
): Promise<PermissionDecision> {
  const id = randomUUID();

  const details: PermissionRequestDetails = {
    ...request,
    id,
    createdAt: new Date().toISOString(),
    args: sanitizeArgs(request.args)
  };

  return new Promise(resolve => {
    const timeout = setTimeout(() => {
      pendingPermissions.delete(id);
      resolve("reject");
      events.emit("permission-expired", id);
    }, PERMISSION_TIMEOUT_MS);

    pendingPermissions.set(id, {
      details,
      resolve,
      timeout
    });

    events.emit("permission-requested", details);
  });
}

export function decidePermission(
  id: string,
  decision: PermissionDecision
): boolean {
  const pending = pendingPermissions.get(id);

  if (!pending) {
    return false;
  }

  clearTimeout(pending.timeout);
  pendingPermissions.delete(id);
  pending.resolve(decision);

  events.emit("permission-decided", {
    id,
    decision
  });

  return true;
}
