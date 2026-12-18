type LogLevel = "info" | "warn" | "error";
type LogContext = Record<string, unknown>;

const SERVICE_NAME = "fabric-admin-assistant";
const SENSITIVE_KEY_PATTERN =
  /token|secret|password|credential|authorization|cookie|api[-_]?key|private[-_]?key/i;

function redactString(value: string): string {
  return value
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer [REDACTED]")
    .replace(
      /\b(token|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|authorization|api[_-]?key)\b(\s*[:=]\s*["']?)[^\s"',;}]+/gi,
      "$1$2[REDACTED]"
    );
}

function sanitize(
  value: unknown,
  key: string | undefined,
  seen: WeakSet<object>
): unknown {
  if (key && SENSITIVE_KEY_PATTERN.test(key)) {
    return "[REDACTED]";
  }

  if (typeof value === "string") {
    return redactString(value);
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactString(value.message)
    };
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) {
      return "[Circular]";
    }

    seen.add(value);
    return value.map(item => sanitize(item, undefined, seen));
  }

  if (value && typeof value === "object") {
    if (seen.has(value)) {
      return "[Circular]";
    }

    seen.add(value);

    return Object.fromEntries(
      Object.entries(value).map(([itemKey, itemValue]) => [
        itemKey,
        sanitize(itemValue, itemKey, seen)
      ])
    );
  }

  return value;
}

function writeLog(level: LogLevel, event: string, context: LogContext = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: SERVICE_NAME,
    event,
    context: sanitize(context, undefined, new WeakSet())
  };
  const line = JSON.stringify(entry);

  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  info: (event: string, context?: LogContext) =>
    writeLog("info", event, context),
  warn: (event: string, context?: LogContext) =>
    writeLog("warn", event, context),
  error: (event: string, context?: LogContext) =>
    writeLog("error", event, context)
};
