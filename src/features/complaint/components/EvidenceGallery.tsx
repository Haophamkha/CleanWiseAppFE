import { useState } from "react";
import { Image, Modal, Pressable, Text, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import { EvidenceVideo } from "./EvidenceVideo";

type EvidenceFile = { uri: string; name?: string; type?: string };

export function EvidenceGallery({ files, onRemove, disabled }: {
  files: EvidenceFile[]; onRemove?: (index: number) => void; disabled?: boolean;
}) {
  const { t } = useTranslation();
  const { COLORS } = useAppTheme();
  const window = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [preview, setPreview] = useState<EvidenceFile | null>(null);
  const cardWidth = width > 0 ? Math.floor((width - 12) / 2) : undefined;
  const mediaWidth = Math.max(1, (cardWidth ?? 160) - 2);
  const mediaHeight = Math.round(mediaWidth * 3 / 4);
  const viewerWidth = Math.max(1, Math.min(window.width - 32, 520) - 32);
  const viewerHeight = Math.min(viewerWidth * 3 / 4, window.height * 0.55);

  return <View className="gap-2">
    <View className="flex-row flex-wrap gap-3" onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {files.map((file, index) => {
        const video = !!file.type?.startsWith("video/");
        const name = file.name || `${t(video ? "Video" : "Ảnh")} ${index + 1}`;
        return <View key={`${file.uri}-${index}`} testID="evidence-card" style={{ width: cardWidth ?? "48%" }}
          className="overflow-hidden rounded-2xl border border-line bg-surface">
          <Pressable accessibilityRole="button" accessibilityLabel={t(video ? "Xem video minh chứng" : "Xem ảnh minh chứng")}
            onPress={() => setPreview(file)} style={{ height: mediaHeight }} className="items-center justify-center bg-canvas">
            {video ? <View pointerEvents="none"><EvidenceVideo uri={file.uri} width={mediaWidth} height={mediaHeight} controls={false} /></View>
              : <Image source={{ uri: file.uri }} resizeMode="contain" style={{ width: "100%", height: mediaHeight }} />}
            <View className="absolute left-2 top-2 flex-row items-center gap-1 rounded-full bg-surface/95 px-2 py-1">
              <Feather name={video ? "video" : "image"} size={11} color={COLORS.primary} />
              <Text className="text-[10px] font-bold text-primary">{t(video ? "Video" : "Ảnh")}</Text>
            </View>
            {video && <View className="absolute h-11 w-11 items-center justify-center rounded-full bg-black/50">
              <Feather name="play" size={22} color="white" />
            </View>}
          </Pressable>
          <View testID="evidence-card-footer" className="flex-row items-center gap-1.5 border-t border-line px-2" style={{ height: 44 }}>
            <Text numberOfLines={1} className="min-w-0 flex-1 text-xs font-medium text-ink-soft">{name}</Text>
            {onRemove && <Pressable accessibilityRole="button" accessibilityLabel={t("Xóa {{name}}", { name })}
              disabled={disabled} onPress={() => onRemove(index)} hitSlop={4}
              className="h-8 w-8 items-center justify-center rounded-lg bg-danger-light disabled:opacity-40">
              <Feather name="trash-2" size={15} color={COLORS.danger} />
            </Pressable>}
          </View>
        </View>;
      })}
    </View>
    {files.length > 0 && <Text className="text-[11px] text-ink-muted">{t("Nhấn vào ảnh hoặc video để xem lớn")}</Text>}
    {preview && <Modal visible transparent animationType="fade" onRequestClose={() => setPreview(null)}>
      <View className="flex-1 items-center justify-center bg-black/60 px-4">
        <View style={{ width: "100%", maxWidth: 520 }} className="gap-3 rounded-3xl bg-surface p-4">
          <View className="flex-row items-center gap-3">
            <View className="flex-1 gap-1">
              <Text accessibilityRole="header" className="font-bold text-ink">{t("Xem minh chứng")}</Text>
              {!!preview.name && <Text numberOfLines={1} className="text-xs text-ink-soft">{preview.name}</Text>}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={t("Đóng xem minh chứng")}
              onPress={() => setPreview(null)} className="h-9 w-9 items-center justify-center rounded-full bg-canvas">
              <Feather name="x" size={20} color={COLORS.ink} />
            </Pressable>
          </View>
          <View className="overflow-hidden rounded-2xl bg-canvas">
            {preview.type?.startsWith("video/") ? <EvidenceVideo uri={preview.uri} width={viewerWidth} height={viewerHeight} />
              : <Image source={{ uri: preview.uri }} resizeMode="contain" style={{ width: viewerWidth, height: viewerHeight }} />}
          </View>
        </View>
      </View>
    </Modal>}
  </View>;
}
