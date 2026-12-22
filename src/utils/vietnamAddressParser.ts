import provinceData from './province.json'
import wardData from './ward.json'

export type DivisionItem = {
  code: string
  name: string
}

export type ProvinceEntry = {
  code: string
  name: string
  slug: string
  type: string
  name_with_type: string
}

export type WardEntry = {
  code: string
  name: string
  type: string
  slug: string
  name_with_type: string
  path: string
  path_with_type: string
  parent_code: string
}

const provincesRecord = provinceData as Record<string, ProvinceEntry>
const wardsRecord = wardData as Record<string, WardEntry>

const provincesList: ProvinceEntry[] = Object.values(provincesRecord)
const wardsListAll: WardEntry[] = Object.values(wardsRecord)

// Lấy danh sách 34 Tỉnh / Thành phố mới
export function getProvinces(): DivisionItem[] {
  return provincesList.map((p) => ({
    code: p.code,
    name: p.name_with_type,
  }))
}

// Lấy danh sách Phường / Xã mới theo mã Tỉnh
export function getWards(provinceCode: string): DivisionItem[] {
  if (!provinceCode) return []
  return wardsListAll
    .filter((w) => w.parent_code === String(provinceCode))
    .map((w) => ({
      code: w.code,
      name: w.name_with_type,
    }))
}

export type MatchedAddressResult = {
  provinceCode: string
  provinceName: string
  wardCode: string
  wardName: string
  wardsList: DivisionItem[]
  streetAddress: string
}

