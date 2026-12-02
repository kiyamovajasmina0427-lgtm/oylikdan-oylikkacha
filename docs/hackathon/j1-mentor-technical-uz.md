# Hakaton texnik himoyasi — J1
**Dalilga bog‘langan versiya:** 35c7ed13fb442fb7ec71880a2e4b0ff6fa60f301, PR #36. OYLIK+ — vaqtinchalik nom. Sana: 2026-12-02. Mazkur hujjat yangi mahsulot kodi emas; tekshirilgan nomzodni tushuntiradi. Main va live Render eski relizda qolgan. Hetznerga ulanish va haqiqiy telefon sinovi bajarilmagan.

## 1. Mahsulot va strategiya
Muammo: foydalanuvchi joriy balansini bilishi mumkin, ammo keyingi maoshgacha qancha pulni xavfsiz sarflash mumkinligini hisoblash qiyin. Platforma kelajakdagi majburiy xarajatlar va zaxirani hisobga olib limit va prognoz beradi. Xarid oqibatini pulni sarflamasdan ko‘rsatadi.
Maqsadli segment gipotezasi: oylik oluvchilar, talabalar, oilalar. Model: bepul asosiy budjet; kelajakda ixtiyoriy premium tahlil va ruxsat etilgan hamkorlik. Narxlar, bozor hajmi, daromad va foydalanuvchi soni tasdiqlanmagan. Bank xizmati, kredit, real transfer yoki investitsiya mahsuloti emas.

## 2. Arxitektura
Native Android Java, Android SDK 35 (min API 30), Gradle 8.11.1. Mustaqil ekranlar, fixed to‘rt tab: Asosiy, Budjet, To‘lovlar, Profil. Next.js 15 / React 19 / TypeScript, Node 22, Prisma, PostgreSQL 16. Better Auth email/parol, server sessiya va TOTP testlari; native TOTP boshqaruvi to‘liq emas. Android HTTP klienti faqat build vaqtida belgilangan origin, allowlist, redirect yo‘q, cookie RAMda. Local test faqat 127.0.0.1; hosted device-test HTTPS system CA, max 48 soat, alohida oylik_device_test DB va synthetic akkaunt. Hosted preview alohida read-only rejim.
Brauzer: /website — axborot sayti; / — mavjud PWA demo; /auth, /login, /register — autentifikatsiya; /account — hosted read-only kabinet. Hosted device-test API esa ruxsatli akkauntlarga UUID bilan yozishga imkon beradi; browserning o‘zi mustaqil write scope bilan kriptografik bloklanmagan. Public demo va akkaunt bazasi o‘zaro avtomatik sinxronlanmaydi.
Rejalashtirilgan server: Nginx HTTPS -> Next.js -> PostgreSQL TLS, alohida Docker tarmoq, faqat Nginx portlari tashqariga. Proxy server-only token bilan tasdiqlanadi, headerlar almashtiriladi, exact origin saqlanadi. CI’da haqiqiy konteyner va vaqtinchalik CA ishlatilgan; public sertifikat va Hetzner hali sinovdan o‘tmagan.

## 3. Hisoblash yadro
Balans = boshlang‘ich balans + qayd etilgan daromad - qayd etilgan xarajat. Limit har bir kunga to‘plangan majburiy xarajatlarni olib tashlab, (qolgan konservativ balans - zaxira) / o‘tgan kunlar sonining minimumini butun so‘mga pastga yaxlitlaydi; salbiy bo‘lsa 0. Maosh kuni hisoblanmaydi, 1–366 kun. Hali olinmagan daromad konservativ limitga kirmaydi; expected prognozga kiradi. O‘tgan majburiy xarajat bugun hisobga olinadi. Prognoz kundalik sarf va rejalarga bog‘liq, kafolat emas. Risk: NO_CYCLE, SHORTFALL, RESERVE, UNFUNDED, OK.
Misol: balans 2 200 000, zaxira 650 000, 12 kun, majburiy reja yo‘q -> limit 129 166 so‘m. 500 000 so‘mlik simulyatsiya -> 87 500 so‘m, amaldagi balans o‘zgarmaydi. 1 000 000 so‘mlik oilaviy hissa 3:2 daromad nisbatida 600 000/400 000. Teng taqsimlash ham mavjud; minor-unit qoldiq aniq taqsimlanadi.
Legacy registr butun so‘m; V2 ikki tomonlama registr tiyin (BigInt, debit/kredit, zero-sum). V2 va legacy balanslarni qo‘shib bo‘lmaydi. Avtomatik migratsiya yo‘q; native qarz yozish bloklangan. Jamg‘arma maqsadi qaydi pulni avtomatik ajratmaydi.

