export type LogCategory = 'SYSTEM' | 'API' | 'ERROR' | 'ACTIVITY' | 'PROCESSING' | 'AUTH';

export interface StructuredLogEntry {
  id: string;
  timestamp: string;
  category: LogCategory;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
  durationMs?: number;
  statusCode?: number;
  metadata?: Record<string, unknown>;
}

const SENSITIVE_KEYS = /api[-_]?key|token|secret|password|authorization|cookie/i;
const MAX_BUFFER_SIZE = 250;

class LoggerService {
  private buffer: StructuredLogEntry[] = [];

  private redact(data?: Record<string, unknown>): Record<string, unknown> | undefined {
    if (!data) return undefined;
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (SENSITIVE_KEYS.test(key)) {
        clean[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        clean[key] = this.redact(value as Record<string, unknown>);
      } else {
        clean[key] = value;
      }
    }
    return clean;
  }

  public log(
    category: LogCategory,
    level: 'INFO' | 'WARN' | 'ERROR',
    message: string,
    extra?: { durationMs?: number; statusCode?: number; metadata?: Record<string, unknown> }
  ): StructuredLogEntry {
    const entry: StructuredLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      category,
      level,
      message,
      durationMs: extra?.durationMs,
      statusCode: extra?.statusCode,
      metadata: this.redact(extra?.metadata),
    };

    this.buffer.unshift(entry);
    if (this.buffer.length > MAX_BUFFER_SIZE) {
      this.buffer.pop();
    }

    return entry;
  }

  public getLogs(category?: LogCategory): StructuredLogEntry[] {
    if (!category) return this.buffer;
    return this.buffer.filter((item) => item.category === category);
  }

  public getMetrics() {
    const total = this.buffer.length;
    const errors = this.buffer.filter((l) => l.level === 'ERROR').length;
    const apiLogs = this.buffer.filter((l) => l.category === 'API' && typeof l.durationMs === 'number');
    const avgDurationMs =
      apiLogs.length > 0
        ? Math.round(apiLogs.reduce((acc, cur) => acc + (cur.durationMs || 0), 0) / apiLogs.length)
        : 0;

    return { totalRequests: total, errorCount: errors, avgDurationMs };
  }
}

export const logger = new LoggerService();
