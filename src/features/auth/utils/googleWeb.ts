// This module is loaded only by the web component. Native never touches the DOM.
type Credential = { credential?: string };
type GoogleIdentity = {
  initialize: (options: { client_id: string; auto_select: boolean; ux_mode: "popup"; callback: (response: Credential) => void }) => void;
  renderButton: (element: HTMLElement, options: { type: "standard"; theme: "outline"; size: "large"; text: "signin_with"; shape: "pill"; width: number; locale: string }) => void;
  disableAutoSelect: () => void;
};

let pending: Promise<GoogleIdentity> | null = null;
let initializedClient = "";
let activeCallback: ((response: Credential) => void) | null = null;
const SCRIPT_ID = "cleanwise-google-identity";
function identity(): GoogleIdentity | undefined {
  return (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
}

export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  const loaded = identity();
  if (loaded) return Promise.resolve(loaded);
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    let timer: ReturnType<typeof setTimeout>;
    const cleanup = () => {
      clearTimeout(timer);
      script?.removeEventListener("load", onLoad);
      script?.removeEventListener("error", onError);
    };
    const onError = () => {
      cleanup(); script?.remove(); pending = null;
      reject(new Error("GOOGLE_SCRIPT_UNAVAILABLE"));
    };
    const onLoad = () => {
      const api = identity();
      if (!api) { onError(); return; }
      cleanup(); resolve(api);
    };
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
    }
    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);
    timer = setTimeout(onError, 15000);
    if (!script.isConnected) document.head.appendChild(script);
  });
  return pending;
}

export function attachGoogleButton(api: GoogleIdentity, element: HTMLElement, clientId: string,
  callback: (response: Credential) => void, locale: string, width: number): () => void {
  if (initializedClient !== clientId) {
    api.initialize({ client_id: clientId, auto_select: false, ux_mode: "popup", callback: response => activeCallback?.(response) });
    initializedClient = clientId;
  }
  activeCallback = callback;
  api.disableAutoSelect();
  element.replaceChildren();
  api.renderButton(element, { type: "standard", theme: "outline", size: "large", text: "signin_with", shape: "pill", width: Math.max(200, Math.min(400, width)), locale });
  return () => { if (activeCallback === callback) activeCallback = null; element.replaceChildren(); };
}
