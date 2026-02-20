"use client";

import React from "react";

export type AiOverlayProps = {
  message?: string;
  visible?: boolean;
};

export default function AiOverlay({
  message = "Tab to accept",
  visible = false,
}: AiOverlayProps) {
  if (!visible) return null;

  return <div className="ai-overlay">{message}</div>;
}
