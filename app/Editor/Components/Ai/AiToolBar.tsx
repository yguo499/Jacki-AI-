"use client";

import React from "react";

export type AiToolbarProps = {
  enabled?: boolean;
  onToggle?: (next: boolean) => void;
};

export default function AiToolbar({
  enabled = false,
  onToggle,
}: AiToolbarProps) {
  return (
    // Added bg-black and some padding/flex for a better look
    <div className="ai-toolbar bg-black p-2 flex items-center justify-center">
      <button
        type="button"
        aria-pressed={enabled}
        onClick={() => onToggle?.(!enabled)}
        // Added a border so the button is visible against the black background
        className="border border-white px-4 py-1 rounded"
        style={{ backgroundColor: "black", color: "white" }}
      >
        AI Autocomplete: {enabled ? "On" : "Off"}
      </button>
    </div>
  );
}
