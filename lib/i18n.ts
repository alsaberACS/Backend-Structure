import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import React from 'react';
import { I18nManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Language = 'en' | 'ar';

const LANGUAGE_KEY = '@nestled_language';

const translations = {
  onboarding: {
    appName: { en: 'Nestled', ar: 'Nestled' },
    tagline: { en: 'A safe place to feel held and understood', ar: 'مكان آمن لتشعر بالدعم والفهم' },
    getStarted: { en: 'Get Started', ar: 'ابدأ الآن' },
    disclaimer: { en: 'Anonymous by default. No personal info required.', ar: 'مجهول الهوية افتراضيًا. لا حاجة لمعلومات شخصية.' },
    chooseUsername: { en: 'Choose a username', ar: 'اختر اسم مستخدم' },
    usernameHint: { en: 'This is how others will see you in support rooms. Keep it anonymous.', ar: 'هكذا سيراك الآخرون في غرف الدعم. حافظ على خصوصيتك.' },
    usernamePlaceholder: { en: 'e.g. peaceful_soul', ar: 'مثال: روح_هادئة' },
    privacyPledgeTitle: { en: 'Your privacy is sacred here', ar: 'خصوصيتك مقدّسة هنا' },
    privacyPledgeBody: { en: 'No name. No email. No personal details — ever. Just a nickname that only you choose. Nestled was built so you can speak freely, without fear.', ar: 'لا اسم. لا بريد إلكتروني. لا أي معلومات شخصية — أبداً. فقط اسم مستعار تختاره أنت. بُنيت Nestled لتتحدث بحرية، بلا خوف.' },
    usernameMinChars: { en: 'Username must be at least 3 characters', ar: 'يجب أن يكون اسم المستخدم 3 أحرف على الأقل' },
    creating: { en: 'Creating...', ar: 'جاري الإنشاء...' },
    continue: { en: 'Continue', ar: 'متابعة' },
    somethingWrong: { en: 'Something went wrong. Try again.', ar: 'حدث خطأ. حاول مرة أخرى.' },
    featureDailyCheckins: { en: 'Daily Check-ins', ar: 'تسجيل يومي' },
    featureDailyCheckinsDesc: { en: 'Track your emotional well-being', ar: 'تتبع صحتك النفسية' },
    featureSupportRooms: { en: 'Support Rooms', ar: 'غرف الدعم' },
    featureSupportRoomsDesc: { en: 'Connect with others who understand', ar: 'تواصل مع من يفهمك' },
    featureSafeAnonymous: { en: 'Safe & Anonymous', ar: 'آمن ومجهول' },
    featureSafeAnonymousDesc: { en: 'Moderated spaces with full privacy', ar: 'مساحات مُراقبة بخصوصية تامة' },
    chooseLanguage: { en: 'Choose Language', ar: 'اختر اللغة' },
    english: { en: 'English', ar: 'English' },
    arabic: { en: 'العربية', ar: 'العربية' },
  },
  home: {
    goodMorning: { en: 'Good morning', ar: 'صباح الخير' },
    goodAfternoon: { en: 'Good afternoon', ar: 'مساء الخير' },
    goodEvening: { en: 'Good evening', ar: 'مساء الخير' },
    howAreYouFeeling: { en: 'How are you feeling?', ar: 'كيف تشعر؟' },
    takeAMoment: { en: 'Take a moment to check in with yourself', ar: 'خذ لحظة لتتفقد نفسك' },
    todayCheckinComplete: { en: "Today's check-in complete", ar: 'تم تسجيل اليوم' },
    quickActions: { en: 'Quick Actions', ar: 'إجراءات سريعة' },
    joinRoom: { en: 'Join a Room', ar: 'انضم لغرفة' },
    categories: { en: 'categories', ar: 'فئات' },
    messageTherapist: { en: 'Message Therapist', ar: 'مراسلة معالج' },
    upgradeRequired: { en: 'Upgrade required', ar: 'ترقية مطلوبة' },
    messagesLeft: { en: 'messages left', ar: 'رسائل متبقية' },
    unlimited: { en: 'Unlimited', ar: 'غير محدود' },
    therapistConversations: { en: 'Therapist Conversations', ar: 'محادثات المعالج' },
    asyncConversation: { en: 'Async conversation', ar: 'محادثة غير متزامنة' },
    activeSupportThreads: { en: 'Active Support Threads', ar: 'سلاسل الدعم النشطة' },
    expiresIn: { en: 'Expires in', ar: 'ينتهي خلال' },
    expired: { en: 'Expired', ar: 'منتهي' },
    recentCheckins: { en: 'Recent Check-ins', ar: 'آخر التسجيلات' },
    plan: { en: 'Plan', ar: 'الخطة' },
    upgradeForTherapist: { en: 'Upgrade for therapist access', ar: 'قم بالترقية للوصول للمعالج' },
    managePlan: { en: 'Manage plan', ar: 'إدارة الخطة' },
    writeToTherapist: { en: 'Write to a Therapist', ar: 'اكتب للمعالج' },
    writeToTherapistDesc: { en: 'Describe what you are going through. The therapist will respond at their earliest convenience.', ar: 'صف ما تمر به. سيرد المعالج في أقرب وقت ممكن.' },
    shareWhatsOnMind: { en: "Share what's on your mind...", ar: 'شاركنا ما يدور في ذهنك...' },
    sending: { en: 'Sending...', ar: 'جاري الإرسال...' },
    sendMessage: { en: 'Send Message', ar: 'إرسال الرسالة' },
    cancel: { en: 'Cancel', ar: 'إلغاء' },
    upgradeRequiredTitle: { en: 'Upgrade Required', ar: 'ترقية مطلوبة' },
    upgradeRequiredMsg: { en: 'Therapist messaging is available on Basic ($9/mo) and Premium ($20/mo) plans. Would you like to view the plans?', ar: 'مراسلة المعالج متاحة في الخطة الأساسية (٩ دولار/شهر) والمتميزة (٢٠ دولار/شهر). هل تريد عرض الخطط؟' },
    viewPlans: { en: 'View Plans', ar: 'عرض الخطط' },
    messageLimitReached: { en: 'Message Limit Reached', ar: 'تم الوصول لحد الرسائل' },
    messageLimitMsg: { en: 'Upgrade to Premium for unlimited messages.', ar: 'قم بالترقية للخطة المتميزة لرسائل غير محدودة.' },
    upgrade: { en: 'Upgrade', ar: 'ترقية' },
    ok: { en: 'OK', ar: 'حسنًا' },
    dayStreak: { en: 'day streak', ar: 'يوم متتالي' },
    dailyAffirmation: { en: 'Daily Affirmation', ar: 'تأكيد يومي' },
    streakMilestone: { en: 'day streak!', ar: 'يوم متتالي!' },
    streakMilestoneBody: { en: "You've checked in", ar: 'لقد سجلت' },
    streakDaysInRow: { en: 'days in a row. Keep going!', ar: 'أيام متتالية. استمر!' },
    peopleSharing: { en: 'people sharing right now', ar: 'شخص يشاركون الآن' },
    weeklyMood: { en: 'Weekly Mood', ar: 'المزاج الأسبوعي' },
    monthlyMood: { en: 'Monthly Mood', ar: 'المزاج الشهري' },
    noMoodData: { en: 'Check in daily to see your mood journey', ar: 'سجّل يوميًا لرؤية رحلة مزاجك' },
  },
  rooms: {
    title: { en: 'Support Rooms', ar: 'غرف الدعم' },
    subtitle: { en: 'Safe spaces to share and connect', ar: 'مساحات آمنة للمشاركة والتواصل' },
    moderatedInfo: { en: 'All rooms are moderated for safety. Please follow community guidelines.', ar: 'جميع الغرف مُراقبة للسلامة. يرجى اتباع إرشادات المجتمع.' },
    active: { en: 'active', ar: 'نشط' },
  },
  checkin: {
    title: { en: 'Daily Check-in', ar: 'التسجيل اليومي' },
    subtitle: { en: 'How are you feeling right now?', ar: 'كيف تشعر الآن؟' },
    mood: { en: 'Mood', ar: 'المزاج' },
    whatsOnMind: { en: "What's on your mind? (optional)", ar: 'ما الذي يشغل بالك؟ (اختياري)' },
    intensity: { en: 'Intensity', ar: 'الشدة' },
    low: { en: 'Low', ar: 'منخفض' },
    medium: { en: 'Medium', ar: 'متوسط' },
    high: { en: 'High', ar: 'مرتفع' },
    reflection: { en: 'Reflection (optional)', ar: 'تأمل (اختياري)' },
    reflectionPlaceholder: { en: 'Write a few words about how you feel...', ar: 'اكتب بضع كلمات عن شعورك...' },
    saving: { en: 'Saving...', ar: 'جاري الحفظ...' },
    completeCheckin: { en: 'Complete Check-in', ar: 'إكمال التسجيل' },
    supportNote: { en: "We'll create a support circle and match you with peers who can relate. You're not alone.", ar: 'سننشئ حلقة دعم ونوصلك بأقران يمكنهم التعاطف معك. لست وحدك.' },
  },
  profile: {
    memberSince: { en: 'Member since', ar: 'عضو منذ' },
    checkins: { en: 'Check-ins', ar: 'التسجيلات' },
    daysActive: { en: 'Days Active', ar: 'أيام النشاط' },
    reputation: { en: 'Reputation', ar: 'السمعة' },
    helpfulTagsReceived: { en: 'helpful tags received', ar: 'علامات مساعدة مُستلمة' },
    subscription: { en: 'Subscription', ar: 'الاشتراك' },
    upgradeBtn: { en: 'Upgrade', ar: 'ترقية' },
    manageBtn: { en: 'Manage', ar: 'إدارة' },
    notifications: { en: 'Notifications', ar: 'الإشعارات' },
    supportNotifications: { en: 'Support Notifications', ar: 'إشعارات الدعم' },
    supportNotificationsHint: { en: 'Get notified when someone needs support', ar: 'تلقَّ إشعارات عندما يحتاج شخص ما للدعم' },
    quietHours: { en: 'Quiet Hours', ar: 'ساعات الهدوء' },
    quietHoursHint: { en: 'Pause notifications during set hours', ar: 'إيقاف الإشعارات خلال ساعات محددة' },
    from: { en: 'From', ar: 'من' },
    until: { en: 'Until', ar: 'حتى' },
    account: { en: 'Account', ar: 'الحساب' },
    signOut: { en: 'Sign Out', ar: 'تسجيل الخروج' },
    deleteAccount: { en: 'Delete Account', ar: 'حذف الحساب' },
    deleteConfirmTitle: { en: 'Delete Account', ar: 'حذف الحساب' },
    deleteConfirmMsg: { en: 'This will permanently delete all your data. This cannot be undone.', ar: 'سيتم حذف جميع بياناتك نهائيًا. لا يمكن التراجع عن هذا.' },
    signOutConfirmTitle: { en: 'Sign Out', ar: 'تسجيل الخروج' },
    signOutConfirmMsg: { en: 'Are you sure you want to sign out?', ar: 'هل أنت متأكد أنك تريد تسجيل الخروج؟' },
    deleteBtn: { en: 'Delete', ar: 'حذف' },
    language: { en: 'Language', ar: 'اللغة' },
  },
  plans: {
    title: { en: 'Subscription Plans', ar: 'خطط الاشتراك' },
    intro: { en: 'Choose the plan that fits your needs. All plans include community support and safety features.', ar: 'اختر الخطة التي تناسب احتياجاتك. جميع الخطط تشمل دعم المجتمع وميزات الأمان.' },
    currentPlan: { en: 'Current Plan', ar: 'الخطة الحالية' },
    switchToFree: { en: 'Switch to Free', ar: 'التبديل للمجاني' },
    subscribeTo: { en: 'Subscribe to', ar: 'الاشتراك في' },
    changePlan: { en: 'Change Plan', ar: 'تغيير الخطة' },
    switchToFreeConfirm: { en: 'Switch to the Free plan? Some features will be limited.', ar: 'التبديل للخطة المجانية؟ بعض الميزات ستكون محدودة.' },
    subscribeConfirm: { en: 'Subscribe to the', ar: 'الاشتراك في خطة' },
    planSuffix: { en: 'plan?', ar: '؟' },
    confirm: { en: 'Confirm', ar: 'تأكيد' },
    note: { en: 'All subscriptions can be cancelled anytime. Payment is processed securely. Free plan users can still access group rooms and daily check-ins.', ar: 'يمكن إلغاء جميع الاشتراكات في أي وقت. يتم معالجة الدفع بأمان. يمكن لمستخدمي الخطة المجانية الوصول لغرف المجموعات والتسجيل اليومي.' },
  },
  notifications: {
    title: { en: 'Notifications', ar: 'الإشعارات' },
    markAllRead: { en: 'Mark all read', ar: 'تعيين الكل كمقروء' },
    noNotifications: { en: 'No notifications yet', ar: 'لا إشعارات بعد' },
    noNotificationsDesc: { en: "You'll see alerts and updates here", ar: 'ستظهر التنبيهات والتحديثات هنا' },
    justNow: { en: 'Just now', ar: 'الآن' },
    mAgo: { en: 'm ago', ar: 'د مضت' },
    hAgo: { en: 'h ago', ar: 'س مضت' },
    dAgo: { en: 'd ago', ar: 'ي مضت' },
  },
  room: {
    supportThread: { en: 'Support Thread', ar: 'سلسلة الدعم' },
    privateSession: { en: 'Private Session', ar: 'جلسة خاصة' },
    remaining: { en: 'remaining', ar: 'متبقي' },
    therapistSession: { en: 'Therapist session', ar: 'جلسة المعالج' },
    activeNow: { en: 'active now', ar: 'نشط الآن' },
    startConversation: { en: 'Start the conversation', ar: 'ابدأ المحادثة' },
    beTheFirst: { en: 'Be the first to share in this safe space', ar: 'كن أول من يشارك في هذه المساحة الآمنة' },
    shareThoughts: { en: 'Share your thoughts...', ar: 'شارك أفكارك...' },
    blockUser: { en: 'Block user', ar: 'حظر المستخدم' },
    report: { en: 'Report', ar: 'إبلاغ' },
    reportMessage: { en: 'Report this message', ar: 'الإبلاغ عن هذه الرسالة' },
    selectReason: { en: 'Select a reason:', ar: 'اختر سببًا:' },
    userBlocked: { en: 'User Blocked', ar: 'تم حظر المستخدم' },
    userBlockedMsg: { en: 'has been blocked. Their messages will no longer be visible.', ar: 'تم حظره. لن تظهر رسائله بعد الآن.' },
    reportSubmitted: { en: 'Report Submitted', ar: 'تم تقديم البلاغ' },
    reportSubmittedMsg: { en: 'Thank you for helping keep our community safe.', ar: 'شكرًا لمساعدتك في الحفاظ على أمان مجتمعنا.' },
    messageBlocked: { en: 'Message blocked', ar: 'تم حظر الرسالة' },
    messageBlockedMsg: { en: 'This message was blocked for safety. Please avoid sharing personal information or dangerous advice.', ar: 'تم حظر هذه الرسالة للسلامة. يرجى تجنب مشاركة المعلومات الشخصية أو النصائح الخطيرة.' },
  },
  reportReasons: {
    spam: { en: 'Spam', ar: 'رسائل مزعجة' },
    inappropriateContent: { en: 'Inappropriate Content', ar: 'محتوى غير لائق' },
    fraudScam: { en: 'Fraud / Scam', ar: 'احتيال / نصب' },
    harassment: { en: 'Harassment', ar: 'مضايقة أو تنمر' },
    prohibitedItem: { en: 'Prohibited Item', ar: 'عنصر محظور' },
    other: { en: 'Other', ar: 'أخرى' },
    additionalNotes: { en: 'Additional notes (optional)', ar: 'ملاحظات إضافية (اختياري)' },
    additionalNotesPlaceholder: { en: 'Add any details that may help our team...', ar: 'أضف أي تفاصيل قد تساعد فريقنا...' },
    submitReport: { en: 'Submit Report', ar: 'إرسال البلاغ' },
    reportFlag: { en: 'Report', ar: 'إبلاغ' },
  },
  consent: {
    termsTitle: { en: 'Terms & Conditions', ar: 'الشروط والأحكام' },
    therapistTitle: { en: 'Therapist Session Agreement', ar: 'اتفاقية جلسة المعالج' },
    beforeJoining: { en: 'Before joining', ar: 'قبل الانضمام إلى' },
    beforeMessaging: { en: 'Before messaging a therapist', ar: 'قبل مراسلة المعالج' },
    acceptTerms: { en: 'I Accept These Terms', ar: 'أوافق على هذه الشروط' },
    goBack: { en: 'Go back', ar: 'رجوع' },
    legalNote: { en: 'By tapping "I Accept", you agree to these terms and acknowledge that violation may result in account suspension or permanent ban.', ar: 'بالنقر على "أوافق"، توافق على هذه الشروط وتقر بأن أي مخالفة قد تؤدي لتعليق الحساب أو الحظر الدائم.' },
    roomTerm1: { en: 'I agree to maintain the confidentiality of all participants. I will not share, record, screenshot, or distribute any content shared within this room.', ar: 'أوافق على الحفاظ على سرية جميع المشاركين. لن أشارك أو أسجل أو ألتقط صورًا أو أوزع أي محتوى تمت مشاركته في هذه الغرفة.' },
    roomTerm2: { en: 'I will not share any personally identifiable information (name, phone number, address, workplace, social media) about myself or others.', ar: 'لن أشارك أي معلومات شخصية (الاسم، رقم الهاتف، العنوان، مكان العمل، وسائل التواصل الاجتماعي) عن نفسي أو عن الآخرين.' },
    roomTerm3: { en: 'I will treat all participants with respect and empathy. I will not engage in harassment, bullying, discrimination, or any form of harmful behavior.', ar: 'سأعامل جميع المشاركين باحترام وتعاطف. لن أمارس المضايقة أو التنمر أو التمييز أو أي شكل من أشكال السلوك الضار.' },
    roomTerm4: { en: 'I understand that content in this room is peer support and does not constitute professional medical advice, diagnosis, or treatment.', ar: 'أفهم أن المحتوى في هذه الغرفة هو دعم أقران ولا يشكل نصيحة طبية مهنية أو تشخيصًا أو علاجًا.' },
    roomTerm5: { en: 'I will not provide dangerous advice, encourage self-harm, or share content that could cause physical or psychological harm to myself or others.', ar: 'لن أقدم نصائح خطيرة أو أشجع على إيذاء النفس أو أشارك محتوى قد يسبب ضررًا جسديًا أو نفسيًا لي أو للآخرين.' },
    roomTerm6: { en: 'I am solely responsible for the content I share. The platform and its operators are not liable for any consequences resulting from interactions in this space.', ar: 'أنا المسؤول الوحيد عن المحتوى الذي أشاركه. المنصة ومشغلوها غير مسؤولين عن أي عواقب ناتجة عن التفاعلات في هذه المساحة.' },
    therapistTerm1: { en: 'All messages exchanged with the therapist are confidential. Neither party will share, record, or distribute the content of this conversation.', ar: 'جميع الرسائل المتبادلة مع المعالج سرية. لن يشارك أي طرف أو يسجل أو يوزع محتوى هذه المحادثة.' },
    therapistTerm2: { en: 'I will not share personally identifiable information (name, phone number, address, social media) within this conversation.', ar: 'لن أشارك معلومات شخصية (الاسم، رقم الهاتف، العنوان، وسائل التواصل الاجتماعي) في هذه المحادثة.' },
    therapistTerm3: { en: 'I understand this is a supportive guidance session, not a substitute for emergency services, clinical treatment, or licensed therapy. If I am in immediate danger, I will contact local emergency services.', ar: 'أفهم أن هذه جلسة إرشادية داعمة وليست بديلاً عن خدمات الطوارئ أو العلاج السريري أو المعالجة المرخصة. إذا كنت في خطر فوري، سأتصل بخدمات الطوارئ المحلية.' },
    therapistTerm4: { en: 'I agree to engage in this conversation with honesty, respect, and ethical conduct. I will not use this service to cause harm to myself or others.', ar: 'أوافق على المشاركة في هذه المحادثة بصدق واحترام وسلوك أخلاقي. لن أستخدم هذه الخدمة لإلحاق الضرر بنفسي أو بالآخرين.' },
    therapistTerm5: { en: 'I acknowledge that the therapist may be required to break confidentiality if there is an imminent risk of harm to myself or others, as required by ethical and legal obligations.', ar: 'أقر بأن المعالج قد يكون مطالبًا بخرق السرية إذا كان هناك خطر وشيك بإيذاء نفسي أو الآخرين، وفقًا للالتزامات الأخلاقية والقانونية.' },
    therapistTerm6: { en: 'I am solely accountable for the information I share. By proceeding, I release the platform and its operators from liability for any outcomes of this interaction.', ar: 'أنا المسؤول الوحيد عن المعلومات التي أشاركها. بالمتابعة، أعفي المنصة ومشغليها من المسؤولية عن أي نتائج لهذا التفاعل.' },
  },
  crisis: {
    title: { en: 'Important Safety Notice', ar: 'إشعار سلامة مهم' },
    body: { en: 'This platform is not an emergency service. If you are in immediate danger or considering self-harm, please contact local emergency services or a trusted person.', ar: 'هذه المنصة ليست خدمة طوارئ. إذا كنت في خطر فوري أو تفكر في إيذاء نفسك، يرجى الاتصال بخدمات الطوارئ المحلية أو شخص موثوق.' },
    helpline: { en: 'Crisis Helpline', ar: 'خط مساعدة الأزمات' },
  },
  message: {
    helpful: { en: 'Helpful', ar: 'مفيد' },
    underReview: { en: 'Under review', ar: 'قيد المراجعة' },
  },
  badges: {
    listener: { en: 'Listener', ar: 'مستمع' },
    listenerDesc: { en: 'Received 3 helpful tags', ar: 'حصل على ٣ علامات مساعدة' },
    supporter: { en: 'Supporter', ar: 'داعم' },
    supporterDesc: { en: 'Received 10 helpful tags', ar: 'حصل على ١٠ علامات مساعدة' },
    guardian: { en: 'Guardian', ar: 'حارس' },
    guardianDesc: { en: 'Received 25 helpful tags', ar: 'حصل على ٢٥ علامة مساعدة' },
    healer: { en: 'Healer', ar: 'مُعافٍ' },
    healerDesc: { en: 'Received 50 helpful tags', ar: 'حصل على ٥٠ علامة مساعدة' },
    badgeEarnedTitle: { en: 'Badge Unlocked!', ar: 'تم فتح وسام!' },
    badgeEarnedSub: { en: 'Your kindness made a difference. Keep supporting others.', ar: 'لطفك أحدث فرقاً. استمر في دعم الآخرين.' },
    badgeEarnedCta: { en: 'Thank you', ar: 'شكراً' },
    helpfulTagsReceived: { en: 'Helpful tags received', ar: 'علامات المساعدة المستلمة' },
  },
  moods: {
    calm: { en: 'Calm', ar: 'هادئ' },
    hopeful: { en: 'Hopeful', ar: 'متفائل' },
    anxious: { en: 'Anxious', ar: 'قلق' },
    overwhelmed: { en: 'Overwhelmed', ar: 'مرهق' },
    lonely: { en: 'Lonely', ar: 'وحيد' },
    sad: { en: 'Sad', ar: 'حزين' },
    angry: { en: 'Angry', ar: 'غاضب' },
  },
  topics: {
    work_stress: { en: 'Work Stress', ar: 'ضغط العمل' },
    marriage: { en: 'Marriage & Relationships', ar: 'الزواج والعلاقات' },
    family: { en: 'Family Issues', ar: 'قضايا عائلية' },
    university: { en: 'University Stress', ar: 'ضغط الجامعة' },
    bullying: { en: 'Bullying', ar: 'التنمر' },
    grief: { en: 'Grief', ar: 'الحزن' },
    loneliness: { en: 'Loneliness', ar: 'الوحدة' },
    anxiety: { en: 'Anxiety', ar: 'القلق' },
    sleep: { en: 'Sleep', ar: 'النوم' },
  },
  categories: {
    anxiety: { en: 'Anxiety', ar: 'القلق' },
    work_stress: { en: 'Work Stress', ar: 'ضغط العمل' },
    marriage: { en: 'Marriage & Relationships', ar: 'الزواج والعلاقات' },
    loneliness: { en: 'Loneliness', ar: 'الوحدة' },
    family: { en: 'Family Issues', ar: 'قضايا عائلية' },
    university: { en: 'University Stress', ar: 'ضغط الجامعة' },
    bullying: { en: 'Bullying', ar: 'التنمر' },
    grief: { en: 'Grief', ar: 'الحزن' },
  },
  support: {
    title: { en: 'Help & Support', ar: 'المساعدة والدعم' },
    contactUs: { en: 'Contact Support', ar: 'تواصل مع الدعم' },
    contactUsDesc: { en: 'Report a bug, billing issue, or anything else', ar: 'أبلغ عن خطأ، مشكلة في الدفع، أو أي شيء آخر' },
    faq: { en: 'Frequently Asked Questions', ar: 'الأسئلة الشائعة' },
    faqDesc: { en: 'Quick answers to common questions', ar: 'إجابات سريعة على الأسئلة الشائعة' },
    formTitle: { en: 'Contact Support', ar: 'تواصل مع الدعم' },
    formSubtitle: { en: 'We usually respond within 24 hours.', ar: 'نرد عادةً في غضون ٢٤ ساعة.' },
    categoryLabel: { en: 'What can we help you with?', ar: 'كيف يمكننا مساعدتك؟' },
    catTechnical: { en: 'Technical Issue', ar: 'مشكلة تقنية' },
    catPayment: { en: 'Payment & Billing', ar: 'الدفع والفوترة' },
    catAccount: { en: 'Account Issue', ar: 'مشكلة في الحساب' },
    catFeedback: { en: 'Feedback / Suggestion', ar: 'ملاحظة / اقتراح' },
    catOther: { en: 'Other', ar: 'أخرى' },
    messageLabel: { en: 'Describe your issue', ar: 'صف مشكلتك' },
    messagePlaceholder: { en: 'Tell us what happened, what you expected, and any details that may help...', ar: 'أخبرنا بما حدث، وما توقعته، وأي تفاصيل قد تساعد...' },
    emailLabel: { en: 'Your email (optional)', ar: 'بريدك الإلكتروني (اختياري)' },
    emailPlaceholder: { en: 'For follow-up if needed', ar: 'للمتابعة إذا لزم الأمر' },
    emailNote: { en: 'Leave blank to stay fully anonymous.', ar: 'اتركه فارغاً للبقاء مجهول الهوية تماماً.' },
    submit: { en: 'Send to Support', ar: 'أرسل للدعم' },
    submitting: { en: 'Sending...', ar: 'جاري الإرسال...' },
    successTitle: { en: 'Message received', ar: 'تم استلام رسالتك' },
    successBody: { en: "We've got your message and will look into it. Thank you for helping us improve Nestled.", ar: 'استلمنا رسالتك وسنتابعها. شكراً لمساعدتك في تحسين Nestled.' },
    successClose: { en: 'Done', ar: 'تم' },
    ticketRef: { en: 'Reference', ar: 'رقم الطلب' },
    messageRequired: { en: 'Please describe your issue before sending.', ar: 'يرجى وصف مشكلتك قبل الإرسال.' },
    selectCategory: { en: 'Please select a category.', ar: 'يرجى اختيار فئة.' },
  },
  tabs: {
    home: { en: 'Home', ar: 'الرئيسية' },
    rooms: { en: 'Rooms', ar: 'الغرف' },
    notifications: { en: 'Alerts', ar: 'التنبيهات' },
    profile: { en: 'Profile', ar: 'الملف' },
  },
  common: {
    cancel: { en: 'Cancel', ar: 'إلغاء' },
    free: { en: 'Free', ar: 'مجاني' },
    basic: { en: 'Basic', ar: 'أساسي' },
    premium: { en: 'Premium', ar: 'متميز' },
  },
} as const;

export type TranslationKeys = typeof translations;

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationKeys;
  isRTL: boolean;
}

export const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: translations,
  isRTL: false,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY).then((val) => {
      if (val === 'ar' || val === 'en') {
        setLanguageState(val);
      }
    });
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    AsyncStorage.setItem(LANGUAGE_KEY, lang);
  }, []);

  const isRTL = language === 'ar';

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: translations,
    isRTL,
  }), [language, setLanguage, isRTL]);

  return React.createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  return context;
}

export function tr(entry: { en: string; ar: string } | undefined, lang: Language): string {
  if (!entry) return '';
  return entry[lang] ?? entry.en ?? '';
}

export function isRTLLanguage(lang: Language): boolean {
  return lang === 'ar';
}
