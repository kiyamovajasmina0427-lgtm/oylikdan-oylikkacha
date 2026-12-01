// Immutable content for this version. Publish a new version for any change.
export const PREVIEW_POLICY_VERSION='preview-2026-12-v1';
export const PREVIEW_DOCUMENTS=Object.freeze([
  {
    "kind": "terms",
    "title": "Sinovdan foydalanish shartlari",
    "intro": "Vaqtinchalik demo shartlari. Yakuniy ommaviy oferta emas.",
    "sections": [
      [
        "Sinov chegaralari",
        "Ilova moliyaviy rejalashtirish va simulyatsiya imkoniyatlarini ko‘rsatadi. Haqiqiy pul o‘tkazmasi, kredit, bank xizmati yoki investitsiya tavsiyasi taqdim etilmaydi."
      ],
      [
        "Foydalanish",
        "Faqat sun’iy ma’lumotlardan foydalaning. Boshqa foydalanuvchi akkauntiga ruxsatsiz kirishga urinmang. Sinov natijalari real moliyaviy qaror uchun kafolat emas."
      ],
      [
        "Production",
        "Yakuniy shartnoma va maxfiylik hujjati tasdiqlanmaguncha haqiqiy foydalanuvchilar ro‘yxatdan o‘tkazilmaydi."
      ]
    ]
  },
  {
    "kind": "privacy",
    "title": "Sinov maxfiyligi",
    "intro": "Bu hakaton sinov mahsuloti uchun vaqtinchalik ma’lumot. Yakuniy maxfiylik siyosati yoki huquqiy muvofiqlik tasdig‘i emas.",
    "sections": [
      [
        "Ommaviy demo",
        "Demo sun’iy qiymatlardan foydalanadi. Moliyaviy holatni yangilashda demo tiklanadi. Oflayn kesh faqat umumiy xabar sahifasiga mo‘ljallangan."
      ],
      [
        "Sinov akkaunti",
        "Ruxsat etilgan sinov muhitida sun’iy email, ism, parol asosidagi akkaunt, sinov moliyaviy yozuvlari va shartlarni tasdiqlash qaydi saqlanishi mumkin. Haqiqiy shaxsiy ma’lumot, karta raqami yoki moliyaviy ma’lumot kiritmang."
      ],
      [
        "Keyingi reliz",
        "Haqiqiy foydalanuvchilar uchun ma’lumotlarni saqlash muddati, o‘chirish, murojaat kanali va huquqiy talablar tasdiqlanmaguncha production ro‘yxatdan o‘tishi ochilmaydi."
      ]
    ]
  }
].map(d=>Object.freeze({...d,sections:Object.freeze(d.sections.map(s=>Object.freeze(s)))})));
