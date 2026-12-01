import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ENV } from "@/config/env";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import { attachGoogleButton, loadGoogleIdentity } from "@/features/auth/utils/googleWeb";

export function WebGoogleSignIn({ onCredential, disabled, loading }: {
  onCredential: (credential: string) => Promise<void>;
  disabled?: boolean;
  loading?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { COLORS } = useAppTheme();
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef({ onCredential, disabled, loading });
  latest.current = { onCredential, disabled, loading };
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [credentialError, setCredentialError] = useState(false);
  const [buttonWidth, setButtonWidth] = useState(320);
  const clientId = ENV.GOOGLE_WEB_CLIENT_ID.trim();
  const locale = i18n.resolvedLanguage === "en" ? "en" : "vi";
  useEffect(() => {
    const parent = container.current?.parentElement;
    if (!parent) return;
    const measure = () => setButtonWidth(Math.max(200, Math.min(400, Math.floor(parent.clientWidth))));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!clientId || !container.current) return;
    let disposed = false;
    let detach: (() => void) | undefined;
    setStatus("loading");
    const element = container.current;
    void loadGoogleIdentity().then(api => {
      if (disposed) return;
      detach = attachGoogleButton(api, element, clientId, response => {
        if (latest.current.disabled || latest.current.loading) return;
        if (!response.credential?.trim()) { setCredentialError(true); return; }
        setCredentialError(false);
        void latest.current.onCredential(response.credential).catch(() => { setCredentialError(true); });
      }, locale, buttonWidth);
      setStatus("ready");
    }).catch(() => { if (!disposed) setStatus("error"); });
    return () => { disposed = true; detach?.(); };
  }, [clientId, locale, attempt, buttonWidth]);

  if (!clientId) return null;
  const blocked = disabled || loading || status !== "ready";
  return <View style={{ minHeight: 48, alignItems: "center", gap: 8 }}>
    <div ref={container} aria-label={t("Đăng nhập với Google")} aria-busy={loading || status === "loading"}
      inert={blocked} style={{ width: "100%", maxWidth: 400, minHeight: status === "ready" ? 40 : 0, pointerEvents: blocked ? "none" : "auto", opacity: blocked ? 0.6 : 1 }} />
    {(status === "loading" || loading) && <View accessibilityRole="progressbar" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <ActivityIndicator size="small" color={COLORS.primary} />
      <Text style={{ color: COLORS.inkSoft, fontSize: 13 }}>{t(loading ? "Đang đăng nhập..." : "Đang tải đăng nhập Google…")}</Text>
    </View>}
    {status === "error" && <View style={{ alignItems: "center", gap: 8 }}>
      <Text accessibilityRole="alert" style={{ color: COLORS.danger, textAlign: "center", fontSize: 13 }}>{t("Không tải được đăng nhập Google. Kiểm tra kết nối hoặc trình chặn nội dung rồi thử lại.")}</Text>
      <button type="button" onClick={() => setAttempt(value => value + 1)} style={{ padding: "8px 18px", border: `1px solid ${COLORS.primary}`, borderRadius: 20, background: "transparent", color: COLORS.primary, cursor: "pointer" }}>{t("Thử lại")}</button>
    </View>}
    {credentialError && <Text accessibilityRole="alert" style={{ color: COLORS.danger, fontSize: 13 }}>{t("Google không trả về mã đăng nhập. Vui lòng thử lại.")}</Text>}
  </View>;
}
