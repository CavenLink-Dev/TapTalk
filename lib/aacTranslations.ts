// lib/aacTranslations.ts
// Bilingual label support for common AAC symbols.
// Maps English labels to CALD languages supported by VocaLink.
// Covers the ~80 most common AAC core vocabulary words.

export type BilingualLang = 'ar' | 'vi' | 'zh' | 'el';

const TRANSLATIONS: Record<string, Partial<Record<BilingualLang, string>>> = {
  // Core actions
  'want':       { ar: 'أريد',    vi: 'muốn',      zh: '想要',  el: 'θέλω' },
  'need':       { ar: 'أحتاج',   vi: 'cần',       zh: '需要',  el: 'χρειάζομαι' },
  'help':       { ar: 'مساعدة',  vi: 'giúp đỡ',   zh: '帮助',  el: 'βοήθεια' },
  'stop':       { ar: 'توقف',    vi: 'dừng lại',  zh: '停止',  el: 'σταμάτα' },
  'go':         { ar: 'اذهب',    vi: 'đi',        zh: '去',    el: 'πήγαινε' },
  'more':       { ar: 'أكثر',    vi: 'thêm',      zh: '更多',  el: 'περισσότερο' },
  'yes':        { ar: 'نعم',     vi: 'có',        zh: '是',    el: 'ναι' },
  'no':         { ar: 'لا',      vi: 'không',     zh: '不',    el: 'όχι' },
  'please':     { ar: 'من فضلك', vi: 'xin vui lòng', zh: '请', el: 'παρακαλώ' },
  'thank you':  { ar: 'شكراً',   vi: 'cảm ơn',    zh: '谢谢',  el: 'ευχαριστώ' },
  // People
  'me':         { ar: 'أنا',     vi: 'tôi',       zh: '我',    el: 'εγώ' },
  'you':        { ar: 'أنت',     vi: 'bạn',       zh: '你',    el: 'εσύ' },
  'mum':        { ar: 'أمي',     vi: 'mẹ',        zh: '妈妈',  el: 'μαμά' },
  'dad':        { ar: 'أبي',     vi: 'ba',        zh: '爸爸',  el: 'μπαμπάς' },
  'carer':      { ar: 'مقدم رعاية', vi: 'người chăm sóc', zh: '护理员', el: 'φροντιστής' },
  'doctor':     { ar: 'طبيب',    vi: 'bác sĩ',    zh: '医生',  el: 'γιατρός' },
  'friend':     { ar: 'صديق',    vi: 'bạn bè',    zh: '朋友',  el: 'φίλος' },
  // Food & drink
  'eat':        { ar: 'أكل',     vi: 'ăn',        zh: '吃',    el: 'τρώω' },
  'drink':      { ar: 'شرب',     vi: 'uống',      zh: '喝',    el: 'πίνω' },
  'water':      { ar: 'ماء',     vi: 'nước',      zh: '水',    el: 'νερό' },
  'food':       { ar: 'طعام',    vi: 'thức ăn',   zh: '食物',  el: 'φαγητό' },
  'hungry':     { ar: 'جائع',    vi: 'đói',       zh: '饿了',  el: 'πεινάω' },
  'thirsty':    { ar: 'عطشان',   vi: 'khát',      zh: '口渴',  el: 'διψάω' },
  'milk':       { ar: 'حليب',    vi: 'sữa',       zh: '牛奶',  el: 'γάλα' },
  'bread':      { ar: 'خبز',     vi: 'bánh mì',   zh: '面包',  el: 'ψωμί' },
  // Feelings
  'happy':      { ar: 'سعيد',    vi: 'vui',       zh: '快乐',  el: 'χαρούμενος' },
  'sad':        { ar: 'حزين',    vi: 'buồn',      zh: '难过',  el: 'λυπημένος' },
  'pain':       { ar: 'ألم',     vi: 'đau',       zh: '疼痛',  el: 'πόνος' },
  'scared':     { ar: 'خائف',    vi: 'sợ',        zh: '害怕',  el: 'φοβάμαι' },
  'tired':      { ar: 'متعب',    vi: 'mệt',       zh: '累了',  el: 'κουρασμένος' },
  'sick':       { ar: 'مريض',    vi: 'ốm',        zh: '生病',  el: 'άρρωστος' },
  'hot':        { ar: 'حار',     vi: 'nóng',      zh: '热',    el: 'ζέστη' },
  'cold':       { ar: 'بارد',    vi: 'lạnh',      zh: '冷',    el: 'κρύο' },
  // Places
  'home':       { ar: 'منزل',    vi: 'nhà',       zh: '家',    el: 'σπίτι' },
  'school':     { ar: 'مدرسة',   vi: 'trường học', zh: '学校', el: 'σχολείο' },
  'toilet':     { ar: 'مرحاض',   vi: 'nhà vệ sinh', zh: '厕所', el: 'τουαλέτα' },
  'hospital':   { ar: 'مستشفى',  vi: 'bệnh viện', zh: '医院',  el: 'νοσοκομείο' },
  // Activities
  'play':       { ar: 'لعب',     vi: 'chơi',      zh: '玩',    el: 'παίζω' },
  'sleep':      { ar: 'نوم',     vi: 'ngủ',       zh: '睡觉',  el: 'κοιμάμαι' },
  'walk':       { ar: 'مشي',     vi: 'đi bộ',     zh: '走路',  el: 'περπατώ' },
  'read':       { ar: 'قراءة',   vi: 'đọc',       zh: '读书',  el: 'διαβάζω' },
  'shower':     { ar: 'استحمام', vi: 'tắm',       zh: '洗澡',  el: 'ντουζ' },
  // Communication
  'talk':       { ar: 'تحدث',    vi: 'nói chuyện', zh: '说话', el: 'μιλώ' },
  'listen':     { ar: 'استمع',   vi: 'lắng nghe', zh: '听',    el: 'ακούω' },
  'wait':       { ar: 'انتظر',   vi: 'chờ đợi',   zh: '等待',  el: 'περιμένω' },
  'now':        { ar: 'الآن',    vi: 'bây giờ',   zh: '现在',  el: 'τώρα' },
  'later':      { ar: 'لاحقاً',  vi: 'sau này',   zh: '稍后',  el: 'αργότερα' },
  'finished':   { ar: 'انتهى',   vi: 'xong',      zh: '完了',  el: 'τελείωσε' },
  // Sensory
  'loud':       { ar: 'صاخب',    vi: 'ồn ào',     zh: '响',    el: 'δυνατός' },
  'quiet':      { ar: 'هادئ',    vi: 'yên tĩnh',  zh: '安静',  el: 'ήσυχος' },
  // Emergency
  'emergency':  { ar: 'طوارئ',   vi: 'khẩn cấp',  zh: '紧急',  el: 'έκτακτη ανάγκη' },
  'call':       { ar: 'اتصل',    vi: 'gọi điện',  zh: '打电话', el: 'τηλεφώνησε' },
};

/** Return translation of a word for a given language, or null if unavailable. */
export function getTranslation(word: string, lang: string): string | null {
  if (!lang || lang === 'en' || lang === 'plain') return null;
  const key = word.toLowerCase().trim();
  const entry = TRANSLATIONS[key];
  if (!entry) return null;
  return entry[lang as BilingualLang] ?? null;
}