## 4. Ekranlar va tugmalar
Belgilar: H — hosted device-test rejimida server integratsiyasi; L — local test rejimida; D — demo yoki placeholder; UI — native lokal holat. Hech biri real telefon runtime sinovidan o‘tgan deb e’lon qilinmaydi.

| Ekran | Tugma / vazifa | Holat |
|---|---|---|
| Welcome | Kirish, Ro‘yxatdan o‘tish | H/L autentifikatsiya oqimi |
| Identity | OneID, MyID | D, provayder ulanmagan |
| Passport | Demo ma’lumotlar bilan davom etish | D, faqat belgilangan fixture; haqiqiy PII yuborilmaydi |
| Phone | SMS yuborish, demo kodni tasdiqlash | D, SMS yuborilmaydi |
| Registration | Email/parol, hosted taklif kodi | H/L; faqat example.test |
| Recovery | Tiklash kodi, tasdiqlash | D; haqiqiy reset yo‘q |
| Legal | Ikki hujjat, ikki tasdiq, davom etish | H; versiya/hash/server qaydi |
| Lock | PIN saqlash, qulfni ochish, biometrik kirish, chiqish | UI+server refresh; biometrika real telefon talab qiladi |
| Asosiy | Serverdan yangilash, budjet, tranzaksiyalar, daromad, vositalar | H/L |
| Budjet | Rejani saqlash: boshlang‘ich balans, zaxira, kunlik sarf, maosh sanasi | H/L |
| Tranzaksiyalar | Xarajatni saqlash; qaydlar | H/L; UUID replay himoyasi |
| Daromad | Daromadni saqlash | H/L |
| Kalendar | Rejani qo‘shish/bekor qilish | H/L |
| Maqsadlar | Yaratish, qaydni yangilash, o‘chirish | H/L; real pul ajratilmaydi |
| Prognoz / statistika | Kunlik balans, risk, tahlil | H/L; reja asosida |
| Simulyator | Xaridni tekshirish | H/L; read-only hisob |
| Yordamchi | Mavzu asosidagi moliyaviy tavsiya | H/L; qoidalar, tashqi Gemini o‘chirilgan |
| Oila | Shaxsiy/oilaviy muhit yaratish yoki ochish | H/L; faqat o‘ziga tegishli workspace |
| Hissa | Teng/mutanosib hisoblash | H/L; real pul o‘tkazilmaydi |
| Qarz | V2 holatini olish; qarz olish/qaytarish tugmalari | L read-only; H cheklangan; yozuv bloklangan |
| Student Protect | Holat, risk bloki, 15 daqiqa pauza | L test; H cheklangan; real talabalik yo‘q |
| Yordam / ta’lim | Demo yordam so‘rovi, holat, dars savollari | L; H cheklangan, pul yuborilmaydi |
| Kartalar | Demo kartani qo‘shish/o‘chirish | D; PAN/CVV olinmaydi |
| Smart Transfer / Smart Pay | Demo operatsiyani ko‘rish va tasdiqlash | D; faqat RAMdagi tarix, bank API yo‘q |
| To‘lov tarixi | Demo cheklarni ko‘rish | D; logoutda tozalanadi |
| Profil / identity | Akkaunt nomi/email, OneID/MyID | H/L akkaunt, D identifikatsiya |
| Xavfsizlik | PIN o‘zgartirish, biometrika yoqish/o‘chirish, ilovani qulflash | UI; real qurilma tekshiruvi ochiq |
| Sozlamalar | Tungi rejim; til, push, tarif, akkaunt o‘chirish | UI tema ishlaydi; qolganlari D |
| Texnik yordam | Murojaat | D, xabar yuborilmaydi |
| Maxfiylik/shartlar | Sinov eslatmalari | D summary; haqiqiy hosted acceptance alohida |
| Chiqish | Server sessiyasini bekor qilish va lokal holatni tozalash | H/L; server tasdiqlanmasa ogohlantiradi |

