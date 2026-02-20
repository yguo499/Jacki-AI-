"use client";

import React, { useCallback, useRef, useState } from "react";

export type ReferenceResult = {
  title: string;
  url: string;
  snippet?: string;
  source?: string;
};

export type AiReferenceSearchPanelProps = {
  selectedText: string;
  visible: boolean;
  onSelect?: (result: ReferenceResult) => void;
  onClose?: () => void;
};

export default function AiReferenceSearchPanel({
  selectedText,
  visible,
  onSelect,
  onClose,
}: AiReferenceSearchPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ReferenceResult[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const handleSearch = useCallback(async () => {
    if (!selectedText.trim()) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const response = await fetch("/Editor/API/reference-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: selectedText }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error ?? "Search failed");
      }

      const data = await response.json();
      const items = Array.isArray(data?.results) ? data.results : [];
      setResults(items);
    } catch (err) {
      if (controller.signal.aborted) {
        setError("Search timed out. Please try again.");
      } else {
        setError(err instanceof Error ? err.message : "Search failed");
      }
    } finally {
      setLoading(false);
    }
  }, [selectedText]);

  if (!visible) return null;

  return (
    <div className="ai-reference-panel">
      <div className="ai-reference-panel__header">
        <div className="ai-reference-panel__title">Reference Search</div>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="ai-reference-panel__query">
        <div className="ai-reference-panel__label">Selected text</div>
        <div className="ai-reference-panel__text">{selectedText}</div>
      </div>

      <div className="ai-reference-panel__actions">
        <button type="button" onClick={handleSearch} disabled={loading}>
          {loading ? "Searching..." : "Search References"}
        </button>
      </div>

      {error && <div className="ai-reference-panel__error">{error}</div>}

      <div className="ai-reference-panel__results">
        {results.map((result) => (
          <a
            key={result.url}
            className="ai-reference-panel__result"
            href={result.url}
            target="_blank"
            rel="noreferrer"
            onClick={() => onSelect?.(result)}
          >
            <div className="ai-reference-panel__result-title">
              {result.title}
            </div>
            {result.snippet && (
              <div className="ai-reference-panel__result-snippet">
                {result.snippet}
              </div>
            )}
            {result.source && (
              <div className="ai-reference-panel__result-source">
                {result.source}
              </div>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
