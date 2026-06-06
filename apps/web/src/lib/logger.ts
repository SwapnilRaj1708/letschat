type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

const threshold: number =
  LEVEL_ORDER[(process.env.LOG_LEVEL as LogLevel) ?? "info"] ?? LEVEL_ORDER.info;

type Meta = Record<string, unknown>;

function emit(level: LogLevel, message: string, meta?: Meta): void {
  if (LEVEL_ORDER[level] < threshold) return;
  const payload = {
    level,
    time: new Date().toISOString(),
    msg: message,
    ...meta,
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

/**
 * Minimal structured logger for the Next.js runtime (edge + node safe).
 * The standalone ws-server uses Pino; this keeps the web app dependency-free.
 */
export const logger = {
  debug: (message: string, meta?: Meta) => emit("debug", message, meta),
  info: (message: string, meta?: Meta) => emit("info", message, meta),
  warn: (message: string, meta?: Meta) => emit("warn", message, meta),
  error: (message: string, meta?: Meta) => emit("error", message, meta),
  child: (bindings: Meta) => ({
    debug: (message: string, meta?: Meta) => emit("debug", message, { ...bindings, ...meta }),
    info: (message: string, meta?: Meta) => emit("info", message, { ...bindings, ...meta }),
    warn: (message: string, meta?: Meta) => emit("warn", message, { ...bindings, ...meta }),
    error: (message: string, meta?: Meta) => emit("error", message, { ...bindings, ...meta }),
  }),
};
