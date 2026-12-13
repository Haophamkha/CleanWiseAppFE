import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import type { ComplaintIssueType } from "../types/Complaint";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import { policyLabel } from "../utils/policyLabel";

export function ComplaintPolicyModal({ visible, issues, onClose }: {
  visible: boolean; issues: ComplaintIssueType[]; onClose: () => void;
}) {
  const { t } = useTranslation();
  const { COLORS } = useAppTheme();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View className="flex-1 items-center justify-center bg-black/50 px-4">
      <View className="w-full max-w-lg rounded-3xl bg-surface p-5" style={{ maxHeight: "90%" }}>
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <Text accessibilityRole="header" className="flex-1 text-lg font-extrabold text-ink">{t("Điều kiện và thời hạn khiếu nại")}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t("Đóng chính sách")} onPress={onClose} className="p-2"><Feather name="x" size={22} color={COLORS.ink} /></Pressable>
        </View>
        <ScrollView>
          <Text className="mb-3 text-sm leading-5 text-ink-soft">{t("Chính sách áp dụng cho buổi dịch vụ đang chọn. Lịch định kỳ được tính riêng từng buổi.")}</Text>
          {issues.map(issue => <View key={issue.id} className="mb-2 gap-1 rounded-xl border border-line bg-canvas p-3">
            <Text className="font-bold text-ink">{t(issue.name)}</Text>
            <Text className="text-sm leading-5 text-ink-soft">{policyLabel(issue.policy, t)}</Text>
            <Text className="text-xs font-semibold text-danger">{t("Bắt buộc ít nhất 1 ảnh và 1 video")}</Text>
          </View>)}
          <Text className="mt-3 font-bold text-ink">{t("Minh chứng và tiếp nhận")}</Text>
          <Text className="mt-2 text-sm leading-6 text-ink-soft">{t("Mô tả rõ sự cố, thời điểm và buổi dịch vụ liên quan. Video cần thể hiện rõ vấn đề chất lượng dịch vụ. Thông tin phải khớp với đơn của bạn.")}{"\n\n"}{t("Khiếu nại đã gửi đúng hạn vẫn tiếp tục được xử lý sau khi hết hạn tiếp nhận. Khi CSKH yêu cầu, bạn có thể bổ sung nội dung, ảnh và video trong hồ sơ.")}</Text>
        </ScrollView>
        <Pressable accessibilityRole="button" onPress={onClose} className="mt-4 items-center rounded-xl bg-primary-fill py-3.5"><Text className="font-bold text-white">{t("Đã hiểu")}</Text></Pressable>
      </View>
    </View>
  </Modal>;
}
