// types.ts
export type ChangeLogEntry = {
  id: number;
  action: 'insert' | 'delete' | 'replace';
  position: number; 
  content?: string; 
  deletedLength?: number; 
};

export class ChangeTracker {
  private logs: ChangeLogEntry[] = [];
  private baseCacheId: string | null = null;
  private MAX_LOG_SIZE = 20; 

  constructor(cacheId: string) {
    this.baseCacheId = cacheId;
  }

  addChange(entry: Omit<ChangeLogEntry, 'id'>) {
    const lastLog = this.logs[this.logs.length - 1];

    // 💡 SQUASH LOGIC: Prove to TS that both contents are strings
    if (
      lastLog &&
      lastLog.action === 'insert' &&
      entry.action === 'insert' &&
      typeof lastLog.content === 'string' &&
      typeof entry.content === 'string' &&
      entry.position === lastLog.position + lastLog.content.length
    ) {
      lastLog.content += entry.content; // TypeScript is happy now!
      return; 
    }

    this.logs.push({
      ...entry,
      id: this.logs.length + 1
    });
  }

  getPendingLogs() {
    return this.logs;
  }

  needsSquash(): boolean {
    return this.logs.length >= this.MAX_LOG_SIZE;
  }

  reset(newCacheId: string) {
    this.logs = [];
    this.baseCacheId = newCacheId;
  }
}