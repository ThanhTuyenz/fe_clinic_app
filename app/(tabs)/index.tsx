import { useState, useMemo, useRef } from 'react'
import { RefreshControl, ScrollView, TouchableOpacity } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../src/store/useAuthStore'
import { useBookingStore } from '../../src/store/useBookingStore'
import { homeDoctorsQuery } from '../../src/queries/homeQueries'
import {
  RecommendedPackageItem,
  SemanticSearchResultItem,
  SearchDoctorItem,
  SearchBranchItem,
} from '../../src/services/recommendationService'
import { notificationService } from '../../src/services/notificationService'
import { usePushNotifications } from '../../src/hooks/usePushNotifications'
import { useAnalyticsSession } from '../../src/hooks/useAnalyticsSession'
import { useSemanticSearch } from '../../src/hooks/useSemanticSearch'
import { useHomeRecommendations } from '../../src/hooks/useHomeRecommendations'
import { searchAnalytics } from '../../src/services/searchAnalytics'
import { Doctor } from '../../src/types/doctor'
import { ScreenShell } from '../../src/components/common/ScreenShell'
import {
  HomeHeader,
  HomeSearchBar,
  HomePackageHighlights,
  RecommendationSection,
  SpecialtiesGridSection,
  ExplorePackagesSection,
  DoctorsSection,
  FacilitiesSection,
  ClinicStatsSection,
  MedicalNewsSection,
} from '../../src/components/home'

