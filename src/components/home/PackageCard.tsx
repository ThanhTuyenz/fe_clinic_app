import React from 'react'
import { Text, TouchableOpacity, View, useWindowDimensions } from 'react-native'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import { formatCurrencyVi } from '../../utils/date'

export interface PackageCardBadge {
  label: string
  color: string
  bg: string
  icon?: keyof typeof Ionicons.glyphMap
}

export interface PackageCardProps {
  id: string
  name: string
  description?: string
  price: number
  image?: string
  specialtyName?: string
  badge?: PackageCardBadge | null
  onPress: () => void
  onDetailPress?: () => void
}

export const getPackageImage = (name: string = '', specialtyName: string = ''): string => {
  const combined = (name + ' ' + specialtyName).toLowerCase()
  if (combined.includes('tim') || combined.includes('mạch') || combined.includes('huyết áp')) {
    return 'https://images.unsplash.com/photo-1628348068343-c6a848d2b6dd?w=600&auto=format&fit=crop&q=80'
  }
  if (combined.includes('tiêu hóa') || combined.includes('gan') || combined.includes('mật') || combined.includes('dạ dày')) {
    return 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=600&auto=format&fit=crop&q=80'
  }
  if (
    combined.includes('ngoại') ||
    combined.includes('chấn thương') ||
    combined.includes('khớp') ||
    combined.includes('xương') ||
    combined.includes('cột sống')
  ) {
    return 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=600&auto=format&fit=crop&q=80'
  }
  if (combined.includes('nhi') || combined.includes('bé') || combined.includes('trẻ')) {
    return 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=600&auto=format&fit=crop&q=80'
  }
  if (combined.includes('da') || combined.includes('liễu')) {
    return 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&auto=format&fit=crop&q=80'
  }
  return 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600&auto=format&fit=crop&q=80'
}

export const PackageCard: React.FC<PackageCardProps> = ({
  name,
  description,
  price,
  image,
  specialtyName,
  badge,
  onPress,
  onDetailPress,
}) => {
  const { width: screenWidth } = useWindowDimensions()
  const imgSrc = image || getPackageImage(name, specialtyName)
  const handleDetail = onDetailPress || onPress

  return (
    <View
      className="mr-4 justify-between overflow-hidden rounded-lg border border-slate-200 bg-white"
      style={{ width: Math.max(150, (screenWidth - 56) / 2) }}
    >
      {/* Ảnh bìa + Floating Badge nếu có */}
      <TouchableOpacity activeOpacity={0.9} onPress={handleDetail} className="relative h-24 w-full bg-slate-100">
        <Image
          source={{ uri: imgSrc }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={200}
        />
        {badge && (
          <View
            className={`absolute right-2.5 top-2.5 flex-row items-center rounded border px-2 py-0.5 ${badge.bg}`}
          >
            {badge.icon && (
              <Ionicons
                name={badge.icon}
                size={11}
                color={
                  badge.color.includes('rose')
                    ? '#be123c'
                    : badge.color.includes('blue')
                    ? '#1d4ed8'
                    : badge.color.includes('purple')
                    ? '#6d28d9'
                    : '#28a745'
                }
                style={{ marginRight: 3 }}
              />
            )}
            <Text className={`text-[10px] font-bold ${badge.color}`}>{badge.label}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Nội dung thông tin */}
      <View className="justify-between p-2.5">
        <TouchableOpacity activeOpacity={0.8} onPress={handleDetail}>
          {specialtyName ? (
            <Text numberOfLines={1} className="text-[9px] font-bold uppercase tracking-wider text-emerald-700">
              {specialtyName}
            </Text>
          ) : null}
          <Text numberOfLines={2} className="mt-0.5 text-[12px] font-bold leading-4 text-slate-900">
            {name}
          </Text>
          <Text numberOfLines={2} className="mt-1 text-[10px] leading-4 text-slate-500">
            {description || 'Gói khám và tư vấn chuyên khoa toàn diện'}
          </Text>
        </TouchableOpacity>

        <View className="mt-2 border-t border-slate-100 pt-2">
          <View className="mb-1.5 flex-row items-baseline justify-between">
            <Text className="text-[9px] font-medium text-slate-400">Chi phí</Text>
            <Text className="text-[13px] font-extrabold text-slate-900">{formatCurrencyVi(price)}</Text>
          </View>
          <View className="flex-row gap-1">
            {onDetailPress ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={onDetailPress}
                className="flex-1 items-center rounded bg-slate-100 px-0.5 py-1.5"
              >
                <Text numberOfLines={1} className="text-[9px] font-semibold text-slate-700">Chi tiết</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onPress}
              className="flex-1 items-center rounded bg-primary-600 px-0.5 py-1.5"
            >
              <Text numberOfLines={1} className="text-[9px] font-bold text-white">Đặt khám</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  )
}
