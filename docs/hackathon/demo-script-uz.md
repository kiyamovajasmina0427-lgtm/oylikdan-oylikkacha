# OYLIK+ — 4 daqiqalik hakaton namoyishi
Faqat sun’iy ma’lumotlar. Tarmoq uzilsa oldindan ochilgan statik mobil demo yoki localhost build. Amaldagi Render v0.9 eski reliz: C2 ni u yerda mavjud deb ko‘rsatmang.

0:00–0:35 Muammo: oylik kelganda balans bor, lekin keyingi oylikkacha xavfsiz sarflash miqdori noma’lum. OYLIK+ xarid oldidan oqibatni ko‘rsatadi.
0:35–1:20 Shaxsiy demo: daromad 5 000 000, xarajat 2 800 000, balans 2 200 000, zaxira 650 000, 12 kun. Konservativ kunlik limit 129 166,66 so‘m (asosiy kartada butun so‘m). Xarid simulyatorida 500 000 kiriting: 87 500 so‘m/kun. Balans o‘zgarmaydi. Kalendar: 300 000 majburiy xarajatni demo 5-kuniga kiriting; limit qayta hisoblanadi.
1:20–2:00 AI: uch ssenariy grafigi va Yechim mavzusi. Izohlar deterministik, rejalashtirilgan daromad konservativ limitga kirmaydi. Kelajak kafolat emas. Oilaviy hissa: 1 000 000 xarajat, 3 000 000 va 2 000 000 daromad → 600 000/400 000.
2:00–2:55 Student Protect: noma’lum toifa qimor tashxisi emas. Sun’iy xavf fixture rad qilinadi. O‘quvchi 18–21, alohida rozilik, 22 yoshda yordamchi kirishi tugaydi. Ta’lim va himoya bepul.
2:55–3:35 Smart Pay: suv 50 000 so‘m, demo 0,4% → 200 so‘m komissiya, jami 50 200. UNKNOWN_SUCCESS ni tanlang, hisoblang, ogohlantirish bo‘lsa tasdiqlang, noma’lum holatni qayta yubormasdan aniqlang. Mustaqil demo balans; haqiqiy to‘lov yo‘q.
3:35–4:00 Xulosa: Predict. Protect. Pay. Bepul yadro, premium demo; bank integratsiyasi va tijoriy tariflar keyingi huquqiy/texnik bosqich. Hakaton MVP uchun sintetik test natijalarini CI sahifasi bilan ko‘rsating. APK/AAB hali tayyor deb aytmang.

Savol: AI hisobni o‘zgartiradimi? Yo‘q, yadro hisoblaydi, yordamchi izohlaydi.
Savol: Ota-ona barcha tranzaksiyani ko‘radimi? Yo‘q, faqat talabaning muddatli, aniq scope roziligi; bekor qilish va yosh bo‘yicha nazorat server testlarida.
Savol: Haqiqiy pul o‘tadimi? Yo‘q, demo adapter va mustaqil registr.
Savol: Nima tayyor emas? Native auth/sync, haqiqiy provayder, tijoriy audit, APK/AAB va production deploy.
