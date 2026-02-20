"use client";

import React from "react";

export type AiAutocompleteBarProps = {
  enabled: boolean;
  loading: boolean;
  onToggle: (next: boolean) => void;
  onFindReferences?: () => void;
  findDisabled?: boolean;
};

export default function AiAutocompleteBar({
  enabled,
  loading,
  onToggle,
  onFindReferences,
  findDisabled = false,
}: AiAutocompleteBarProps) {
  return (
    <div className="ai-autocomplete-bar">
      <div className="ai-autocomplete-bar__group">
        <button
          type="button"
          aria-pressed={enabled}
          onClick={() => onToggle(!enabled)}
        >
          AI Autocomplete: {enabled ? "On" : "Off"}
        </button>
        <button
          type="button"
          onClick={onFindReferences}
          disabled={findDisabled}
        >
          Find References
        </button>
      </div>
      <span className="ai-autocomplete-status">
        {loading ? "Thinking..." : "Ready"}
      </span>
    </div>
  );
}
