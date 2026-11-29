import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Ionicons from '@expo/vector-icons/Ionicons'
import { ScreenShell } from '../src/components/common'
import { CreateProfileModal } from '../src/components/profile'
import {
  AnalyzingProgressCard,
  StepBodyMetrics,
  StepLifestyle,
  StepMedicalHistory,
  StepRecommendations,
  WizardHeroBanner,
} from '../src/components/profile/health-wizard'
import { useAuthStore } from '../src/store/useAuthStore'
import { patientProfileService, type PatientProfile } from '../src/services/patientProfileService'
import {
  recommendationService,
  type RecommendedPackageItem,
} from '../src/services/recommendationService'

const STEP_TITLES = [
  'Bước 1/4: Hồ sơ & Chỉ số cơ thể',
  'Bước 2/4: Tiền sử bệnh & Dị ứng',
  'Bước 3/4: Thói quen sinh hoạt',
  'Bước 4/4: Gói khám phù hợp với bạn',
]

export default function HealthProfileWizardScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { user, isAuthenticated } = useAuthStore()

  const [step, setStep] = useState(1)
  const [selectedProfileId, setSelectedProfileId] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)

  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [medicalHistory, setMedicalHistory] = useState('')
  const [allergies, setAllergies] = useState('')
  const [familyHistory, setFamilyHistory] = useState('')
  const [smokingStatus, setSmokingStatus] = useState('NEVER')
  const [alcoholUse, setAlcoholUse] = useState('NEVER')
  const [activityLevel, setActivityLevel] = useState('MODERATE')
  const [pregnancyStatus, setPregnancyStatus] = useState('NOT_PREGNANT')
  const [isBreastfeeding, setIsBreastfeeding] = useState(false)

  const [saving, setSaving] = useState(false)
  const [analyzeProgress, setAnalyzeProgress] = useState(0)
  const [recommended, setRecommended] = useState<RecommendedPackageItem[]>([])
  const [checkingExisting, setCheckingExisting] = useState(true)
  const smartEntryCheckedRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const { data: profiles = [], isLoading: loadingProfiles, refetch: refetchProfiles } = useQuery({
    queryKey: ['patientProfiles', user?.id],
    queryFn: () => patientProfileService.getPatientProfiles(),
    enabled: isAuthenticated,
  })

  useEffect(() => {
    if (!isAuthenticated) {
      setCheckingExisting(false)
      return
    }
    if (loadingProfiles) return
    if (!profiles.length) {
      setCheckingExisting(false)
      return
    }
    const target = profiles.find((p) => p.isMainProfile || p.relationshipToAccount === 'SELF')
      || profiles[0]
    setSelectedProfileId((prev) => prev || target.id)

    if (smartEntryCheckedRef.current) return
    smartEntryCheckedRef.current = true

    const hasHealthInfo = Boolean(
      target.height || target.weight || target.bloodGroup
      || target.medicalHistory?.trim() || target.allergies?.trim() || target.familyHistory?.trim(),
    )
    if (!hasHealthInfo) {
      setCheckingExisting(false)
      return
    }

    void recommendationService.getProfileRecommendations(target.id)
      .then((res) => {
        if (!mountedRef.current) return
        if (res?.packages?.length) {
          setRecommended(res.packages)
          setStep(4)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mountedRef.current) setCheckingExisting(false)
      })
  }, [isAuthenticated, profiles, loadingProfiles])

  const selectedProfile: PatientProfile | undefined = useMemo(
    () => profiles.find((p) => p.id === selectedProfileId),
    [profiles, selectedProfileId],
  )

  useEffect(() => {
    if (!selectedProfile) return
    setHeight(selectedProfile.height != null ? String(selectedProfile.height) : '')
    setWeight(selectedProfile.weight != null ? String(selectedProfile.weight) : '')
    setBloodGroup(selectedProfile.bloodGroup || '')
    setMedicalHistory(selectedProfile.medicalHistory || '')
    setAllergies(selectedProfile.allergies || '')
    setFamilyHistory(selectedProfile.familyHistory || '')
    setSmokingStatus(selectedProfile.smokingStatus || 'NEVER')
    setAlcoholUse(selectedProfile.alcoholUse || 'NEVER')
    setActivityLevel(selectedProfile.activityLevel || 'MODERATE')
    setPregnancyStatus(selectedProfile.pregnancyStatus || 'NOT_PREGNANT')
    setIsBreastfeeding(Boolean(selectedProfile.isBreastfeeding))
  }, [selectedProfile?.id])

  const bmiValue = useMemo(() => {
    const h = Number(height)
    const w = Number(weight)
    if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) return null
    const m = h / 100
    return (w / (m * m)).toFixed(1)
  }, [height, weight])

  const handleNextFromStep1 = () => {
    if (!selectedProfile) {
      Alert.alert('Chưa có hồ sơ', 'Vui lòng tạo hoặc chọn một hồ sơ bệnh nhân trước.')
      return
    }
    if (height.trim() && (!Number.isFinite(Number(height)) || Number(height) < 30 || Number(height) > 250)) {
      Alert.alert('Chiều cao chưa hợp lệ', 'Vui lòng nhập chiều cao từ 30 đến 250 cm.')
      return
    }
    if (weight.trim() && (!Number.isFinite(Number(weight)) || Number(weight) < 2 || Number(weight) > 300)) {
      Alert.alert('Cân nặng chưa hợp lệ', 'Vui lòng nhập cân nặng từ 2 đến 300 kg.')
      return
    }
    setStep(2)
  }

  const handleSaveAndRecommend = async () => {
    if (!selectedProfile) return
    setSaving(true)
    setAnalyzeProgress(8)
    const timer = setInterval(() => {
      setAnalyzeProgress((prev) => {
        if (prev >= 92) return prev
        const increment = prev < 40 ? 7 : prev < 75 ? 4 : 1.5
        return Math.min(92, prev + increment)
      })
    }, 180)
    try {
      await patientProfileService.updatePatientProfile(selectedProfile.id, {
        ...(height.trim() ? { height: Number(height) } : {}),
        ...(weight.trim() ? { weight: Number(weight) } : {}),
        ...(bloodGroup && bloodGroup !== 'Chưa rõ' ? { bloodGroup } : {}),
        medicalHistory: medicalHistory.trim() || undefined,
        allergies: allergies.trim() || undefined,
        familyHistory: familyHistory.trim() || null,
        smokingStatus,
        alcoholUse,
        activityLevel,
        ...(selectedProfile.gender === 'FEMALE' ? { pregnancyStatus, isBreastfeeding } : {}),
      })

      await queryClient.invalidateQueries({ queryKey: ['patientProfiles'] })
      await queryClient.invalidateQueries({ queryKey: ['recommendations', 'profile'] })

      let packages: RecommendedPackageItem[] = []
      try {
        const refreshed = await recommendationService.refreshProfileRecommendations(selectedProfile.id)
        packages = refreshed?.packages || []
      } catch {
        const section = await recommendationService.getProfileRecommendations(selectedProfile.id).catch(() => null)
        packages = section?.packages || []
      }
      clearInterval(timer)
      setAnalyzeProgress(100)
      await new Promise((resolve) => setTimeout(resolve, 260))
      setRecommended(packages)
      setStep(4)
    } catch (err: any) {
      clearInterval(timer)
      Alert.alert('Không thể lưu hồ sơ', err?.message || 'Vui lòng thử lại.')
    } finally {
      clearInterval(timer)
      setSaving(false)
    }
  }

  return (
    <ScreenShell>
      {/* Top Bar */}
      <View className="bg-white px-4 py-3 border-b border-slate-100 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => (step > 1 && step < 4 ? setStep(step - 1) : router.back())}
          className="w-10 h-10 rounded-full items-center justify-center active:bg-slate-100"
        >
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text className="text-sm font-bold text-slate-900 flex-1 text-center mr-10">
          {STEP_TITLES[step - 1]}
        </Text>
      </View>

      {/* Progress Bar */}
      <View className="px-5 pt-3 pb-2 bg-white">
        <View className="flex-row gap-2">
          {[1, 2, 3, 4].map((idx) => (
            <View
              key={idx}
              className={`flex-1 h-1.5 rounded-full ${idx <= step ? 'bg-primary-600' : 'bg-slate-200'}`}
            />
          ))}
        </View>
      </View>

      <ScrollView className="flex-1 bg-white" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        {checkingExisting ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator size="small" color="#16a34a" />
            <Text className="text-xs text-slate-500 mt-3">Đang kiểm tra hồ sơ sức khỏe...</Text>
          </View>
        ) : (
        <>
        {step === 1 && (
          <>
            <WizardHeroBanner
              imageSource={require('../assets/images/wizard-step1-body.jpg')}
              title="Thông số cơ thể của bạn"
              subtitle="Chiều cao, cân nặng và nhóm máu giúp đánh giá tổng quan thể trạng khi tầm soát."
            />
            <StepBodyMetrics
            profiles={profiles}
            loadingProfiles={loadingProfiles}
            selectedProfileId={selectedProfileId}
            onSelectProfile={setSelectedProfileId}
            onOpenCreateModal={() => setShowCreateModal(true)}
            height={height}
            onChangeHeight={setHeight}
            weight={weight}
            onChangeWeight={setWeight}
            bmiValue={bmiValue}
            bloodGroup={bloodGroup}
            onSelectBloodGroup={setBloodGroup}
          />
          </>
        )}

        {step === 2 && (
          <>
            <WizardHeroBanner
              imageSource={require('../assets/images/wizard-step2-history.jpg')}
              title="Tiền sử bệnh & Dị ứng"
              subtitle="Thông tin bệnh nền và dị ứng giúp AI chọn đúng gói khám an toàn, sát nhu cầu."
            />
            <StepMedicalHistory
            medicalHistory={medicalHistory}
            onChangeMedicalHistory={setMedicalHistory}
            allergies={allergies}
            onChangeAllergies={setAllergies}
            familyHistory={familyHistory}
            onChangeFamilyHistory={setFamilyHistory}
          />
          </>
        )}

        {step === 3 && saving && (
          <AnalyzingProgressCard progress={analyzeProgress} />
        )}

        {step === 3 && !saving && (
          <>
            <WizardHeroBanner
              imageSource={require('../assets/images/wizard-step3-lifestyle.jpg')}
              title="Thói quen sinh hoạt"
              subtitle="Mức độ vận động và thói quen hằng ngày ảnh hưởng đến nguy cơ tim mạch, chuyển hóa."
            />
            <StepLifestyle
            isFemale={selectedProfile?.gender === 'FEMALE'}
            smokingStatus={smokingStatus}
            onChangeSmokingStatus={setSmokingStatus}
            alcoholUse={alcoholUse}
            onChangeAlcoholUse={setAlcoholUse}
            activityLevel={activityLevel}
            onChangeActivityLevel={setActivityLevel}
            pregnancyStatus={pregnancyStatus}
            onChangePregnancyStatus={setPregnancyStatus}
            isBreastfeeding={isBreastfeeding}
            onToggleBreastfeeding={() => setIsBreastfeeding((prev) => !prev)}
          />
          </>
        )}

        {step === 4 && (
          <StepRecommendations
            profileName={selectedProfile?.fullName}
            packages={recommended}
            onSelectPackage={(packageId) => router.push({ pathname: '/package/[id]', params: { id: packageId } })}
            onViewAllServices={() => router.replace('/services')}
          />
        )}
        </>
        )}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="bg-white px-5 py-3.5 border-t border-slate-100 flex-row items-center gap-3">
        {step > 1 && step < 4 && (
          <TouchableOpacity
            onPress={() => setStep(step - 1)}
            disabled={saving}
            accessibilityLabel="Quay lại bước trước"
            className="w-12 h-12 rounded-lg bg-slate-100 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={20} color="#334155" />
          </TouchableOpacity>
        )}

        {step === 1 && (
          <TouchableOpacity
            onPress={handleNextFromStep1}
            className="flex-1 h-12 bg-primary-600 rounded-lg items-center justify-center flex-row gap-2"
          >
            <Text className="text-sm font-bold text-white">Tiếp tục</Text>
            <Ionicons name="arrow-forward" size={16} color="#ffffff" />
          </TouchableOpacity>
        )}

        {step === 2 && (
          <TouchableOpacity
            onPress={() => setStep(3)}
            className="flex-1 h-12 bg-primary-600 rounded-lg items-center justify-center flex-row gap-2"
          >
            <Text className="text-sm font-bold text-white">Tiếp tục</Text>
            <Ionicons name="arrow-forward" size={16} color="#ffffff" />
          </TouchableOpacity>
        )}

        {step === 3 && (
          <TouchableOpacity
            onPress={() => void handleSaveAndRecommend()}
            disabled={saving}
            className="flex-1 h-12 bg-primary-600 rounded-lg items-center flex-row justify-center gap-2 disabled:opacity-60"
          >
            <Text className="text-sm font-bold text-white">
              {saving ? `Đang phân tích (${Math.round(analyzeProgress)}%)` : 'Hoàn tất & Xem gợi ý'}
            </Text>
          </TouchableOpacity>
        )}

        {step === 4 && (
          <>
            <TouchableOpacity
              onPress={() => setStep(1)}
              className="px-4 h-12 rounded-lg border border-slate-200 bg-white items-center justify-center"
            >
              <Text className="text-sm font-semibold text-slate-700">Cập nhật hồ sơ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.replace('/(tabs)')}
              className="flex-1 h-12 bg-primary-600 rounded-lg items-center justify-center"
            >
              <Text className="text-sm font-bold text-white">Về trang chủ</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <CreateProfileModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false)
          void refetchProfiles()
        }}
      />
    </ScreenShell>
  )
}
