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
  badges?: PackageCardBadge[]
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
  badges,
  onPress,
  onDetailPress,
}) => {
  const { width: screenWidth } = useWindowDimensions()
  const cardWidth = Math.min(220, Math.max(145, Math.floor((screenWidth - 62) / 2)))
  const imgSrc = image || getPackageImage(name, specialtyName)
  const handleDetail = onDetailPress || onPress
  const badgeList = badges && badges.length > 0 ? badges : badge ? [badge] : []

  return (
    <View
      className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden justify-between"
      style={{ width: cardWidth, marginRight: 22 }}
    >
      {/* Ảnh bìa + Floating Badge nếu có */}
      <TouchableOpacity activeOpacity={0.9} onPress={handleDetail} className="h-24 w-full bg-slate-100 relative">
        <Image
          source={{ uri: imgSrc }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={200}
        />
        {badgeList.length > 0 && (
          <View
            style={{ maxWidth: cardWidth - 16 }}
            className="absolute top-2 left-2 items-start gap-1"
          >
            {badgeList.map((b, idx) => (
              <View
                key={`${b.label}-${idx}`}
                className={`px-2 py-0.5 rounded border flex-row items-center shadow-2xs ${b.bg}`}
              >
                {b.icon && (
                  <Ionicons
                    name={b.icon}
                    size={11}
                    color={
                      b.color.includes('rose')
                        ? '#be123c'
                        : b.color.includes('blue')
                        ? '#1d4ed8'
                        : b.color.includes('purple')
                        ? '#6d28d9'
                        : '#28a745'
                    }
                    style={{ marginRight: 3 }}
                  />
                )}
                <Text numberOfLines={1} className={`shrink text-[10px] font-bold ${b.color}`}>{b.label}</Text>
              </View>
            ))}
          </View>
        )}
      </TouchableOpacity>

      {/* Nội dung thông tin */}
      <View className="p-3 justify-between">
        <TouchableOpacity activeOpacity={0.8} onPress={handleDetail}>
          <View style={{ minHeight: 36, justifyContent: 'flex-start' }}>
            <Text numberOfLines={2} className="text-[13px] font-extrabold text-slate-900 leading-[18px]">
              {name}
            </Text>
          </View>

          <View style={{ minHeight: 30, justifyContent: 'flex-start', marginTop: 3 }}>
            <Text numberOfLines={2} className="text-[11px] text-slate-500 leading-4">
              {description || (specialtyName ? `Chuyên khoa ${specialtyName}` : 'Tầm soát sức khỏe chuyên sâu')}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Giá & Cụm nút hành động (Chi tiết & Đặt khám) */}
        <View className="mt-2 pt-2 border-t border-slate-100">
          <View className="flex-row items-center justify-between mb-2">
            <Text numberOfLines={1} className="flex-1 mr-2 text-[11px] text-slate-400 font-medium">
              {specialtyName || 'Chi phí trọn gói'}
            </Text>
            <Text className="text-[13px] font-bold text-slate-800">{formatCurrencyVi(price)}</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onPress}
            className="w-full bg-primary-600 active:bg-primary-800 py-2 rounded-lg items-center justify-center shadow-2xs"
          >
            <Text className="text-xs font-semibold text-white">Đặt khám</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}
