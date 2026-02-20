"use client";

import React from "react";

export type AiSuggestionProps = {
  text?: string;
  visible?: boolean;
  onAccept?: () => void;
  onReject?: () => void;
};

export default function AiSuggestion({
  text = "",
  visible = false,
  onAccept,
  onReject,
}: AiSuggestionProps) {
  if (!visible) return null;

  return (
    <div className="ai-suggestion">
      <div className="ai-suggestion__text">{text}</div>
      <div className="ai-suggestion__actions">
        <button type="button" onClick={onAccept}>
          Accept
        </button>
        <button type="button" onClick={onReject}>
          Reject
        </button>
      </div>
    </div>
  );
}
