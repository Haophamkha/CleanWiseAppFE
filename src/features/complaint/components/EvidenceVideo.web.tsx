import { createElement } from "react";

export function EvidenceVideo({ uri, width = 260, height = 160, controls = true }: {
  uri: string; width?: number; height?: number; controls?: boolean;
}) {
  return createElement("video", { src: uri, controls, muted: !controls, playsInline: true, preload: "metadata",
    "aria-label": "Video minh chứng", style: { display: "block", width, height, maxWidth: "100%", objectFit: "contain", background: "#111827" } });
}
