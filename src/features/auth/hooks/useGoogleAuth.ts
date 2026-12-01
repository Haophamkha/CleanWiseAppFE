import { ENV } from "@/config/env";
import { isRunningInExpoGo } from "expo";
import { Platform } from "react-native";
import { useTranslation } from "react-i18next";

export function useGoogleAuth(onSuccess: (idToken: string) => void | Promise<void>) {
  const { t } = useTranslation();
  const unavailableReason =
    Platform.OS !== "web" && isRunningInExpoGo()
        ? t("Đăng nhập Google cần bản build của ứng dụng, không hỗ trợ Expo Go.")
        : !ENV.GOOGLE_WEB_CLIENT_ID.trim()
          ? t("Ứng dụng chưa được cấu hình đăng nhập Google.")
          : "";

  const promptAsync = async (webCredential?: string) => {
    if (unavailableReason) throw new Error(unavailableReason);

    if (Platform.OS === "web") {
      // Credentials come from the official GIS button; BE verifies the ID token.
      if (!webCredential?.trim()) throw new Error(t("Google không trả về mã đăng nhập. Vui lòng kiểm tra Web Client ID."));
      await onSuccess(webCredential);
      return;
    }

    // Load only in native builds: importing this module in Expo Go throws.
    let sdk: typeof import("@react-native-google-signin/google-signin");
    try {
      sdk = await import("@react-native-google-signin/google-signin");
    } catch {
      throw new Error(t("Bản build chưa có Google Sign-In. Vui lòng cài lại bản build mới."));
    }

    const { GoogleSignin, isSuccessResponse, statusCodes } = sdk;
    let idToken: string | null;
    try {
      GoogleSignin.configure({ webClientId: ENV.GOOGLE_WEB_CLIENT_ID.trim() });
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      // CleanWise logout does not clear the account remembered by the native SDK.
      // Reset it for explicit login so the user can choose another Google account.
      await GoogleSignin.signOut();
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return; // User dismissed the account picker.
      idToken = response.data.idToken;
    } catch (error) {
      const code = String((error as { code?: unknown })?.code ?? "");
      if (code === String(statusCodes.SIGN_IN_CANCELLED)) return;
      if (code === String(statusCodes.PLAY_SERVICES_NOT_AVAILABLE)) {
        throw new Error(t("Dịch vụ Google Play không khả dụng. Vui lòng cập nhật và thử lại."));
      }
      if (code === "10" || code === "DEVELOPER_ERROR" || code === "12500") {
        throw new Error(t("Cấu hình Google của bản build không hợp lệ. Vui lòng kiểm tra OAuth Client ID, package và SHA-1."));
      }
      throw new Error(t("Không thể mở đăng nhập Google. Vui lòng thử lại."));
    }

    if (!idToken) {
      throw new Error(t("Google không trả về mã đăng nhập. Vui lòng kiểm tra Web Client ID."));
    }
    await onSuccess(idToken);
  };

  return { request: !unavailableReason, unavailableReason, promptAsync };
}
