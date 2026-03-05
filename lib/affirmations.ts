export interface Affirmation {
  en: string;
  ar: string;
}

export const AFFIRMATIONS: Affirmation[] = [
  { en: 'You are stronger than you think, and braver than you believe.', ar: 'أنت أقوى مما تظن، وأشجع مما تعتقد.' },
  { en: 'Every sunrise is a new chance to begin again.', ar: 'كل شروق شمس هو فرصة جديدة للبدء من جديد.' },
  { en: 'Your feelings matter. Your story matters. You matter.', ar: 'مشاعرك مهمة. قصتك مهمة. أنت مهم.' },
  { en: 'Healing is not linear. Be gentle with yourself.', ar: 'التعافي ليس خطاً مستقيماً. كن لطيفاً مع نفسك.' },
  { en: 'You deserve peace, and it begins within you.', ar: 'أنت تستحق السلام، وهو يبدأ من داخلك.' },
  { en: 'One step at a time. One breath at a time.', ar: 'خطوة بخطوة. نفس بنفس.' },
  { en: 'The world is better because you are in it.', ar: 'العالم أفضل بوجودك فيه.' },
  { en: 'Your vulnerability is your strength.', ar: 'ضعفك هو قوتك.' },
  { en: 'It is okay to rest. You have done enough.', ar: 'لا بأس بالراحة. لقد فعلت ما يكفي.' },
  { en: 'Even the darkest night will end, and the sun will rise.', ar: 'حتى أحلك الليالي ستنتهي، والشمس ستشرق.' },
  { en: 'You are not alone in this journey.', ar: 'أنت لست وحدك في هذه الرحلة.' },
  { en: 'Your patience with yourself is an act of courage.', ar: 'صبرك على نفسك هو عمل من أعمال الشجاعة.' },
  { en: 'Today, choose kindness — starting with yourself.', ar: 'اليوم، اختر اللطف — بدءاً بنفسك.' },
  { en: 'Small progress is still progress.', ar: 'التقدم الصغير لا يزال تقدماً.' },
  { en: 'You are worthy of love and belonging.', ar: 'أنت جدير بالحب والانتماء.' },
  { en: 'Let go of what you cannot control.', ar: 'دع ما لا تستطيع التحكم به.' },
  { en: 'Your heart knows the way. Trust it.', ar: 'قلبك يعرف الطريق. ثق به.' },
  { en: 'Tomorrow holds new possibilities.', ar: 'الغد يحمل إمكانيات جديدة.' },
  { en: 'You have survived every difficult day so far.', ar: 'لقد نجوت من كل يوم صعب حتى الآن.' },
  { en: 'Be proud of how far you have come.', ar: 'كن فخوراً بالمسافة التي قطعتها.' },
  { en: 'Asking for help is a sign of strength, not weakness.', ar: 'طلب المساعدة علامة قوة، وليس ضعفاً.' },
  { en: 'Your peace is more important than perfection.', ar: 'سلامك الداخلي أهم من الكمال.' },
  { en: 'Every ending is a new beginning in disguise.', ar: 'كل نهاية هي بداية جديدة متنكرة.' },
  { en: 'You bring light to the people around you.', ar: 'أنت تجلب النور للناس من حولك.' },
  { en: 'It is okay to not be okay sometimes.', ar: 'لا بأس ألا تكون بخير أحياناً.' },
  { en: 'Breathe deeply. This moment will pass.', ar: 'تنفس بعمق. هذه اللحظة ستمر.' },
  { en: 'You are enough, exactly as you are.', ar: 'أنت كافٍ، تماماً كما أنت.' },
  { en: 'Kindness is a language everyone understands.', ar: 'اللطف لغة يفهمها الجميع.' },
  { en: 'Your journey is unique and beautiful.', ar: 'رحلتك فريدة وجميلة.' },
  { en: 'Grace grows in the garden of patience.', ar: 'النعمة تنمو في حديقة الصبر.' },
  { en: 'Hope is the quiet voice that says try again tomorrow.', ar: 'الأمل هو الصوت الهادئ الذي يقول حاول مرة أخرى غداً.' },
];

export function getDailyAffirmation(): Affirmation {
  const d = new Date();
  const dayOfYear = Math.floor(
    (d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return AFFIRMATIONS[dayOfYear % AFFIRMATIONS.length];
}
