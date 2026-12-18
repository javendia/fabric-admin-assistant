export interface PermissionRequest {
  id: string;
  serverName: string;
  toolName: string;
  toolTitle: string;
  args?: unknown;
}

export type AssistantState = "idle" | "listening" | "thinking" | "speaking";
export type PermissionDecision = "approve" | "reject";
