import { useState, useRef } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import { useCreateComplaintMutation } from "../api/complaintApi";
import type { ComplaintIssueType, PickedFile, RequestedResolution } from "../types/Complaint";
import { requestedResolutions } from "./ComplaintWorkflow";
import { ComplaintAttachmentPicker } from "./ComplaintAttachmentPicker";
import { ComplaintPolicyModal } from "./ComplaintPolicyModal";
import { getApiErrorMessage } from "@/utils/apiError";
import { formatReviewDate } from "@/features/review/utils/reviewFormat";
import { showSuccessToast } from "@/utils/toast";
import { policyLabel } from "../utils/policyLabel";

export function ComplaintRequestForm({ issues, loading, failed, bookingId, scheduleId, onSuccess }: {
  issues: ComplaintIssueType[]; loading: boolean; failed: boolean;
  bookingId: number; scheduleId: number; onSuccess: () => void;
}) {
  const { t } = useTranslation();
  const { COLORS, mode } = useAppTheme();
  const [send, { isLoading }] = useCreateComplaintMutation();
  const [step, setStep] = useState(1);
  const [selectedId, setSelectedId] = useState<number>();
  const [requested, setRequested] = useState<RequestedResolution>();
  const [content, setContent] = useState("");
  const [occurred, setOccurred] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [error, setError] = useState("");
  const [showPolicy, setShowPolicy] = useState(false);
  const [picking, setPicking] = useState(false);
  const submitting = useRef(false);
  const busy = isLoading || picking;
  const selected = issues.find(issue => issue.id === selectedId);
  const policy = selected?.policy;
  const expired = !!policy?.deadline && Date.now() > new Date(policy.deadline).getTime();
  const eligible = !!policy?.eligible && !expired;
  const hasVideo = files.some(file => file.type?.startsWith("video/"));
  const hasImage = files.some(file => file.type?.startsWith("image/"));
  const sorted = [...issues].sort((a, b) => Number(a.sort_order >= 999) - Number(b.sort_order >= 999));

  function next() {
    if (!selected || !eligible) { setError(t("Vui lòng chọn loại khiếu nại còn thời hạn.")); return; }
    if (!requested) { setError(t("Vui lòng chọn một mong muốn xử lý.")); return; }
    setError(""); setStep(2);
  }

  async function submit() {
    if (submitting.current || picking) return;
    setError("");
    if (!selected || !requested || !eligible) { setError(t("Loại khiếu nại đã hết hạn hoặc không hợp lệ.")); return; }
    if (!content.trim()) { setError(t("Vui lòng mô tả chi tiết vấn đề gặp phải")); return; }
    if (!hasImage || !hasVideo) { setError(t("Vui lòng đính kèm ít nhất 1 ảnh và 1 video minh chứng.")); return; }
    let occurredAt: string | undefined;
    if (selected.policy_kind === "APP") {
      if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(occurred)) { setError(t("Nhập thời điểm sự cố theo mẫu YYYY-MM-DD HH:mm.")); return; }
      const date = new Date(occurred.replace(" ", "T"));
      if (!Number.isFinite(date.getTime())) { setError(t("Thời điểm sự cố không hợp lệ.")); return; }
      occurredAt = date.toISOString();
    }
    try {
      submitting.current = true;
      await send({ booking: bookingId, schedule: scheduleId, issue_type: selected.id,
        requested_resolution: requested, content: content.trim(), files, occurred_at: occurredAt }).unwrap();
      showSuccessToast(t("Đã gửi phản hồi"), t("CleanWise đã tiếp nhận khiếu nại của bạn."));
      onSuccess();
    } catch (err) { setError(getApiErrorMessage(err, t("Không gửi được khiếu nại. Vui lòng thử lại."), t)); }
    finally { submitting.current = false; }
  }

  if (loading) return <ActivityIndicator color={COLORS.primary} />;
  if (failed) return <Text className="text-danger">{t("Không tải được danh sách lý do phản hồi.")}</Text>;
  if (!issues.length) return <Text className="text-ink-soft">{t("Hiện chưa có lý do phản hồi phù hợp với trạng thái đơn dịch vụ.")}</Text>;
  return <View className="gap-4">
    <ComplaintPolicyModal visible={showPolicy} issues={sorted} onClose={() => setShowPolicy(false)} />
    <View className="flex-row items-center gap-2">
      {[1, 2].map(number => <View key={number} className={`flex-1 rounded-xl px-3 py-2 ${number === step ? "bg-primary-soft" : "bg-canvas"}`}>
        <Text className={`text-xs font-bold ${number === step ? "text-primary" : "text-ink-muted"}`}>{number}. {t(number === 1 ? "Vấn đề & mong muốn" : "Thông tin & minh chứng")}</Text>
      </View>)}
    </View>
    <Pressable accessibilityRole="button" onPress={() => setShowPolicy(true)} className="flex-row items-center gap-2">
      <Feather name="info" size={16} color={COLORS.primary} /><Text className="text-sm font-semibold text-primary">{t("Điều kiện và thời hạn khiếu nại")}</Text>
    </Pressable>
    {step === 1 ? <>
      <View accessibilityRole="radiogroup" className="gap-2">
        <Text className="mb-1 font-bold text-ink">{t("Loại khiếu nại")}</Text>
        {sorted.map(issue => {
          const active = selectedId === issue.id;
          const past = !!issue.policy?.deadline && Date.now() > new Date(issue.policy.deadline).getTime();
          const disabled = !issue.policy?.eligible || past;
          return <Pressable key={issue.id} accessibilityRole="radio" aria-checked={active} aria-disabled={disabled} accessibilityState={{ checked: active, disabled }} disabled={disabled}
            onPress={() => { setSelectedId(issue.id); setError(""); }}
            className={`flex-row items-start gap-3 rounded-2xl border p-3 ${active ? "border-primary-border bg-primary-soft" : "border-line bg-surface"} ${disabled ? "opacity-50" : ""}`}>
            <Feather name={active ? "check-circle" : "circle"} size={20} color={active ? COLORS.primary : COLORS.inkMuted} />
            <View className="flex-1 gap-1">
              <Text className="font-bold text-ink">{t(issue.name)}</Text>
              {!!issue.description && <Text className="text-xs text-ink-soft">{issue.description}</Text>}
              <Text className="text-xs leading-4 text-ink-soft">{policyLabel(issue.policy, t)}</Text>
              <Text className="text-xs font-semibold text-primary">{t("Bắt buộc ít nhất 1 ảnh và 1 video")}</Text>
              {!!issue.policy?.deadline && <Text className={`text-xs ${disabled ? "text-danger" : "text-ink-muted"}`}>{t(disabled ? "Đã hết hạn:" : "Có thể gửi đến:")} {formatReviewDate(issue.policy.deadline, t)}</Text>}
              {disabled && !!issue.policy?.reason && <Text className="text-xs text-danger">{t(issue.policy.reason)}</Text>}
            </View>
          </Pressable>;
        })}
      </View>
      <View accessibilityRole="radiogroup" className="gap-2">
        <Text className="font-bold text-ink">{t("Mong muốn xử lý")}</Text>
        <Text className="text-xs text-ink-muted">{t("Chọn một phương án bạn mong muốn.")}</Text>
        {(Object.keys(requestedResolutions) as RequestedResolution[]).map(choice => <Pressable key={choice}
          accessibilityRole="radio" aria-checked={requested === choice} accessibilityState={{ checked: requested === choice }}
          onPress={() => { setRequested(choice); setError(""); }}
          className={`flex-row items-center gap-3 rounded-xl border p-3 ${requested === choice ? "border-primary-border bg-primary-soft" : "border-line bg-surface"}`}>
          <Feather name={requested === choice ? "check-circle" : "circle"} size={20} color={requested === choice ? COLORS.primary : COLORS.inkMuted} />
          <Text className="font-semibold text-ink">{t(requestedResolutions[choice])}</Text>
        </Pressable>)}
      </View>
    </> : <>
      <View className="gap-1 rounded-2xl bg-primary-soft p-3">
        <Text className="font-bold text-primary">{t(selected?.name ?? "")}</Text>
        <Text className="text-sm text-ink">{t("Mong muốn xử lý")}: {requested && t(requestedResolutions[requested])}</Text>
        <Text className="text-xs text-ink-soft">{policyLabel(policy, t)}</Text>
        {!!policy?.deadline && <Text className="text-xs text-ink-soft">{t("Có thể gửi đến:")} {formatReviewDate(policy.deadline, t)}</Text>}
      </View>
      {selected?.policy_kind === "APP" && <View className="gap-2">
        <Text className="font-bold text-ink">{t("Thời điểm phát sinh sự cố")}</Text>
        <TextInput accessibilityLabel={t("Thời điểm phát sinh sự cố")} keyboardAppearance={mode} placeholder="YYYY-MM-DD HH:mm"
          placeholderTextColor={COLORS.inkMuted} value={occurred} onChangeText={setOccurred}
          className="rounded-xl border border-line bg-canvas p-3 text-ink" />
      </View>}
      <View className="gap-2">
        <Text className="font-bold text-ink">{t("Mô tả chi tiết")}</Text>
        <TextInput accessibilityLabel={t("Mô tả chi tiết")} keyboardAppearance={mode} multiline maxLength={1000}
          editable={!isLoading} placeholder={t("Mô tả cụ thể vấn đề bạn gặp phải...")} placeholderTextColor={COLORS.inkMuted}
          value={content} onChangeText={setContent} style={{ minHeight: 110, textAlignVertical: "top" }}
          className="rounded-xl border border-line bg-canvas p-3 text-ink" />
        <Text className="text-right text-xs text-ink-muted">{content.length}/1000</Text>
      </View>
      <Text className="font-bold text-ink">{t("Minh chứng")}</Text>
      <View className="rounded-xl bg-accent-light p-3"><Text className="text-sm font-semibold text-ink">{t("Bắt buộc ít nhất 1 ảnh và 1 video")}</Text><Text className="mt-1 text-xs text-ink-soft">{t("Ảnh và video cần thể hiện rõ vấn đề bạn khiếu nại.")}</Text></View>
      <ComplaintAttachmentPicker images={files} onChange={items => { setFiles(items); setError(""); }} disabled={isLoading} onPickingChange={setPicking} />
    </>}
    {!!error && <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>}
    <View className="gap-2">
      {step === 2 && <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setStep(1); setError(""); }} className="items-center rounded-xl border border-line py-3"><Text className="font-bold text-ink">{t("Đổi loại khiếu nại hoặc mong muốn")}</Text></Pressable>}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => step === 1 ? next() : void submit()} className="items-center rounded-xl bg-danger-fill py-4">
        {isLoading ? <ActivityIndicator color="white" /> : <Text className="font-bold text-white">{t(step === 1 ? "Tiếp tục" : "Gửi khiếu nại")}</Text>}
      </Pressable>
    </View>
  </View>;
}
