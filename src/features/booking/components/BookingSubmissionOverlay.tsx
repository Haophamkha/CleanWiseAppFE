import type { BookingSubmissionPhase } from "@/features/booking/hooks/useBookingConfirm";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import { Feather } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Modal, Text, TouchableOpacity, View } from "react-native";

export function BookingSubmissionOverlay({ phase, focused, onViewOrders }: {
  phase: BookingSubmissionPhase;
  focused: boolean;
  onViewOrders: () => void;
}) {
  const { t } = useTranslation();
  const { COLORS, SHADOWS, OVERLAY } = useAppTheme();
  const uncertain = phase === "uncertain";
  return (
    <Modal visible={focused && phase !== "idle"} transparent animationType="fade"
      statusBarTranslucent onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: OVERLAY, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <View accessibilityViewIsModal accessibilityLiveRegion="polite"
          style={[{ width: "100%", maxWidth: 340, borderRadius: 24, padding: 24,
            backgroundColor: COLORS.surface, alignItems: "center" }, SHADOWS.float]}>
          {uncertain
            ? <Feather name="info" size={32} color={COLORS.primary} />
            : <ActivityIndicator size="large" color={COLORS.primary} />}
          <Text style={{ color: COLORS.ink, fontSize: 18, fontWeight: "700", textAlign: "center", marginTop: 18 }}>
            {uncertain ? t("Chưa xác nhận được kết quả đặt lịch") : t("Đang xác nhận lịch của bạn…")}
          </Text>
          <Text style={{ color: COLORS.inkSoft, fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 10 }}>
            {uncertain
              ? t("Kết nối bị gián đoạn. Đơn của bạn có thể đã được tạo. Vui lòng kiểm tra Đơn dịch vụ trước khi đặt lại.")
              : t("Vui lòng chờ trong giây lát.")}
          </Text>
          {uncertain && <TouchableOpacity onPress={onViewOrders} activeOpacity={0.85}
            accessibilityRole="button" style={{ backgroundColor: COLORS.primaryFill, borderRadius: 16,
              alignSelf: "stretch", alignItems: "center", padding: 15, marginTop: 22 }}>
            <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 15 }}>{t("Xem đơn dịch vụ")}</Text>
          </TouchableOpacity>}
        </View>
      </View>
    </Modal>
  );
}
