import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import type { RecommendedPackageItem } from '../../../services/recommendationService'
import { formatCurrencyVi } from '../../../utils/date'
import { getPackageImage } from '../../home/PackageCard'
import { WizardHeroBanner } from './WizardHeroBanner'

export interface StepRecommendationsProps {
  profileName?: string
  packages: RecommendedPackageItem[]
  onSelectPackage: (packageId: string) => void
  onViewAllServices: () => void
}

export const StepRecommendations: React.FC<StepRecommendationsProps> = ({
  profileName,
  packages,
  onSelectPackage,
  onViewAllServices,
}) => {
  return (
    <View className="gap-4">
      <WizardHeroBanner
        imageSource={require('../../../../assets/images/wizard-step4-success.jpg')}
        title={`Gợi ý cho hồ sơ ${profileName || ''}`.trim()}
        subtitle="Các gói khám phù hợp với thông tin sức khỏe hiện tại trong hồ sơ của bạn."
      />

      <View className="bg-primary-50 border border-primary-200 rounded-xl px-3.5 py-2.5 flex-row items-start gap-2.5">
        <Ionicons name="information-circle-outline" size={18} color="#15803d" style={{ marginTop: 1 }} />
        <Text className="flex-1 text-xs text-primary-900 leading-4">
          Nếu có thay đổi về chỉ số cơ thể, tiền sử bệnh hoặc thói quen sinh hoạt, hãy nhấn{' '}
          <Text className="font-bold">“Cập nhật hồ sơ”</Text> bên dưới để hệ thống phân tích và đề xuất gói khám mới.
        </Text>
      </View>

      {packages.length === 0 ? (
        <View className="bg-white rounded-2xl p-5 border border-slate-200 items-center">
          <Text className="text-xs text-slate-600 text-center">
            Hệ thống đã lưu thông tin sức khỏe. Bạn có thể xem thêm danh sách gói khám tại trang Dịch vụ.
          </Text>
          <TouchableOpacity
            onPress={onViewAllServices}
            className="mt-3 bg-primary-600 px-4 py-2.5 rounded-xl"
          >
            <Text className="text-xs font-semibold text-white">Xem tất cả gói khám</Text>
          </TouchableOpacity>
        </View>
      ) : (
        packages.map((pkg) => (
          <TouchableOpacity
            key={pkg.packageId}
            activeOpacity={0.85}
            onPress={() => onSelectPackage(pkg.packageId)}
            className="bg-white rounded-2xl p-3.5 border border-slate-200/90 gap-2.5"
          >
            <View className="flex-row gap-3">
              <View className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                <Image
                  source={{ uri: pkg.imageUrl || getPackageImage(pkg.name, pkg.specialtyName) }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                  transition={200}
                />
              </View>
              <View className="flex-1 justify-between">
                <Text numberOfLines={2} className="text-sm font-bold text-slate-900 leading-5">
                  {pkg.name}
                </Text>
                {pkg.specialtyName ? (
                  <Text numberOfLines={1} className="text-xs text-slate-500">
                    Chuyên khoa: {pkg.specialtyName}
                  </Text>
                ) : null}
                <Text className="text-sm font-bold text-primary-700">{formatCurrencyVi(pkg.price)}</Text>
              </View>
            </View>
            {pkg.clinicalReason ? (
              <View className="border-l-2 border-primary-500 pl-2.5 py-0.5">
                <Text className="text-xs text-slate-600 leading-4">{pkg.clinicalReason}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ))
      )}
    </View>
  )
}
