import { useState } from "react";
import { useTranslation } from "react-i18next";
import * as ImagePicker from "expo-image-picker";
import { Feather } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import type { PickedFile } from "../types/Complaint";
import { pickImage } from "@/utils/imagePicker";
import { showErrorToast } from "@/utils/toast";
import { EvidenceGallery } from "./EvidenceGallery";

export function ComplaintAttachmentPicker({ images, onChange, disabled, existing = [], onPickingChange }: {
  images: PickedFile[]; onChange: (files: PickedFile[]) => void; disabled?: boolean;
  existing?: { file_type: string }[];
  onPickingChange?: (picking: boolean) => void;
}) {
  const { t } = useTranslation();
  const { COLORS } = useAppTheme();
  const [picking, setPicking] = useState(false);
  const busy = disabled || picking;
  const types = [...images.map(f => f.type ?? "image/jpeg"), ...existing.map(f => f.file_type)];
  const videoCount = types.filter(type => type.startsWith("video/")).length;
  const imageCount = types.length - videoCount;

  async function add(video: boolean) {
    if (busy) return;
    setPicking(true);
    onPickingChange?.(true);
    try {
      let file: PickedFile | null = null;
      if (video) {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"] });
        if (!result.canceled && result.assets?.[0]) {
          const a = result.assets[0];
          file = { uri: a.uri, name: a.fileName ?? "evidence.mp4", type: a.mimeType ?? "video/mp4",
            size: a.fileSize ?? a.file?.size, ...(a.file ? { file: a.file } : {}) };
        }
      } else file = await pickImage({ includeWebFile: true }, t);
      if (!file) return;
      const allowed = video ? ["video/mp4", "video/quicktime", "video/webm"] : ["image/jpeg", "image/png", "image/webp"];
      if (!allowed.includes(file.type ?? "") || (file.size ?? 0) > (video ? 50 : 5) * 1024 * 1024) {
        showErrorToast(t("Tệp không hợp lệ"), t(video ? "Video MP4, MOV, WEBM · tối đa 50MB mỗi video" : "Ảnh JPG, PNG, WEBP · tối đa 5MB mỗi ảnh"));
        return;
      }
      onChange([...images, file]);
    } catch {
      showErrorToast(t("Không đọc được minh chứng"), t("Vui lòng chọn lại tệp."));
    } finally { setPicking(false); onPickingChange?.(false); }
  }

  return <View className="gap-3">
    {images.length > 0 && <EvidenceGallery files={images} disabled={busy}
      onRemove={index => onChange(images.filter((_, position) => position !== index))} />}
    <View className="flex-row gap-2">
      {[false, true].map(video => <Pressable key={String(video)} accessibilityRole="button"
        disabled={busy || (video ? videoCount >= 2 : imageCount >= 5)} onPress={() => void add(video)}
        className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-primary-border bg-primary-soft px-3 py-4 disabled:opacity-40">
        <Feather name={video ? "video" : "camera"} size={20} color={COLORS.primary} />
        <Text className="font-bold text-primary">{t(video ? "Thêm video" : "Thêm ảnh")}</Text>
      </Pressable>)}
    </View>
    <Text className="text-xs leading-5 text-ink-muted">{imageCount}/5 {t("ảnh · tối đa 5MB/ảnh")} · {videoCount}/2 {t("video · tối đa 50MB/video")}{"\n"}JPG, PNG, WEBP · MP4, MOV, WEBM</Text>
  </View>;
}
