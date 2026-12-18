import { useTranslation } from "react-i18next";

import { RADIUS, SHADOWS } from "@/constants/theme";
import { BookingCodeCard } from "@/features/booking/components/BookingCodeCard";
import { clearBookingDraft } from "@/features/booking/stores/bookingDraftSlice";
import { useAppDispatch } from "@/store/hooks";
import { IconRow } from "@/features/booking/components/IconRow";
import { useAppTheme } from "@/features/theme/ThemeProvider";
import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const Notch = ({ side }: { side: "left" | "right" }) => (
  <View
    className="absolute w-5 h-5 rounded-full bg-canvas"
    style={{ top: -10, [side]: -10 }}
  />
);

export default function BookingSuccessScreen() {
  const { t } = useTranslation();

  const { COLORS } = useAppTheme();

  const { code } = useLocalSearchParams<{ code: string }>();
  const dispatch = useAppDispatch();
  useFocusEffect(useCallback(() => {
    if (code) dispatch(clearBookingDraft());
  }, [code, dispatch]));

  return (
    <View className="flex-1 bg-canvas">
      {/* Nền cong phía trên */}
      <View
        className="absolute top-0 left-0 right-0 bg-primary-light"
        style={{
          height: 320,
          borderBottomLeftRadius: RADIUS.hero + 16,
          borderBottomRightRadius: RADIUS.hero + 16,
        }}
      />

      <View className="flex-1 px-6 pt-20 items-center">
        {/* Huy hiệu thành công */}
        <View
          className="items-center justify-center mb-7 rounded-full bg-surface/60"
          style={{ width: 128, height: 128 }}
        >
          <View
            className="items-center justify-center rounded-full bg-surface"
            style={[{ width: 96, height: 96 }, SHADOWS.float]}
          >
            <View className="w-16 h-16 rounded-full bg-primary-fill items-center justify-center">
              <Feather name="check" size={34} color={COLORS.white} />
            </View>
          </View>
        </View>

        <Text className="text-[24px] font-extrabold text-center text-ink mb-2">
          {t("Đặt lịch thành công!")}
        </Text>
        <Text className="text-[14px] leading-5 text-center text-ink-soft mb-7 px-4">
          {t(
            'Đơn của bạn đang chờ nhân viên nhận việc. Bạn có thể theo dõi trạng thái ở mục "Đơn của tôi".',
          )}
        </Text>

        {/* Vé mã đơn */}
        <View
          className="w-full bg-surface border border-line overflow-hidden mb-7"
          style={[{ borderRadius: RADIUS.card }, SHADOWS.card]}
        >
          <View className="px-5 py-4">
            <BookingCodeCard code={code} />
          </View>

          <View className="relative">
            <Notch side="left" />
            <Notch side="right" />
            <View className="mx-4 border-t border-dashed border-line" />
          </View>

          <View className="px-5 pt-4 pb-5">
            <IconRow
              icon="user-check"
              text={t("Nhân viên sẽ nhận và xác nhận đơn")}
            />
            <IconRow
              icon="bell"
              text={t("Bạn sẽ nhận thông báo khi có người nhận việc")}
              isLast
            />
          </View>
        </View>

        <View className="w-full">
          <TouchableOpacity
            className="bg-primary-fill rounded-2xl h-14 items-center justify-center mb-3"
            style={SHADOWS.float}
            activeOpacity={0.85}
            onPress={() => router.replace("/(tabs)/booking")}
          >
            <Text className="text-white font-bold text-base">
              {t("Xem đơn dịch vụ")}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="rounded-2xl h-14 items-center justify-center border border-line bg-surface"
            activeOpacity={0.8}
            onPress={() => router.replace("/(tabs)/home")}
          >
            <Text className="font-bold text-base text-ink">
              {t("Về trang chủ")}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
