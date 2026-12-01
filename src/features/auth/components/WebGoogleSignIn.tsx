// Native fallback. Metro resolves WebGoogleSignIn.web.tsx for browsers.
export function WebGoogleSignIn(_props: {
  onCredential: (credential: string) => Promise<void>;
  disabled?: boolean;
  loading?: boolean;
}) { return null; }