export function cleanVietnameseText(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function stripAdministrativePrefix(str: string): string {
  const cleaned = cleanVietnameseText(str)
  return cleaned
    .replace(/^(thanh pho|tinh|tp|quan|huyen|thi xa|tx|phuong|xa|thi tran|tt|ap|thon|to|khu pho|kp)\s+/gi, '')
    .trim()
}

// Bảng ánh xạ các Tỉnh / Thành phố cũ (trước sáp nhập) sang 34 Tỉnh / Thành phố mới
const OLD_PROVINCE_TO_NEW: Record<string, string> = {
  'ben tre': '44',
  'tra vinh': '44',
  'soc trang': '44',
  'hau giang': '44',
  'kien giang': '44',
  'vinh long': '44',
  'tien giang': '24',
  'long an': '24',
  'dong thap': '24',
  'binh duong': '23',
  'binh phuoc': '23',
  'ba ria vung tau': '23',
  'vung tau': '23',
  'dong nai': '23',
  'bac giang': '18',
  'bac ninh': '18',
  'bac lieu': '19',
  'ca mau': '19',
  'dak nong': '21',
  'dak lak': '21',
  'dac lac': '21',
  'kon tum': '25',
  'gia lai': '25',
  'hai duong': '27',
  'hung yen': '27',
  'ninh thuan': '28',
  'binh thuan': '28',
  'khanh hoa': '28',
  'yen bai': '32',
  'lao cai': '32',
  'nam dinh': '34',
  'ha nam': '34',
  'ninh binh': '34',
  'vinh phuc': '35',
  'hoa binh': '35',
  'phu tho': '35',
  'binh dinh': '36',
  'quang ngai': '36',
  'quang binh': '38',
  'quang tri': '38',
  'bac kan': '41',
  'thai nguyen': '41',
  'ha giang': '43',
  'tuyen quang': '43',
  'ha noi': '11',
  'ho chi minh': '12',
  'hcm': '12',
  'tp hcm': '12',
  'sai gon': '12',
  'da nang': '13',
  'hai phong': '14',
  'can tho': '15',
  'hue': '16',
  'thua thien hue': '16',
  'an giang': '17',
  'cao bang': '20',
  'dien bien': '22',
  'ha tinh': '26',
  'lai chau': '29',
  'lam dong': '30',
  'lang son': '31',
  'nghe an': '33',
  'quang ninh': '37',
  'son la': '39',
  'tay ninh': '40',
  'thanh hoa': '42',
}

// Bóc tách & convert tự động địa chỉ từ CCCD sang địa chỉ mới 2 cấp (Tỉnh ➔ Xã/Phường)
export function parseAndMatchVietnamAddress(rawAddress: string): Partial<MatchedAddressResult> {
  if (!rawAddress || !rawAddress.trim()) {
    return {}
  }

  const address = rawAddress.trim()
  const segments = address
    .split(/[,;\-]+/)
    .map((s) => s.trim())
    .filter(Boolean)

  if (segments.length === 0) {
    return { streetAddress: address }
  }

  const matchedIndices = new Set<number>()

  // 1. Nhận diện Tỉnh / Thành phố mới (hoặc từ tên Tỉnh cũ qua bảng ánh xạ)
  let targetProvCode: string | null = null

  for (let i = segments.length - 1; i >= 0; i--) {
    const sClean = cleanVietnameseText(segments[i])
    const sStripped = stripAdministrativePrefix(segments[i])

    if (OLD_PROVINCE_TO_NEW[sStripped] || OLD_PROVINCE_TO_NEW[sClean]) {
      targetProvCode = OLD_PROVINCE_TO_NEW[sStripped] || OLD_PROVINCE_TO_NEW[sClean]
      matchedIndices.add(i)
      break
    }

    const pMatch = provincesList.find(
      (p) =>
        stripAdministrativePrefix(p.name) === sStripped ||
        stripAdministrativePrefix(p.name_with_type) === sStripped ||
        cleanVietnameseText(p.name) === sClean
    )
    if (pMatch) {
      targetProvCode = pMatch.code
      matchedIndices.add(i)
      break
    }
  }

  // 2. Nhận diện Phường / Xã mới
  let matchedWard: WardEntry | null = null
  const availableWards = targetProvCode
    ? wardsListAll.filter((w) => w.parent_code === targetProvCode)
    : wardsListAll

  // Quét các segment từ phải sang trái để tìm Xã/Phường
  for (let i = segments.length - 1; i >= 0; i--) {
    if (matchedIndices.has(i)) continue
    const sClean = cleanVietnameseText(segments[i])
    const sStripped = stripAdministrativePrefix(segments[i])
    if (!sStripped) continue

    // Khớp chính xác tên xã trong danh sách xã của tỉnh này
    const wMatch = availableWards.find((w) => {
      const wStripped = stripAdministrativePrefix(w.name)
      const wClean = cleanVietnameseText(w.name)
      return (
        wStripped === sStripped ||
        wClean === sClean ||
        cleanVietnameseText(w.name_with_type) === sClean
      )
    })

    if (wMatch) {
      matchedWard = wMatch
      targetProvCode = wMatch.parent_code
      matchedIndices.add(i)
      break
    }
  }

  // Nếu chưa tìm thấy Xã trong tỉnh, thử tìm trong toàn bộ 3.321 Xã/Phường
  if (!matchedWard) {
    for (let i = segments.length - 1; i >= 0; i--) {
      if (matchedIndices.has(i)) continue
      const sStripped = stripAdministrativePrefix(segments[i])
      if (!sStripped || sStripped.length < 3) continue

      const wMatch = wardsListAll.find((w) => {
        const wStripped = stripAdministrativePrefix(w.name)
        return wStripped === sStripped
      })

      if (wMatch) {
        matchedWard = wMatch
        targetProvCode = wMatch.parent_code
        matchedIndices.add(i)
        break
      }
    }
  }

  // 3. Trích xuất Địa chỉ cụ thể từ các phần còn lại
  const remainingSegments = segments.filter((_, idx) => !matchedIndices.has(idx))
  const province = targetProvCode ? provincesRecord[targetProvCode] : null
  const wardsList = targetProvCode ? getWards(targetProvCode) : []

  return {
    provinceCode: targetProvCode || '',
    provinceName: province ? province.name_with_type : '',
    wardCode: matchedWard ? matchedWard.code : '',
    wardName: matchedWard ? matchedWard.name_with_type : '',
    wardsList,
    streetAddress: remainingSegments.length > 0 ? remainingSegments.join(', ') : address,
  }
}
