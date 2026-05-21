// Cultural & Linguistic Diversity (CALD) helpers.
//
// Stores a lightweight UI language preference + plain-English mode in
// AsyncStorage. Used by NDIS info screens to swap intro copy. Full
// translation of long-form policy text is out of scope for this primitive
// — the toggle lets users opt into plain English and surfaces an
// Acknowledgement of Country across the app.

import AsyncStorage from '@react-native-async-storage/async-storage';

export type CaldLanguage = 'en' | 'plain' | 'ar' | 'vi' | 'zh';

export interface CaldPrefs {
  language: CaldLanguage;
  acknowledgeCountry: boolean;
}

export const CALD_LANGUAGES: { code: CaldLanguage; label: string; native: string }[] = [
  { code: 'en',    label: 'English',           native: 'English' },
  { code: 'plain', label: 'Plain English',     native: 'Easy read' },
  { code: 'ar',    label: 'Arabic',            native: 'العربية' },
  { code: 'vi',    label: 'Vietnamese',        native: 'Tiếng Việt' },
  { code: 'zh',    label: 'Mandarin Chinese',  native: '中文' },
];

const STORAGE_KEY = 'caldPrefs';

const DEFAULT_PREFS: CaldPrefs = {
  language: 'en',
  acknowledgeCountry: true,
};

export async function loadCaldPrefs(): Promise<CaldPrefs> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function saveCaldPrefs(prefs: CaldPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // best-effort
  }
}

// ─── Translation tables ────────────────────────────────────────────────────
//
// Keep keys small. Long policy text stays English — only headers, key
// labels, and intro sentences need translation for accessibility.

type TranslationKey =
  | 'ndis.priceGuide.title'
  | 'ndis.priceGuide.intro'
  | 'sda.title'
  | 'sda.intro'
  | 'complaints.title'
  | 'complaints.intro'
  | 'bsp.title'
  | 'bsp.intro'
  | 'acknowledgeOfCountry';

const STRINGS: Record<CaldLanguage, Record<TranslationKey, string>> = {
  en: {
    'ndis.priceGuide.title': 'NDIS Price Guide',
    'ndis.priceGuide.intro': 'Maximum prices providers can charge under the NDIS Pricing Arrangements and Price Limits.',
    'sda.title': 'Specialist Disability Accommodation',
    'sda.intro': 'SDA is housing designed for participants with extreme functional impairment or very high support needs.',
    'complaints.title': 'Complaints & Feedback',
    'complaints.intro': 'You have a right to make a complaint. The NDIS Commission can investigate concerns about providers.',
    'bsp.title': 'Behaviour Support Plan',
    'bsp.intro': 'A BSP is a plan to support a participant who shows behaviours of concern. Restrictive practices must be reduced over time.',
    acknowledgeOfCountry: 'VocaLink acknowledges the Traditional Custodians of the lands across Australia, and pays respects to Elders past, present and emerging.',
  },
  plain: {
    'ndis.priceGuide.title': 'NDIS Prices',
    'ndis.priceGuide.intro': 'This is the most a provider can charge you. The NDIS sets these prices.',
    'sda.title': 'SDA — Special Housing',
    'sda.intro': 'SDA is housing for people who need a lot of support. It is for people with very high needs.',
    'complaints.title': 'Make a Complaint',
    'complaints.intro': 'If a provider is not okay, you can tell the NDIS Commission. They will look into it. You have a right to complain.',
    'bsp.title': 'Behaviour Support Plan',
    'bsp.intro': 'A plan to help a person when their behaviour is hard. The plan must use less force over time.',
    acknowledgeOfCountry: 'We say thank you to the First Peoples of this land. We respect Elders — past, now, and to come.',
  },
  ar: {
    'ndis.priceGuide.title': 'دليل أسعار NDIS',
    'ndis.priceGuide.intro': 'الأسعار القصوى التي يمكن لمزودي الخدمة تقاضيها وفقًا لـ NDIS.',
    'sda.title': 'سكن الإعاقة المتخصص (SDA)',
    'sda.intro': 'SDA هو سكن مصمم للمشاركين الذين يحتاجون دعمًا عاليًا جدًا.',
    'complaints.title': 'الشكاوى والملاحظات',
    'complaints.intro': 'لديك الحق في تقديم شكوى. يمكن للجنة NDIS التحقيق في المخاوف.',
    'bsp.title': 'خطة دعم السلوك',
    'bsp.intro': 'خطة لدعم المشاركين الذين يظهرون سلوكيات مقلقة. يجب تقليل الممارسات التقييدية بمرور الوقت.',
    acknowledgeOfCountry: 'يقر VocaLink بأصحاب الأرض الأصليين في جميع أنحاء أستراليا، ويقدم احترامه للشيوخ في الماضي والحاضر والمستقبل.',
  },
  vi: {
    'ndis.priceGuide.title': 'Bảng Giá NDIS',
    'ndis.priceGuide.intro': 'Mức giá tối đa mà nhà cung cấp dịch vụ có thể tính theo NDIS.',
    'sda.title': 'Nhà Ở Hỗ Trợ Khuyết Tật Đặc Biệt (SDA)',
    'sda.intro': 'SDA là nhà ở dành cho người tham gia có nhu cầu hỗ trợ rất cao.',
    'complaints.title': 'Khiếu Nại & Phản Hồi',
    'complaints.intro': 'Bạn có quyền khiếu nại. Ủy ban NDIS có thể điều tra các mối quan ngại về nhà cung cấp.',
    'bsp.title': 'Kế Hoạch Hỗ Trợ Hành Vi',
    'bsp.intro': 'Kế hoạch hỗ trợ người tham gia có hành vi đáng lo ngại. Các biện pháp hạn chế phải được giảm dần theo thời gian.',
    acknowledgeOfCountry: 'VocaLink ghi nhận những Người Giữ Đất Truyền Thống trên khắp nước Úc, và bày tỏ sự kính trọng đối với các Bậc Trưởng Lão trong quá khứ, hiện tại và tương lai.',
  },
  zh: {
    'ndis.priceGuide.title': 'NDIS 价格指南',
    'ndis.priceGuide.intro': '服务提供者根据 NDIS 定价规定可以收取的最高费用。',
    'sda.title': '特殊残疾住宿（SDA）',
    'sda.intro': 'SDA 是为有非常高支持需求的参与者设计的住房。',
    'complaints.title': '投诉与反馈',
    'complaints.intro': '您有权提出投诉。NDIS 委员会可以调查对服务提供者的担忧。',
    'bsp.title': '行为支持计划',
    'bsp.intro': '帮助有令人担忧行为的参与者的计划。限制性做法必须随时间减少。',
    acknowledgeOfCountry: 'VocaLink 致敬澳大利亚各地土地的传统守护者，并向过去、现在和未来的长老致以敬意。',
  },
};

export function t(key: TranslationKey, lang: CaldLanguage): string {
  return STRINGS[lang]?.[key] ?? STRINGS.en[key];
}