export default function HomeScreen() {
  const router = useRouter()
  const user = useAuthStore(state => state.user)
  const isAuthenticated = useAuthStore(state => state.isAuthenticated)
  const authLoading = useAuthStore(state => state.isLoading)
  const sessionId = useAnalyticsSession()
  const queryClient = useQueryClient()
  usePushNotifications(isAuthenticated)

  const setDoctor = useBookingStore((state) => state.setDoctor)
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const refreshBusy = useRef(false)
  const { results: searchResults, isSearching, error: searchError, retry: retrySearch } = useSemanticSearch(searchQuery)
  const {
    data: doctors = [],
    isLoading: loadingDoctors,
    refetch: refetchDoctors,
  } = useQuery(homeDoctorsQuery)

  const recommendations = useHomeRecommendations(user?.id ? String(user.id) : undefined, isAuthenticated, sessionId, !authLoading)
  const { profile: profileRecs, refetch: refetchRecs } = recommendations

  const { data: unreadData, refetch: refetchNotifs } = useQuery({
    queryKey: ['unreadNotifications', user?.id],
    queryFn: () => notificationService.getUnreadCount(),
    enabled: isAuthenticated,
    staleTime: 30_000,
  })

  const handleSelectDoctor = (doc: Doctor) => {
    useBookingStore.getState().resetBooking()
    setDoctor(doc)
    router.push(`/booking?doctorId=${doc.id}` as any)
  }

  const handleSelectRecommendedPackage = (pkg: RecommendedPackageItem) => {
    router.push({ pathname: '/package/[id]', params: { id: pkg.packageId } })
  }

  const handleSelectSearchPackage = async (pkg: SemanticSearchResultItem) => {
    await searchAnalytics.click(searchResults?.searchId, 'PACKAGE', pkg.id, (searchResults?.packages.findIndex(item => item.id === pkg.id) ?? 0) + 1, pkg.branchId).catch(() => {})
    router.push({ pathname: '/package/[id]', params: {
      id: pkg.id, branchId: pkg.branchId || '', bookingMethodCode: pkg.bookingMethodCode || '',
    } })
  }

  const handleSelectSearchDoctor = async (doc: SearchDoctorItem) => {
    await searchAnalytics.click(searchResults?.searchId, 'DOCTOR', doc.id, (searchResults?.doctors?.findIndex(item => item.id === doc.id) ?? 0) + 1).catch(() => {})
    useBookingStore.getState().resetBooking()
    router.push(`/booking?doctorId=${doc.id}` as any)
  }

  const handleSelectSearchBranch = async (branch: SearchBranchItem) => {
    await searchAnalytics.click(searchResults?.searchId, 'BRANCH', branch.id, (searchResults?.branches?.findIndex(item => item.id === branch.id) ?? 0) + 1, branch.id).catch(() => {})
    useBookingStore.getState().resetBooking()
    router.push({ pathname: '/booking', params: { branchId: branch.id } })
  }

  const patientName = user?.full_name || user?.fullName || user?.name || 'Quý khách'

  const filteredDoctors = useMemo(() => doctors.filter((doc) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase().trim()
    const name = (doc.full_name || doc.fullName || doc.name || '').toLowerCase()
    const spec = (
      typeof doc.specialty === 'object' ? doc.specialty?.name : doc.specialty || ''
    ).toLowerCase()
    return name.includes(q) || spec.includes(q)
  }), [doctors, searchQuery])

  const refreshHome = async () => {
    if (refreshBusy.current) return
    refreshBusy.current = true
    setRefreshing(true)
    try {
      await Promise.allSettled([
        refetchDoctors(),
        queryClient.refetchQueries({ queryKey: ['clinicHomepage'], exact: true, type: 'active' }),
        ...(!authLoading && sessionId ? [refetchRecs()] : []),
        ...(isAuthenticated ? [refetchNotifs(), queryClient.refetchQueries({ queryKey: ['myAppointments', user?.id], exact: true, type: 'active' })] : []),
      ])
    } finally {
      refreshBusy.current = false
      setRefreshing(false)
    }
  }

  return (
    <ScreenShell>
      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1 bg-slate-50/40"
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        nestedScrollEnabled={true}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor="#28a745"
            colors={['#28a745']}
            onRefresh={() => { void refreshHome() }}
          />
        }
      >
        {/* Header & Search */}
        <HomeHeader
          patientName={patientName}
          isAuthenticated={isAuthenticated}
          unreadCount={unreadData?.unreadCount || 0}
          onNotificationsPress={() => router.push('/notifications')}
          onLoginPress={() => router.push('/(auth)/login')}
        />

        <HomeSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          isLoading={isSearching}
          searchResults={searchResults}
          error={searchError}
          onRetry={() => void retrySearch()}
          showDropdown={Boolean(searchQuery.trim().length >= 2)}
          onSelectPackage={handleSelectSearchPackage}
          onSelectDoctor={handleSelectSearchDoctor}
          onSelectBranch={handleSelectSearchBranch}
          onFilterPress={() => router.push('/doctors')}
        />

        <HomePackageHighlights
          onExplorePress={() => {
            if (!isAuthenticated) router.push('/(auth)/login')
            else router.push('/health-profile-wizard' as any)
          }}
          onViewAllPress={() => router.push('/services')}
          onSpecialtyPress={(specialtyId) =>
            router.push({ pathname: '/services', params: { specialtyId: String(specialtyId) } })
          }
        />

        {/* Chưa đăng nhập: hiển thị Gói khám nổi bật; đã đăng nhập: hiển thị Gợi ý theo hồ sơ */}
        {isAuthenticated ? (
          <RecommendationSection
            source="profile"
            packages={profileRecs.data?.packages || []}
            isLoading={profileRecs.isLoading || recommendations.loadingProfiles}
            onRefresh={recommendations.profileId ? recommendations.refresh : undefined}
            refreshing={recommendations.refreshing}
            error={Boolean(profileRecs.error || recommendations.refreshError || recommendations.profilesError)}
            onRetry={() => { if (recommendations.profilesError) void recommendations.retryProfiles(); else void profileRecs.refetch() }}
            profiles={recommendations.profiles}
            profileId={recommendations.profileId}
            onSelectProfile={recommendations.selectProfile}
            trackingToken={profileRecs.data?.trackingToken}
            onSelectPackage={handleSelectRecommendedPackage}
          />
        ) : (
          <ExplorePackagesSection />
        )}

        {/* 2. [Khối Điều hướng] Danh mục Chuyên khoa (Grid icon nhỏ gọn + Gói chuyên khoa) */}
        <SpecialtiesGridSection />

        {/* 3. [Khối Khám phá] Gói khám nổi bật (Tabs: "Tổng quát" | "Xem gần đây") */}
        {isAuthenticated && <ExplorePackagesSection />}

        {/* 4. [Khối Chuyên gia] Đội ngũ Bác sĩ tiêu biểu */}
        <DoctorsSection
          doctors={filteredDoctors}
          isLoading={loadingDoctors}
          searchQuery={searchQuery}
          onSelectDoctor={handleSelectDoctor}
          onViewAll={() => router.push('/doctors')}
        />

        {/* Khối cơ sở y tế & Thống kê */}
        <FacilitiesSection />
        <ClinicStatsSection />
        <MedicalNewsSection />
      </ScrollView>

      {/* Floating AI Assistant Bubble */}
      <TouchableOpacity
        accessibilityLabel="Mở trợ lý tư vấn AI"
        accessibilityRole="button"
        activeOpacity={0.85}
        onPress={() => router.push('/ai-chat')}
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#0f172a',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.16,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        <Image
          source={require('../../assets/images/ai-bot.png')}
          style={{ width: 44, height: 44 }}
          contentFit="contain"
          transition={200}
        />
      </TouchableOpacity>
    </ScreenShell>
  )
}
