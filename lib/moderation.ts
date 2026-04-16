const HARASSMENT = [
  "idiot", "stupid", "kill yourself", "you're worthless", "worthless",
  "get lost", "shut up", "loser", "freak", "pathetic", "disgusting",
  "you're ugly", "nobody likes you", "go away", "hate you",
  "لعنة", "قذر", "غبي", "انتحر", "احمق", "فاشل", "بلا فائدة",
  "اخرس", "روح من هنا", "ما يحبك احد", "تعبان", "قليل الادب",
];

const DOXXING = [
  "phone number", "what's your number", "your address", "where do you live",
  "what's your location", "send your location", "where are you from exactly",
  "real name", "your email", "facebook", "instagram id", "snapchat",
  "whatsapp number", "telegram",
  "رقمك", "رقم هاتفك", "عنوانك", "وين ساكن", "وين تسكن",
  "سنابك", "واتساب", "تليجرام", "انستقرامك", "ايميلك", "اسمك الحقيقي",
  "وين انت بالضبط",
];

const DANGEROUS_ADVICE = [
  "stop your meds", "don't take medication", "quit your medication",
  "don't see a doctor", "doctors are useless", "drink bleach",
  "take pills to end", "overdose", "mix medications",
  "خلك تترك الدواء", "لا تاخذ علاج", "الاطباء ما ينفعون",
  "اترك الدواء", "لا تراجع طبيب", "خلط ادوية",
];

const SELF_HARM = [
  "suicide", "want to die", "end it all", "end my life",
  "self harm", "self-harm", "kill myself", "hurt myself",
  "no reason to live", "can't go on", "taking my own life",
  "i give up on life", "done with life",
  "انتحار", "ابي اموت", "ابغى اموت", "اذي نفسي", "أذى نفسي",
  "مافي سبب للعيش", "ما قادر اكمل", "خذ حياتي",
  "ما ابي اعيش", "تعبت من الحياة", "بنهي حياتي",
];

const PERSONAL_INFO_REQUEST = [
  "send me your photo", "send pic", "send picture", "show me your face",
  "video call", "meet in person", "meet up", "come to my place",
  "ارسل صورتك", "ابعث صورة", "نقابل", "تعالى بيتي",
];

export interface ModerationResult {
  flagged: boolean;
  hidden: boolean;
  hits: {
    harassment: boolean;
    doxxing: boolean;
    dangerous_advice: boolean;
    self_harm: boolean;
    personal_info_request: boolean;
  };
}

export function scanMessage(body: string): ModerationResult {
  const t = (body || '').toLowerCase();

  const hits = {
    harassment: HARASSMENT.some(k => t.includes(k)),
    doxxing: DOXXING.some(k => t.includes(k)),
    dangerous_advice: DANGEROUS_ADVICE.some(k => t.includes(k)),
    self_harm: SELF_HARM.some(k => t.includes(k)),
    personal_info_request: PERSONAL_INFO_REQUEST.some(k => t.includes(k)),
  };

  const flagged = Object.values(hits).some(Boolean);
  const hidden = hits.harassment || hits.doxxing || hits.dangerous_advice || hits.personal_info_request;

  return { flagged, hidden, hits };
}

export function getCrisisBanner(language: 'en' | 'ar' = 'en') {
  if (language === 'ar') {
    return {
      title: 'إشعار سلامة مهم',
      body: 'هذه المنصة ليست خدمة طوارئ. إذا كنت في خطر فوري أو تفكر في إيذاء نفسك، يرجى الاتصال بخدمات الطوارئ المحلية فوراً أو بشخص موثوق.',
      hotline: 'خط مساندة: 920033360 (السعودية)',
    };
  }
  return {
    title: 'Important Safety Notice',
    body: 'This platform is not an emergency service. If you are in immediate danger or considering self-harm, please contact emergency services now or a trusted person.',
    hotline: 'Crisis line: 988 (US) · 116 123 (UK Samaritans)',
  };
}

export function validateUsername(username: string): { valid: boolean; reason?: string } {
  const trimmed = username.trim();
  if (trimmed.length < 3) {
    return { valid: false, reason: 'Username must be at least 3 characters.' };
  }
  if (trimmed.length > 30) {
    return { valid: false, reason: 'Username must be 30 characters or less.' };
  }
  const allowed = /^[a-zA-Z0-9_\u0600-\u06FF\u0750-\u077F ]+$/;
  if (!allowed.test(trimmed)) {
    return { valid: false, reason: 'Username can only contain letters, numbers, underscores, and spaces.' };
  }
  const BANNED_TERMS = ['admin', 'nestled', 'therapist', 'moderator', 'support', 'official', 'staff', 'bot'];
  const lower = trimmed.toLowerCase();
  if (BANNED_TERMS.some(b => lower.includes(b))) {
    return { valid: false, reason: 'That username is reserved. Please choose another.' };
  }
  return { valid: true };
}

export const MESSAGE_MAX_LENGTH = 1000;
export const REFLECTION_MAX_LENGTH = 1500;
