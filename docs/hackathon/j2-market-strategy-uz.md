# J2 — Raqobatchilar va biznes strategiyasi
2026-12-02. Mahsulotning vaqtinchalik nomi OYLIK+. Texnik dalil PR #36, 35c7ed13fb442fb7ec71880a2e4b0ff6fa60f301; J1 hujjati 95f7655. Quyidagi strategiya tavsiya va gipoteza, traction yoki tasdiqlangan narx emas. Raqobatchilar tahlili ochiq sahifalar asosida, mustaqil ilova sinovi bajarilmagan.

## Bozor va raqobat
| Raqobatchi | Ochiq manbada tasdiqlangan | Biz uchun xulosa |
|---|---|---|
| Click | To‘lov va kartalar monitoringi, daromad/xarajat filtrlari | Kuchli distribution va real tranzaksiyalar; to‘lov funksiyasi bilan bevosita raqobatlashmaslik |
| Payme | Kirim-chiqim, grafik, kategoriya va real to‘lovlar | Monitoringning o‘zi yetarli farq emas |
| Paynet | To‘lov va karta monitoringi | Real to‘lov ekotizimi; hozir integratsiya yo‘q |
| TBC | Hisob-Kitob Plus, budjet va bank xizmatlari | Bank ichida PFM ham bor |
| Karmon AI | Budjet, AI, Uzcard/Humo monitoringi, ovoz/OCR/QR, maqsadlar, qarzlar | Eng yaqin mahalliy PFM raqobatchilaridan; avtomatik ma’lumot kiritishda kuchli |
| YNAB | Mavjud pulni toifalarga ajratish, maqsadlar, oilaviy foydalanish | Konservativ budjet g‘oyasi yangi emas |
| Wallet by BudgetBakers | Budjet, rejalashtirilgan to‘lovlar va kelgusi balans | Prognoz ham o‘z-o‘zidan noyob emas |
| Excel/daftar | Moslashuvchan qo‘l hisobi | Arzon alternativ; avtomatik kunlik hisob va soddalik bilan farqlanish |

Manbalarda ko‘rsatilmagan funksiya mavjud emas degani emas. Raqobatchilarning maoshgacha aynan bir xil algoritmi yoki xavfsizlik darajasi haqida qat’iy hukm yo‘q. Bizning amaldagi nomzodda bank sinxroni, real to‘lov, real identifikatsiya, ovoz/OCR yo‘q.

## Pozitsiyalash
Bir jumla: Oylik oladigan odamga keyingi maoshgacha zaxirasini buzmasdan bugun qancha sarflashi mumkinligini ko‘rsatadigan moliyaviy rejalashtirish vositasi.
Wedge: to‘lov emas, xariddan oldingi qaror. Uzbek-first, qisqa onboarding, konservativ limit, majburiy to‘lov kalendari va xarid simulyatsiyasi. Misol 2.2 mln balans, 650 ming zaxira, 12 kun = 129166 so‘m/kun. 500 ming xarid simulyatsiyasi = 87500 so‘m/kun. Haqiqiy pul sarflanmaydi.
Beachhead: oylik daromadli Android foydalanuvchilar, xususan 18+ talabalar va ish boshlagan yoshlar; bu bozor segmenti gipotezasi. Keyin oilalar. Student Protect real bank blokirovkasi emas, lokal sintetik konsepsiya; rozilik va maxfiylik shartlari ishlab chiqilmaguncha real ma’lumot ulashilmaydi.
Kuchli jihat: testdan o‘tgan hisob va izolyatsiyalangan server sinovlari. Zaiflik: qo‘l kiritish, real telefon sinovi, production integratsiya, brend va traction yo‘q. Imkoniyat: sodda lokal maosh sikli tajribasi. Xavf: banklar o‘xshash imkoniyatni qo‘shishi, qo‘l kiritishdan charchash, trust va foydalanuvchini jalb qilish xarajatlari.

