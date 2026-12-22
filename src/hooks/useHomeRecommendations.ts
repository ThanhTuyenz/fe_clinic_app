import { useMemo } from 'react'
import { useMutation, useQueries, useQuery } from '@tanstack/react-query'
import { patientProfileService } from '../services/patientProfileService'
import { recommendationService, type RecommendedPackageItem } from '../services/recommendationService'

export function useHomeRecommendations(userId?: string, isAuthenticated = false, sessionId?: string, ready = true) {
  const profiles = useQuery({
    queryKey: ['patientProfiles', userId],
    queryFn: () => patientProfileService.getPatientProfiles(),
    enabled: ready && isAuthenticated,
    staleTime: 60_000,
  })
  const list = isAuthenticated ? profiles.data || [] : []
  const profileId =
    list.find((item) => item.isMainProfile || item.relationshipToAccount === 'SELF')?.id ||
    list[0]?.id

  const profileQueries = useQueries({
    queries: list.map((item) => ({
      queryKey: ['recommendations', 'profile', userId, sessionId, item.id],
      queryFn: () => recommendationService.getProfileRecommendations(item.id, sessionId),
      enabled: ready && isAuthenticated && profiles.isSuccess,
      staleTime: 60_000,
      refetchInterval: (query: any) =>
        query.state.data?.status === 'PENDING' && query.state.dataUpdateCount < 12 ? 10_000 : false,
    })),
  })

  const combinedProfileData = useMemo(() => {
    const byPackage = new Map<string, RecommendedPackageItem>()
    let trackingToken: string | undefined
    let updatedAt = ''
    let fromCache = false

    profileQueries.forEach((result, profileIndex) => {
      const profileItem = list[profileIndex]
      const data = result.data
      if (!profileItem || !data || data.profileId !== profileItem.id) return
      if (!trackingToken && data.trackingToken) trackingToken = data.trackingToken
      if (data.updatedAt && data.updatedAt > updatedAt) updatedAt = data.updatedAt
      if (data.fromCache) fromCache = true

      const profileName =
        profileItem.isMainProfile || profileItem.relationshipToAccount === 'SELF'
          ? 'bạn'
          : profileItem.fullName

      data.packages.forEach((item, index) => {
        const match = {
          profileId: profileItem.id,
          profileName,
          clinicalReason: item.clinicalReason,
          position: index + 1,
        }
        const existing = byPackage.get(item.packageId)
        if (existing) {
          existing.profileMatches?.push(match)
        } else {
          byPackage.set(item.packageId, { ...item, profileMatches: [match] })
        }
      })
    })

    const packages = [...byPackage.values()].map((pkg) => ({
      ...pkg,
      clinicalReason: pkg.profileMatches?.length
        ? pkg.profileMatches
            .map((m) => `${m.profileName}: ${m.clinicalReason || 'Phù hợp với hồ sơ sức khỏe.'}`)
            .join('\n')
        : pkg.clinicalReason,
    }))

    return {
      status: packages.length ? ('READY' as const) : ('EMPTY' as const),
      trackingToken,
      updatedAt,
      fromCache,
      packages,
    }
  }, [list, profileQueries])

  const profile = {
    data: combinedProfileData,
    isLoading: profileQueries.some((q) => q.isLoading),
    error: profileQueries.every((q) => q.isError) && profileQueries.length > 0 ? profileQueries[0].error : null,
    refetch: () => Promise.all(profileQueries.map((q) => q.refetch())),
  }

  const behavior = useQuery({
    queryKey: ['recommendations', 'behavior', isAuthenticated ? userId : 'guest', sessionId],
    queryFn: () => recommendationService.getBehaviorRecommendations(sessionId),
    enabled: ready && Boolean(sessionId),
    staleTime: 0,
  })

  const refresh = useMutation({
    mutationFn: async () => {
      if (!ready || !isAuthenticated || !list.length) return
      await Promise.all(list.map((p) => recommendationService.refreshProfileRecommendations(p.id)))
      await profile.refetch()
    },
  })

  const refetch = () =>
    Promise.all([
      ...(isAuthenticated && list.length ? [profile.refetch()] : []),
      ...(ready && sessionId ? [behavior.refetch()] : []),
    ])

  return {
    profile,
    behavior,
    refetch,
    profiles: list,
    profileId,
    refresh: () => refresh.mutate(),
    refreshing: refresh.isPending,
    refreshError: refresh.error,
    profilesError: profiles.error,
    loadingProfiles: isAuthenticated && profiles.isLoading,
    retryProfiles: profiles.refetch,
  }
}
