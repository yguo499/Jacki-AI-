// types.ts
export type ChangeLogEntry = {
    id: number;
    action: 'insert' | 'delete' | 'replace';
    position: number; // The index in the document AT THE TIME of the edit
    content?: string; // What was added
    deletedLength?: number; // How much was removed
  };
  
  export class ChangeTracker {
    private logs: ChangeLogEntry[] = [];
    private baseCacheId: string | null = null;
    
    // Rule: If > 20 edits stack up, the LLM starts getting confused.
    private MAX_LOG_SIZE = 20; 
  
    constructor(cacheId: string) {
      this.baseCacheId = cacheId;
    }
  
    addChange(entry: Omit<ChangeLogEntry, 'id'>) {
      this.logs.push({
        ...entry,
        id: this.logs.length + 1
      });
    }
  
    getPendingLogs() {
      return this.logs;
    }
  
    // Check if we need to re-upload the full document
    needsSquash(): boolean {
      return this.logs.length >= this.MAX_LOG_SIZE;
    }
  
    // Clear logs after a successful re-cache
    reset(newCacheId: string) {
      this.logs = [];
      this.baseCacheId = newCacheId;
    }
  }