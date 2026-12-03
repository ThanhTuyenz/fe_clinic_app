import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { CLINIC_ARTICLES } from '../../data/articles'
import { SectionHeading } from './SectionHeading'

const NEWS_IMAGES = [
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=900&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&auto=format&fit=crop&q=80',
]

export const MedicalNewsSection: React.FC = React.memo(() => {
  const router = useRouter()
  const [featured, ...rest] = CLINIC_ARTICLES

  return (
    <View className="bg-white py-8">
      <SectionHeading
        align="center"
        title="Kiến thức y khoa mới nhất"
        subtitle="Thông tin hữu ích để chuẩn bị khám và chăm sóc sức khỏe gia đình."
      />
      {featured ? (
        <TouchableOpacity
          onPress={() => router.push({ pathname: '/news', params: { id: featured.id } })}
          className="mx-5 mb-3 h-64 justify-end overflow-hidden rounded-lg"
        >
          <Image source={{ uri: NEWS_IMAGES[0] }} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} contentFit="cover" />
          <View className="absolute inset-0 bg-black/45" />
          <View className="p-5">
            <View className="self-start rounded-md bg-primary-600 px-2.5 py-1">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-white">Tin nổi bật</Text>
            </View>
            <Text className="mt-3 text-xl font-bold leading-7 text-white">{featured.title}</Text>
            <Text numberOfLines={2} className="mt-2 text-xs leading-5 text-white/90">{featured.summary}</Text>
          </View>
        </TouchableOpacity>
      ) : null}
      <View className="gap-3 px-5">
        {rest.map((article, index) => (
          <TouchableOpacity
            key={article.id}
            onPress={() => router.push({ pathname: '/news', params: { id: article.id } })}
            className="flex-row items-center gap-3 rounded-lg border border-slate-200 bg-white p-3"
          >
            <Image
              source={{ uri: NEWS_IMAGES[(index + 1) % NEWS_IMAGES.length] }}
              style={{ width: 72, height: 72, borderRadius: 8 }}
              contentFit="cover"
            />
            <View className="min-w-0 flex-1">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">{article.category}</Text>
              <Text numberOfLines={2} className="mt-1 text-sm font-bold leading-5 text-slate-800">{article.title}</Text>
              <Text numberOfLines={1} className="mt-1 text-[11px] text-slate-400">{article.summary}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity onPress={() => router.push('/news')} className="mt-4 items-center">
        <Text className="text-xs font-bold text-emerald-700">Xem tất cả tin →</Text>
      </TouchableOpacity>
    </View>
  )
})
