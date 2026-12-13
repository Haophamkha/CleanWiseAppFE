import { useTranslation } from "react-i18next";

import { useAppTheme } from "@/features/theme/ThemeProvider";
import {
  useGetComplaintDetailQuery,
  useGetComplaintIssueTypesQuery,
  useGetComplaintsQuery,
} from "@/features/complaint/api/complaintApi";

import { formatVnd } from "@/utils/currency";
import { Feather } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ComplaintRequestForm } from "./ComplaintRequestForm";
import { EvidenceAttachments } from "./EvidenceAttachments";
import { ComplaintWorkflow } from "./ComplaintWorkflow";
import { getComplaintProgressLabel } from "../utils/complaintProgress";

export function ComplaintModal({
  visible,
  bookingId,
  scheduleId,
  bookingStatus,
  onClose,
  onSuccess,
}: {
  visible: boolean;
  bookingId: number;
  scheduleId: number;
  bookingStatus: string;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const { t } = useTranslation();

  const { COLORS } = useAppTheme();
  const STATUS_BADGE: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  PENDING: { bg: COLORS.accentLight, text: COLORS.accentDark, label: t("Chờ xử lý") },
  IN_REVIEW: { bg: COLORS.infoLight, text: COLORS.infoDark, label: t("Đang xem xét") },
  RESOLVED: { bg: COLORS.successLight, text: COLORS.success, label: t("Đã xử lý") },
  REJECTED: { bg: COLORS.dangerLight, text: COLORS.danger, label: t("Bị từ chối") },
  CANCELLED: { bg: COLORS.surfaceMuted, text: COLORS.inkSoft, label: t("Đã hủy") },
};


  // Kiểm tra buổi này đã có khiếu nại chưa
  const { data: existingList, isLoading: isCheckingExisting } =
    useGetComplaintsQuery({ schedule: scheduleId }, { skip: !visible });

  const existingId = existingList?.results?.find(item => item.status !== "CANCELLED")?.id;

  const { data: existingComplaint, isLoading: isLoadingExisting } =
    useGetComplaintDetailQuery(existingId as number, {
      skip: !visible || !existingId,
      refetchOnMountOrArgChange: true,
      pollingInterval: visible && existingId ? 15000 : 0,
    });

  const hasExisting = !!existingId;

  const {
    data: issueTypes = [],
    isLoading: isLoadingIssueTypes,
    isError: isIssueTypeError,
  } = useGetComplaintIssueTypesQuery(
    { schedule: scheduleId },
    { skip: !visible || hasExisting },
  );

  const resetAndClose = () => onClose();

  const renderExisting = () => {
    if (isLoadingExisting) {
      return (
        <View className="items-center justify-center py-8">
          <ActivityIndicator color={COLORS.primary} />
        </View>
      );
    }

    if (!existingComplaint) return null;

    const badge =
      STATUS_BADGE[existingComplaint.status] ?? STATUS_BADGE.PENDING;
    const progressLabel = getComplaintProgressLabel(existingComplaint.status, existingComplaint.proposal?.status);

    return (
      <View>
        <View
          className="flex-row items-center px-3 py-1.5 rounded-full self-start mb-3"
          style={{ backgroundColor: badge.bg }}
        >
          <Text className="text-[12px] font-bold" style={{ color: badge.text }}>
            {progressLabel ? t(progressLabel) : badge.label}
          </Text>
        </View>

        <Text
          className="text-[13px] font-bold uppercase mb-1"
          style={{ color: COLORS.textMuted }}
        >
          {t("Lý do")}</Text>

        <Text
          className="text-[15px] font-medium mb-3"
          style={{ color: COLORS.text }}
        >
          {existingComplaint.issue_type_name}
        </Text>

        <Text
          className="text-[13px] font-bold uppercase mb-1"
          style={{ color: COLORS.textMuted }}
        >
          {t("Mô tả")}</Text>

        <Text className="text-[14px] mb-3" style={{ color: COLORS.text }}>
          {existingComplaint.content || "—"}
        </Text>

        <EvidenceAttachments attachments={existingComplaint.attachments} />

        {existingComplaint.reporter_role !== "CUSTOMER" && existingComplaint.resolution_note && (
          <>
            <Text
              className="text-[13px] font-bold uppercase mb-1"
              style={{ color: COLORS.textMuted }}
            >
              {t("Phản hồi từ chúng tôi")}</Text>

            <Text className="text-[14px] mb-3" style={{ color: COLORS.text }}>
              {existingComplaint.resolution_note}
            </Text>
          </>
        )}

        {existingComplaint.reporter_role === "CUSTOMER" && (
          <ComplaintWorkflow key={existingComplaint.id} complaint={existingComplaint} />
        )}

        {existingComplaint.reporter_role !== "CUSTOMER" && Number(existingComplaint.refund_amount ?? 0) > 0 && (
          <View
            className="flex-row items-center justify-between rounded-xl px-4 py-3 mb-3"
            style={{
              backgroundColor: COLORS.violetLight,
              borderWidth: 1,
              borderColor: COLORS.violetLight,
            }}
          >
            <Text
              className="text-[13px] font-semibold"
              style={{ color: COLORS.violet }}
            >
              {t("Đã hoàn vào ví")}</Text>

            <Text
              className="text-[15px] font-extrabold"
              style={{ color: COLORS.violet }}
            >
              {formatVnd(Number(existingComplaint.refund_amount), t)}
            </Text>
          </View>
        )}

        <View
          className="rounded-xl px-4 py-3 mt-2"
          style={{
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.line,
          }}
        >
          <Text className="text-[13px]" style={{ color: COLORS.textMuted }}>
            {t("Buổi làm việc này đã được gửi khiếu nại, không thể chỉnh sửa.")}</Text>
        </View>
      </View>
    );
  };

  const renderForm = () => visible ? <ComplaintRequestForm key={`${bookingId}-${scheduleId}`}
    issues={issueTypes} loading={isLoadingIssueTypes} failed={isIssueTypeError}
    bookingId={bookingId} scheduleId={scheduleId}
    onSuccess={() => { onSuccess?.(); resetAndClose(); }}
  /> : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={resetAndClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(17, 24, 39, 0.55)",
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingVertical: 32,
        }}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={resetAndClose}
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
          }}
        />

        <View
          style={{
            width: "100%",
            maxWidth: 520,
            maxHeight: "88%",
            backgroundColor: COLORS.white,
            borderRadius: 24,
            overflow: "hidden",
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 8,
            },
            shadowOpacity: 0.2,
            shadowRadius: 20,
            elevation: 12,
          }}
        >
          {/* HEADER */}
          <View
            className="flex-row items-center justify-between px-5 py-4"
            style={{
              borderBottomWidth: 1,
              borderBottomColor: COLORS.line,
            }}
          >
            <View className="flex-row items-center flex-1">
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{
                  backgroundColor: COLORS.dangerLight,
                }}
              >
                <Feather name="alert-circle" size={19} color={COLORS.danger} />
              </View>

              <View className="flex-1">
                <Text
                  className="text-[17px] font-bold"
                  style={{
                    color: COLORS.text,
                  }}
                >
                  {hasExisting ? t("Khiếu nại đã gửi") : t("Gửi khiếu nại")}
                </Text>

                <Text
                  className="text-[12px] mt-0.5"
                  style={{
                    color: COLORS.textMuted,
                  }}
                >
                  {hasExisting
                    ? t("Thông tin khiếu nại của bạn")
                    : t("Hãy mô tả vấn đề bạn gặp phải")}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={resetAndClose}
              hitSlop={10}
              activeOpacity={0.7}
              className="w-9 h-9 rounded-full items-center justify-center"
              style={{
                backgroundColor: COLORS.surfaceMuted,
              }}
            >
              <Feather name="x" size={19} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {/* CONTENT */}
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 18,
              paddingBottom: 20,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
          >
            {isCheckingExisting ? (
              <View className="items-center justify-center py-10">
                <ActivityIndicator color={COLORS.primary} />

                <Text
                  className="text-[13px] mt-3"
                  style={{
                    color: COLORS.textMuted,
                  }}
                >
                  {t("Đang kiểm tra khiếu nại...")}</Text>
              </View>
            ) : hasExisting ? (
              renderExisting()
            ) : (
              renderForm()
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
