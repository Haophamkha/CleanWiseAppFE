import { Modal, View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import type { DuplicateBookingWarning } from "../types/Booking";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import { formatReviewDate } from "@/features/review/utils/reviewFormat";
import { getLocale } from "@/features/language/i18n";

export function DuplicateBookingModal({ warning, busy, onCancel, onConfirm }: {
  warning: DuplicateBookingWarning | null; busy: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const { COLORS } = useAppTheme();
  return <Modal visible={!!warning} transparent animationType="fade" onRequestClose={() => { if (!busy) onCancel(); }}>
    <View className="flex-1 items-center justify-center bg-black/50 px-5">
      <View className="w-full max-w-lg rounded-3xl bg-surface p-5" style={{ maxHeight: "85%" }}>
        <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-accent-light">
          <Feather name="alert-triangle" size={26} color={COLORS.accentDark} />
        </View>
        <Text accessibilityRole="header" className="text-xl font-extrabold text-ink">{t("Bạn đang có lịch dịch vụ trùng thời gian")}</Text>
        <Text className="mt-2 text-sm leading-5 text-ink-soft">{t("Vui lòng kiểm tra các lịch bên dưới. Bạn có muốn tiếp tục tạo thêm đơn không?")}</Text>
        <ScrollView className="my-4" style={{ flexGrow: 0 }}>
          {warning?.conflicts.map((item, index) => <View key={`${item.booking_id}-${index}`} className="mb-2 gap-1 rounded-2xl border border-line bg-canvas p-3">
            <Text className="font-bold text-primary">#{item.booking_code} · {item.service_name}</Text>
            <Text className="text-sm text-ink">{formatReviewDate(item.scheduled_start, t)} – {new Date(item.scheduled_end).toLocaleTimeString(getLocale(t), {hour:"2-digit", minute:"2-digit"})}</Text>
            <Text className="text-xs text-ink-soft">{item.address}</Text>
          </View>)}
        </ScrollView>
        <Pressable accessibilityRole="button" disabled={busy} onPress={onCancel} className="items-center rounded-xl border border-line py-3.5">
          <Text className="font-bold text-ink">{t("Quay lại chỉnh sửa")}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy} onPress={onConfirm} className="mt-2 items-center rounded-xl bg-primary-fill py-3.5">
          {busy ? <ActivityIndicator color="white" /> : <Text className="font-bold text-white">{t("Vẫn đặt lịch")}</Text>}
        </Pressable>
      </View>
    </View>
  </Modal>;
}
