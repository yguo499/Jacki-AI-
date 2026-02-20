import { useCallback, useMemo, useRef, useState } from "react";
import type { Editor } from "@tiptap/core"; // Added missing Editor type import
import { aiClientStream } from "../Services/aiClient";
import { buildStandardPrompt } from "../Services/aiPrompt";
import { throttle, debounce } from "../Services/aiThrottle";
import { selectStandardContext} from "../Services/ContextSelector";
import type { AiRequestStatus } from "../Types/ai";
import type { StandardContext } from "../Services/aiPrompt";
export type AiAutocompleteState = {
  enabled: boolean;
  loading: boolean;
  suggestion: string;
  status: AiRequestStatus;
};

export type AiAutocompleteActions = {
  setEnabled: (enabled: boolean) => void;
  // UPDATE: Now correctly expects the Tiptap Editor instance
  requestWithContext: (editor: Editor) => void; 
  requestWithCache: (prompt: string, _isHeavy?: boolean, cacheId?: string | null) => void;
  accept: () => void;
  reject: () => void;
  clear: () => void;
};

export function useAiCompletion(): [AiAutocompleteState, AiAutocompleteActions] {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [status, setStatus] = useState<AiRequestStatus>("idle");
  const abortRef = useRef<AbortController | null>(null);

  const clear = useCallback(() => {
    setSuggestion("");
    setLoading(false);
    setStatus("idle");
  }, []);

// Inside useAiCompletion hook
const request = useCallback(async (prompt: string, cacheId?: string) => {
  abortRef.current?.abort();
  const controller = new AbortController();
  abortRef.current = controller;

  setLoading(true);
  setStatus("loading");
  setSuggestion("");

  try {
    const stream = aiClientStream({ prompt, cacheId, signal: controller.signal });
    
    let fullText = "";
    let lastRenderTime = 0;

    for await (const chunk of stream) {
      fullText += chunk;
      
      const now = Date.now();
      // Only trigger a React re-render at most once every 50ms
      if (now - lastRenderTime > 50) {
        setSuggestion(fullText); 
        setStatus("streaming");
        lastRenderTime = now;
      }
    }
    
    // 💡 FLUSH: Make sure the very last chunk is always rendered when done
    setSuggestion(fullText);
    setStatus("done");
    
  } catch (error: any) {
    if (error.name === "AbortError") return; // Silently ignore aborts
    setStatus("error");
    console.error("AI Stream Error:", error);
  } finally {
    setLoading(false);
  }
}, []);

  const requestWithContext = useCallback(
    async (editor: Editor) => {
      // FIX: Changed capital 'Editor' to lowercase 'editor'
      const context = selectStandardContext(editor); 
      const prompt = buildStandardPrompt(
        context.beforeCursor, 
        context.afterCursor, 
        context.documentTitle
      );
      await request(prompt);
    },
    [request]
  );

  const requestWithCache = useCallback(
    async (prompt: string, _isHeavy?: boolean, cacheId?: string | null) => {
      await request(prompt, cacheId ?? undefined);
    },
    [request]
  );

  const debounceRequestWithContext = useMemo(
    () => debounce(requestWithContext, 500),
    [requestWithContext]
  );

  const throttledRequestWithCache = useMemo(
    () => throttle(requestWithCache, 500),
    [requestWithCache]
  );

  const accept = useCallback(() => {
    clear();
  }, [clear]);

  const reject = useCallback(() => {
    clear();
  }, [clear]);

  return [
    { enabled, loading, suggestion, status },
    {
      setEnabled,
      requestWithContext: debounceRequestWithContext,
      requestWithCache: throttledRequestWithCache,
      accept,
      reject,
      clear,
    },
  ];
}