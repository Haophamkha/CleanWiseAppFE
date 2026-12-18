import { safePush } from "@/utils/navigation";
import { useTranslation } from "react-i18next";

import { useAppTheme } from "@/features/theme/ThemeProvider";
import { useConfirm } from "@/components/common/ConfirmProvider";
import {
    useDeletePaymentMethodMutation,
    useGetPaymentMethodsQuery,
    useSetDefaultPaymentMethodMutation,
} from "@/features/payment/api/paymentMethodApi";
import PaymentMethodCard from "@/features/payment/components/PaymentMethodCard";
import type { PaymentMethod } from "@/features/payment/types/PaymentMethod";
import { showErrorToast, showSuccessToast } from "@/utils/toast";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
    AppState,
    ActivityIndicator,
    FlatList,
    RefreshControl,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";


export default function CustomerPaymentMethodsScreen() {
  const { t } = useTranslation();

  const { COLORS } = useAppTheme();

  const insets = useSafeAreaInsets();
  const confirm = useConfirm();
  const {
    data: methods = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetPaymentMethodsQuery();
  const [setDefault, { isLoading: isSettingDefault }] =
    useSetDefaultPaymentMethodMutation();
  const [deleteMethod, { isLoading: isDeleting }] =
    useDeletePaymentMethodMutation();
  const isMutating = isSettingDefault || isDeleting;

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refetch();
    });
    return () => subscription.remove();
  }, [refetch]);

  const handleSetDefault = async (method: PaymentMethod) => {
    try {
      await setDefault(method.id).unwrap();
      showSuccessToast(t("Đã đặt làm tài khoản mặc định"));
    } catch (error: any) {
      showErrorToast(
        t("Không thể cập nhật"),
        error?.data?.message ?? t("Vui lòng thử lại sau."),
      );
    }
  };

  const handleDelete = async (method: PaymentMethod) => {
    const accepted = await confirm({
      title: t("Xóa tài khoản"),
      message: t("Bạn có chắc muốn xóa {{value0}} {{value1}}?", { value0: method.bank_name, value1: method.account_number_masked }),
      confirmText: t("Xóa"),
      danger: true,
    });
    if (!accepted) return;

    try {
      await deleteMethod(method.id).unwrap();
      showSuccessToast(t("Đã xóa tài khoản ngân hàng"));
    } catch (error: any) {
      showErrorToast(
        t("Không thể xóa"),
        error?.data?.message ?? t("Vui lòng thử lại sau."),
      );
    }
  };

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["top", "left", "right"]}
    >
      <View className="flex-row items-center px-5 py-4 bg-surface border-b border-line">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full bg-canvas items-center justify-center mr-3"
        >
          <Feather name="arrow-left" size={21} color={COLORS.ink} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-ink text-lg font-bold">
            {t("Tài khoản ngân hàng")}</Text>
          <Text className="text-ink-soft text-xs mt-0.5">
            {t("Nhận hoàn tiền và rút số dư ví")}</Text>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text className="text-ink-soft mt-3">{t("Đang tải tài khoản...")}</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-full bg-danger-light items-center justify-center">
            <Feather name="alert-circle" size={30} color={COLORS.danger} />
          </View>
          <Text className="text-ink font-bold text-base mt-4">
            {t("Không tải được dữ liệu")}</Text>
          <Text className="text-ink-soft text-center mt-2">
            {t("Kiểm tra kết nối và thử lại.")}</Text>
          <TouchableOpacity
            className="bg-primary-fill rounded-xl px-5 py-3 mt-5"
            onPress={() => refetch()}
          >
            <Text className="text-white font-semibold">{t("Thử lại")}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={methods}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 22,
            paddingBottom: 24,
            flexGrow: methods.length === 0 ? 1 : undefined,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={() => { void refetch(); }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListHeaderComponent={
            methods.length ? (
              <>
                <View className="bg-primary-fill rounded-3xl px-5 py-4 mb-5 overflow-hidden">
                  <View className="absolute w-24 h-24 rounded-full bg-surface/10 -right-5 -top-8" />
                  <View className="flex-row items-center">
                    <View className="w-10 h-10 rounded-full bg-surface/20 items-center justify-center mr-3">
                      <Feather name="shield" size={19} color={COLORS.white} />
                    </View>
                    <Text className="text-white text-xs leading-5 flex-1">
                      {t("CleanWise không nhận mật khẩu hoặc OTP ngân hàng của bạn.")}</Text>
                  </View>
                </View>
                <Text className="text-ink-soft font-semibold text-xs uppercase tracking-wide mb-3 ml-1">
                  {t("Tài khoản đã lưu")}</Text>
              </>
            ) : undefined
          }
          renderItem={({ item }) => (
            <PaymentMethodCard
              method={item}
              disabled={isMutating}
              onSetDefault={handleSetDefault}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center px-8 pb-20">
              <View className="w-20 h-20 rounded-full bg-primary-light items-center justify-center">
                <Feather name="credit-card" size={34} color={COLORS.primary} />
              </View>
              <Text className="text-ink font-bold text-lg mt-5">
                {t("Chưa có tài khoản nào")}</Text>
              <Text className="text-ink-soft text-center mt-2 leading-5">
                {t("Thêm tài khoản ngân hàng để nhận hoàn tiền hoặc rút số dư ví CleanWise.")}</Text>
            </View>
          }
        />
      )}

      {!isError && (
        <View
          className="px-5 pt-3 bg-surface border-t border-line"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <TouchableOpacity
            className="flex-row bg-primary-fill rounded-2xl py-4 items-center justify-center"
            onPress={() => safePush("/profile/payment-methods/add" as any)}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={18} color={COLORS.white} />
            <Text className="text-white font-bold text-base ml-2">
              {t("Thêm phương thức")}</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}