## 5. Xavfsizlik himoyasi va mentor javoblari
- Access control: auth sessiya, workspace OWNER/MEMBER, actor va membership tekshiruvi, unauthorized 401/403/404. Cross-account testlar mavjud. UI tugmani yashirishga tayanmaydi.
- Brute force: DB rate limiter; login email bo‘yicha 5/min, signup global 20/min, auth global 120/min; Better Auth qo‘shimcha limitlari. Parol 15–64; 30 daqiqa idle, maksimal 24 soat.
- CSRF: aniq origin, synthetic endpoint allowlist, invite; device proxy token mustaqil va constant-time. Tashqi klient tokenni olmaydi.
- SQL: Prisma parametrli so‘rovlar, transaction va constraint/trigger. 16 KiB stream JSON, content type, qat’iy summalar, sana va workspace limitlari. Barcha local-only endpointlarga bir xil parser tatbiq etilgani da’vo qilinmaydi.
- Replay: UUIDv4 Idempotency-Key, workspace+actor+key receipt, SHA-256 canonical payload, bir tranzaksiyada mutation/audit/receipt. Shu key bilan o‘zgargan payload 409. Android noma’lum so‘rovni faqat aynan o‘sha payload bilan RAMda qayta yuboradi; process kill/logoutdan keyin recovery ochiq.
- Android: FLAG_SECURE, obscured-touch filter, Android 12+ overlay cheklovi, backup/transfer exclude. PIN HMAC-SHA256 Keystore, 5 urinish, process-only; biometrik CryptoObject har safar BIOMETRIC_STRONG bilan kalit amali, opt-out/enrollment change/logoutda kalit bekor qilinadi. Qulf ochilishida server refresh. Real hardware/OS sinovi ochiq; biometrika server MFA emas.
- Privacy: haqiqiy pasport, telefon, bank rekviziti olinmaydi; synthetic rozilik versiyasi/hash saqlanadi. Real provider, Gemini, marketing yoki push ulanmagan. Hujjatlar production yuridik tasdiq emas.
- Supply chain: npm audit, CycloneDX SBOM, targeted source/secret scanner, reachable HEAD text blob scan, Semgrep mahalliy AST, Android Lint, R8. 0 topilma barcha zaifliklar yo‘q degani emas; full pentest va branch protection ochiq.
- Infrastructure: strict DB TLS, Nginx TLS, cheklangan runtime role, private DB network. Backup checksum va alohida restore CI’da; off-host shifrlangan production backup, public TLS, monitoring/failover hali kerak.

## 6. Dalillar
Barcha yetti workflow tekshirilgan bir xil source SHA: yuqoridagi 35c7ed1. SUCCESS: CI #94 46810600853 (unit, Prisma, build, DB invariants, HTTP integration, read-only cabinet, browser E2E); Android #22 46810600923 (debug APK, hosted template, unsigned R8 APK/AAB, Lint); Security #10 46810600851; dependency #9 46810600857; history/AST #5 46810600825; config #16 46810600905; Docker/TLS/restore #3 46810600873. GitHub Actions: https://github.com/kiyamovajasmina0427-lgtm/oylikdan-oylikkacha/actions . Android runtime emulator workflow skipped; boshqa eski branchdagi emulator natijasi ushbu commitga tegishli emas.
Artifact IDs: native 15571435472, security 15570906050, deep audit 15571580197, container 15571641450. Release gate issue: https://github.com/kiyamovajasmina0427-lgtm/oylikdan-oylikkacha/issues/15 . CI 0 vulnerability va targeted scanner 0 findings point-in-time dalil; 633 matn blob, 67 lint warning (66 lokalizatsiya, 1 resource), 0 lint error. Restore CI test ma’lumotlari: 2 user, 2 workspace, 1 entry, 200000 summa, 2 receipt, 2 consent, 75 constraint, 16 trigger; restore counts tekshirildi, production DR emas.

## 7. Ochiq release gates
Haqiqiy Hetzner resurslari/DNS/public TLS; exact-domain APK; fizik telefon biometrika/lifecycle/backup; production signing, independent pentest, Main protection, to‘liq cross-process replay recovery, canonical ledger migratsiyasi, real provayder/yuridik ruxsatlar. Main cdecd21 va amaldagi Render eski demo saqlanadi. Yangi nom hali tanlanmagan. Hakaton MVP — sinov nomzodi, production bank mahsuloti emas.

## 8. Kod yo‘llari
MainActivity.java / Api.java / SessionPin.java / SessionBiometric.java: mobile/connected-test/app/src/main/java/uz/oylikplus/connectedtest/. lib/finance.mjs; shared/environment.mjs; shared/security/device-proxy.mjs; lib/guard.ts; lib/auth.ts; app/api/finance/route.ts; app/api/legal/route.ts; prisma/schema.prisma; infra/hetzner/; .github/workflows/check.yml; .github/workflows/i2-container-drill.yml. Texnik mentor kodni shu exact SHA orqali ko‘rishi kerak; eski README va tarixiy docs ayrim bandlari superseded.
