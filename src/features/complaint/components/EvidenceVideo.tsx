import { WebView } from "react-native-webview";

export function EvidenceVideo({ uri, width = 260, height = 160, controls = true }: {
  uri: string; width?: number; height?: number; controls?: boolean;
}) {
  const safe = uri.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const localDirectory = uri.startsWith("file://") ? uri.slice(0, uri.lastIndexOf("/") + 1) : undefined;
  return <WebView style={{ width, height, backgroundColor: "#111827" }} scrollEnabled={false}
    originWhitelist={["*"]} allowsInlineMediaPlayback mediaPlaybackRequiresUserAction
    allowFileAccess={!!localDirectory} allowingReadAccessToURL={localDirectory}
    source={{ baseUrl: localDirectory, html: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden;background:#111827"><video ${controls ? "controls" : "muted"} playsinline preload="metadata" style="display:block;width:100%;height:100vh;object-fit:contain" src="${safe}"></video></body></html>` }} />;
}
