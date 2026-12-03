import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'

export interface SectionHeadingProps {
  eyebrow?: string
  title: string
  subtitle?: string
  actionLabel?: string
  onAction?: () => void
  align?: 'left' | 'center'
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  actionLabel = 'Xem tất cả',
  onAction,
  align = 'left',
}: SectionHeadingProps) {
  const centered = align === 'center' && !onAction

  return (
    <View className={`mb-4 px-5 ${centered ? 'items-center' : 'flex-row items-end justify-between gap-3'}`}>
      <View className={centered ? 'items-center' : 'min-w-0 flex-1'}>
        {eyebrow ? (
          <Text className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">{eyebrow}</Text>
        ) : null}
        <Text
          className={`mt-1 text-lg font-extrabold uppercase tracking-wide text-teal-900 ${centered ? 'text-center' : ''}`}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text className={`mt-1 text-xs leading-5 text-slate-500 ${centered ? 'text-center' : ''}`}>{subtitle}</Text>
        ) : null}
      </View>
      {onAction ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text className="text-xs font-bold text-emerald-700">{actionLabel} →</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  )
}
