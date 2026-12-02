# 4 daqiqalik himoya — J1
Vaqtinchalik brend: OYLIK+. Nomi tasdiqlanmaguncha o‘zgarmas brend sifatida ishlatmang. Tekshirilgan nomzod: 35c7ed1, PR #36.

**0:00–0:40 — Muammo.** Oylik olgan odamda balans bor, lekin maoshgacha har kuni qancha sarflashi mumkinligi noma’lum. Biz xavfsiz limitni majburiy to‘lov va zaxira bilan hisoblaymiz.

**0:40–1:25 — Asosiy yechim.** 2 200 000 so‘m balans, 650 000 zaxira, 12 kun: 129 166 so‘m kunlik limit. 500 000 so‘mlik xarid rejasida limit 87 500 so‘mga tushadi. Xarid amalga oshmaydi — faqat oqibat ko‘rsatiladi. Kalendar, daromad va xarajat bilan rejani qayta hisoblash mumkin.

**1:25–2:00 — Qo‘shimcha qiymat.** Oila uchun 3:2 nisbatdagi 1 mln xarajat 600/400 mingga ajraladi. Talabalar uchun himoya konsepsiyasi va ta’lim test modullari bor, masofaviy test rejimida cheklangan. Moliyaviy yordamchi deterministik tavsiya beradi; real AI integratsiyasi va real bank to‘lovlari yo‘q.

**2:00–3:00 — Texnik ishonch.** Native Android, Next.js backend, PostgreSQL. Server ruxsatlarni tekshiradi. UUID orqali takroriy xarajat ikki marta yozilmaydi; SHA-256 payload, DB tranzaksiya, audit qaydi. TLS, sessiya va Keystore. Yettita CI tekshiruv SUCCESS; container HTTPS/restore sinovi ham o‘tgan. Telefon va haqiqiy server sinovi ochiq, CI natijasi production kafolati emas.

**3:00–3:40 — Biznes gipotezasi.** Segment: oylik oluvchilar, talabalar, oilalar. Bepul rejalashtirish asosiy mahsulot; premium tahlil va hamkorlik ehtimoliy monetizatsiya. Avval pilotda foydalanuvchilar limitga qay darajada amal qilishini, reja tuzish va haftalik qaytish ko‘rsatkichini o‘lchaymiz. Hozir real daromad, foydalanuvchi soni yoki bozor ulushi tasdiqlanmagan.

**3:40–4:00 — Xulosa.** Maqsad pulni o‘tkazishdan oldin uni boshqarishni tushunarli qilish. Keyingi qadam — real Android pilot, tasdiqlangan server, foydalanuvchi fikri va mustaqil xavfsizlik auditi.

## Namoyish tartibi
Real telefon va aniq domen buildi sinovdan o‘tgan bo‘lsa shuni ko‘rsating; aks holda tasdiqlangan CI dalillari va mavjud synthetic web/local demo. Eski Render relizini yangi HTTPS nomzodi deb ko‘rsatmang. Network ishlamasa oldindan tayyorlangan synthetic hisob misoli va CI dalillari; haqiqiy telefon ishlagandek tasvirlamang. OneID/MyID/SMS, real karta, recovery va push ni ishlaydi demang. Imzosiz APK o‘rnatilmaydi; example.org APK real backend emas. FLAG_SECURE sababli native ekran yozib olinmasa, himoyani o‘chirmang.

## 10 savolga javob
1. Nega bank ilovasi emas? Asosiy vazifa maoshgacha qaror qabul qilish, real bank operatsiyasi yo‘q.
2. Limit nega konservativ? Hali kelmagan daromadni sarflash mumkin deb hisoblamaydi; kunma-kun eng tor limit tanlanadi.
3. AI raqamlarni uydiradimi? Hisobni deterministik yadro bajaradi; yordamchi qoidaviy izoh beradi.
4. Ma’lumot qayerda? Synthetic test backend PostgreSQL; public demo alohida.
5. Boshqa akkauntni ko‘rsa-chi? Sessiya va membership serverda tekshiriladi; cross-account test mavjud.
6. Bir so‘rov ikki marta kelsa? Bir xil UUID+payload bir marta yoziladi; boshqa payload konflikt. Process qayta boshlansa oldingi noaniq so‘rovni serverdan tekshirish kerak.
7. Face ID bormi? Android strong biometric CryptoObject implementatsiyasi bor, qaysi hardware ishlashi telefon sinoviga bog‘liq. Server MFA bilan bir narsa emas.
8. Real pul o‘tadimi? Yo‘q. Kartalar/Smart Pay native demo, V2 va legacy registrlar alohida.
9. Xavfsizligi to‘liq kafolatlanganmi? Yo‘q. CI va point-in-time scan dalillari bor, independent pentest, public TLS, real device va signing ochiq.
10. Daromad modeli? Freemium gipotezasi; narx va traction pilot bilan validatsiya qilinadi.
