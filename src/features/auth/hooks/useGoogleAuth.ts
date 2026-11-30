import { ENV } from "@/config/env";
import { isRunningInExpoGo } from "expo";
import { Platform } from "react-native";
import { useTranslation } from "react-i18next";

export function useGoogleAuth(onSuccess: (idToken: string) => void | Promise<void>) {
  const { t } = useTranslation();
  const unavailableReason =
    Platform.OS === "web"
      ? t("Vui lòng dùng ứng dụng Android hoặc iOS để đăng nhập Google.")
      : isRunningInExpoGo()
        ? t("Đăng nhập Google cần bản build của ứng dụng, không hỗ trợ Expo Go.")
        : !ENV.GOOGLE_WEB_CLIENT_ID.trim()
          ? t("Ứng dụng chưa được cấu hình đăng nhập Google.")
          : "";

  const promptAsync = async () => {
    if (unavailableReason) throw new Error(unavailableReason);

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
