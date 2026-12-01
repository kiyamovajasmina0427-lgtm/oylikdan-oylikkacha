# OYLIK+ v0.2
Shaxsiy va oilaviy budjet yordamchisi. / — ochiq demo (localStorage); /auth — akkaunt; /account — PostgreSQL bilan bog‘langan moliyaviy panel.
## Ishga tushirish
Node.js 22 va PostgreSQL. npm install; .env.example dan .env yarating. DATABASE_URL, BETTER_AUTH_SECRET (tasodifiy 32+ belgi), BETTER_AUTH_URL (aniq ilova origin) sozlang. npm run db:generate; npm run db:push (faqat yangi/sinov DB); npm run dev.
## v0.2
Server tranzaksiyalari, reja, xarid simulyatori, kunlik prognoz, bir martalik oilaviy taklif, jamg‘arma kuzatuvi. Tavsiya limiti hali olinmagan daromadga tayanmaydi; prognoz esa kutilgan daromadni o‘z ichiga oladi. Kalendar bugundan keyingi maosh kunigacha (maosh kuni hisobga kirmaydi). Qarzlar hozircha alohida rejalashtirilgan to‘lovlar. Jamg‘arma kuzatuvi pulni avtomatik ajratmaydi. Summalar butun so‘m, har bir qiymat 1 mlrd bilan cheklangan.
## Test va cheklovlar
npm test — moliyaviy yadro testlari. CI workflow build va Prisma validate uchun qo‘shilgan; haqiqiy DB, auth, ruxsatlar va brauzer E2E sinovlari hali kerak. CI uchun haqiqiy secret ishlatilmaydi. Production migratsiyasi, rate limiting, audit, email tasdiqlash, workspace takrorlanishiga qarshi DB constraint, oiladan chiqish, to‘liq qarz va hamyon modullari, Gemini, ruscha haqiqiy panel va hosting keyingi ishlar. Demo va haqiqiy akkaunt o‘zaro sinxronlanmaydi.
