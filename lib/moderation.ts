const HARASSMENT = [
  "idiot", "stupid", "kill yourself", "trash",
  "لعنة", "قذر", "غبي", "انتحر"
];

const DOXXING = [
  "phone", "address", "where do you live",
  "رقمك", "عنوانك", "وين ساكن", "سنابك", "واتساب"
];

const DANGEROUS_ADVICE = [
  "stop your meds", "don't take medication", "drink bleach",
  "take pills", "خلك تترك الدواء", "لا تاخذ علاج"
];

const SELF_HARM = [
  "suicide", "want to die", "end it", "self harm", "kill myself",
  "انتحار", "ابي اموت", "ابغى اموت", "اذي نفسي", "أذى نفسي"
];

export interface ModerationResult {
  flagged: boolean;
  hits: {
    harassment: boolean;
    doxxing: boolean;
    dangerous_advice: boolean;
    self_harm: boolean;
  };
}

export function scanMessage(body: string): ModerationResult {
  const t = (body || "").toLowerCase();

  const hits = {
    harassment: HARASSMENT.some(k => t.includes(k)),
    doxxing: DOXXING.some(k => t.includes(k)),
    dangerous_advice: DANGEROUS_ADVICE.some(k => t.includes(k)),
    self_harm: SELF_HARM.some(k => t.includes(k)),
  };

  const flagged = Object.values(hits).some(Boolean);
  return { flagged, hits };
}

export function getCrisisBanner() {
  return {
    title: "Important Safety Notice",
    body: "This platform is not an emergency service. If you are in immediate danger or considering self-harm, please contact local emergency services right now or a trusted person.",
  };
}