## Monetizatsiya — tajriba, real tarif emas
Bepul: limit, asosiy budjet, kalendar, xarid simulyatsiyasi va xavfsizlik. Maxfiylik, sessiya va himoya pullik bo‘lmaydi.
Premium gipoteza: chuqur tahlil, eksport, ko‘p sikl taqqoslash, rivojlangan oilaviy reja. Hali ishlab chiqilmagan imkoniyatni pullik mavjud xizmat sifatida reklama qilmaslik. 9900 va 19900 so‘m/oy narx sinovi; real pul undirilmaydi, faqat niyat so‘rovi. Narxlar tasdiqlanmagan. B2B2C: universitet/ish beruvchi uchun ixtiyoriy moliyaviy savodxonlik piloti; shaxsiy tranzaksiyalar ish beruvchi/OTMga berilmaydi. Real bank hamkorligi keyingi alohida kelishuv.
Narx orientiri: Click 2026-09-01 dan monitoring 6490 so‘m/oy deb e’lon qilgan (FAQdagi boshqa narx bilan tafovut bor; ilovada qayta tekshirish kerak). Spot 2026-06-19: Payme Monitoring 9990, TBC Plus 29999, Paynet monitoring 4999 so‘m/oy. Bu tarixiy snapshot, bugungi aniq narx emas. Karmon ochiq tarif sahifasida bepul va 37000 so‘m/oy reja ko‘ringan; checkout tekshirilmagan. Paketlar bir xil emas.
MRR scenario (yalpi, xarajat va soliqdan oldin; prognoz emas): 1000 MAU x 5% x 9900 = 495000 so‘m; 10000 MAU x 5% x 9900 = 4950000; 50000 MAU x 5% x 9900 = 24750000. Konversiya va MAU taxminiy. Net revenue, CAC/LTV, churn, infratuzilma va support xarajatlari kuzatilmaguncha foyda va rentabellik da’vosi yo‘q.

## Pilot va mezonlar (taklif)
0–2 hafta: real telefon va server, huquqiy/security gate; 15–20 nafar 18+ bilan intervyu va synthetic usability. 3–6 hafta: faqat tasdiqlangan maxfiylik va ruxsatdan keyin 50–100 ishtirokchi, bir to‘liq maosh sikli. 7–12 hafta: natija asosida onboarding, qo‘l kiritish yukini kamaytirish va narxga qiziqish testi.
Activation = 24 soatda balans, maosh sanasi, zaxira va bir reja kiritganlar / ro‘yxat. D7 retention = 7-kunda qaytgan activation cohort / cohort. Cycle retention = keyingi maosh siklida qaytgan / cohort. North Star = haftada kamida bir marta limit yoki simulyatsiyadan foydalangan faol rejalovchilar. Taklif etilgan gate: activation >=60%, D7 >=30%, keyingi sikl >=25%, asosiy test vazifasini yordamsiz tugatish >=80%. Bular target, real natija emas. Maxfiy analytics: aggregate counts, minimal event data, opt-in where applicable; hech qanday raw balance/credentials/PII event payload. Real pilot production gatesdan oldin yoqilmaydi.
Bozor hajmi: CB masofaviy bank xizmatlari ishlatilishini tasdiqlaydi, lekin banking account/registration sonini unique shaxs yoki TAM deb ko‘rsatmaslik. TAM/SAM/SOM uchun 18+ maoshli unique population, Android/smartphone reach, muammo chastotasi va reachable cohort kerak. Hozir tekshirilgan TAM yo‘q; bottom-up scenario bilan cheklanish.

## Hakamlar uchun javob
Nega Karmon emas? Karmon keng PFM va avtomatik kiritish bo‘yicha kuchli. Biz tor, oson tushunarli maoshgacha konservativ limit va xariddan oldin qaror tajribasini validatsiya qilamiz. Click/Payme o‘rnini egallashni emas, ularning foydalanuvchilari uchun rejalashtirish qatlamini maqsad qilamiz. Boshqa ilovalarda yo‘q yoki biz birinchi degan isbotsiz da’vo qilmaymiz.

## Manbalar (2026-12-02 ko‘rilgan ochiq sahifalar)
- Click monitoring: https://click.uz/uz/news/180/izmeneniya-tarifa-monitoring-platezhei ; https://click.uz/uz/news/207/uvedomlenie-ob-izmenenii-stoimosti-monitoringa-kart ; https://click.uz/uz/faq
- Payme: https://help.payme.uz/uz/monitoring-platezhey/
- Paynet: https://paynet.uz/uz/questions ; https://t.me/s/Paynetuz_official?before=3125
- TBC: https://tbcbank.uz/service/tbc-plus/
- Karmon: https://karmon.ai/uz ; https://karmon.ai/uz/plans
- YNAB: https://www.ynab.com/features ; https://support.ynab.com/en_us/getting-started-ynab-basics-and-key-terms-BJCaIHaTZe
- Wallet: https://budgetbakers.com/en/products/wallet/features/planned-payments/
- Spot, 2026-06-19: https://www.spot.uz/oz/2026/06/19/financial-app/
- Markaziy bank: https://cbu.uz/uz/payment-systems/remote-banking-services/

Brend, tarif va segment yakuniy tasdiqlanmagan. PR #36, Main, Render, Hetzner o‘zgartirilmaydi.
