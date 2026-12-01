const labels={
  "ELECTRICITY": [
    "Elektr energiyasi",
    "Электроэнергия"
  ],
  "GAS": [
    "Gaz",
    "Газ"
  ],
  "WATER": [
    "Suv",
    "Вода"
  ],
  "INTERNET": [
    "Internet",
    "Интернет"
  ],
  "MOBILE": [
    "Mobil aloqa",
    "Мобильная связь"
  ],
  "WASTE": [
    "Chiqindi",
    "Вывоз отходов"
  ],
  "TRANSFER": [
    "Demo o‘tkazma",
    "Демо-перевод"
  ],
  "DEMO_UNKNOWN": [
    "Noma’lum toifa",
    "Неизвестная категория"
  ],
  "DEMO_RISK_FIXTURE": [
    "Sun’iy xavf toifasi",
    "Искусственная риск-категория"
  ],
  "SUCCESS": [
    "Muvaffaqiyatli ssenariy",
    "Успешный сценарий"
  ],
  "FAIL": [
    "Rad etish ssenariysi",
    "Сценарий отказа"
  ],
  "UNKNOWN_SUCCESS": [
    "Noma’lum → muvaffaqiyat",
    "Неизвестно → успех"
  ],
  "UNKNOWN_FAIL": [
    "Noma’lum → rad etildi",
    "Неизвестно → отказ"
  ],
  "QUOTED": [
    "Taklif tayyor",
    "Предложение готово"
  ],
  "SUCCEEDED": [
    "Bajarildi",
    "Выполнено"
  ],
  "FAILED": [
    "Bajarilmadi",
    "Не выполнено"
  ],
  "UNKNOWN": [
    "Holat noma’lum",
    "Статус неизвестен"
  ],
  "REFUNDED": [
    "Qaytarildi",
    "Возвращено"
  ],
  "CANCELLED": [
    "Bekor qilindi",
    "Отменено"
  ],
  "ALLOW": [
    "Ruxsat",
    "Разрешено"
  ],
  "WARN": [
    "Ogohlantirish",
    "Предупреждение"
  ],
  "DENY": [
    "Rad etildi",
    "Отклонено"
  ],
  "DENY_PAUSE": [
    "Himoya pauzasi faol",
    "Активна пауза защиты"
  ],
  "DENY_RISK_FIXTURE": [
    "Sun’iy xavf toifasi rad etildi",
    "Искусственная риск-категория отклонена"
  ],
  "DENY_UNCLASSIFIED": [
    "Noma’lum toifa rad etildi",
    "Неизвестная категория отклонена"
  ],
  "DENY_UNSUPPORTED": [
    "Xizmat mavjud emas",
    "Услуга недоступна"
  ],
  "DEMO_BALANCE": [
    "Demo mablag‘i yetarli emas",
    "Недостаточно демо-средств"
  ],
  "NO_BUDGET": [
    "Budjet sozlanmagan",
    "Бюджет не настроен"
  ],
  "UNKNOWN_CATEGORY": [
    "Toifa noma’lum; bu qimor tashxisi emas",
    "Категория неизвестна; это не диагноз"
  ],
  "BUDGET_RISK": [
    "Budjet xavfi",
    "Риск для бюджета"
  ],
  "WITHIN_BUDGET": [
    "Budjet doirasida",
    "В пределах бюджета"
  ],
  "FOOD": [
    "Oziq-ovqat",
    "Продукты"
  ],
  "TRANSPORT": [
    "Transport",
    "Транспорт"
  ],
  "EDUCATION": [
    "Ta’lim",
    "Образование"
  ],
  "ESSENTIAL_BILL": [
    "Zaruriy to‘lov",
    "Необходимый платёж"
  ],
  "FREE": [
    "Bepul",
    "Бесплатный"
  ],
  "PREMIUM_DEMO": [
    "Premium demo",
    "Премиум демо"
  ],
  "OPEN": [
    "Ochiq",
    "Открыт"
  ],
  "CLOSED": [
    "Yopilgan",
    "Закрыт"
  ],
  "OK": [
    "Reja doirasida",
    "В пределах плана"
  ],
  "SHORTFALL": [
    "Mablag‘ yetishmovchiligi",
    "Нехватка средств"
  ],
  "RESERVE": [
    "Zaxira xavfi",
    "Риск для резерва"
  ],
  "UNFUNDED": [
    "Majburiyat qoplanmagan",
    "Обязательства не покрыты"
  ],
  "NO_CYCLE": [
    "Sikl sozlanmagan",
    "Цикл не настроен"
  ],
  "Uy va kommunal": [
    "Uy va kommunal",
    "Жильё и коммунальные услуги"
  ],
  "Oziq-ovqat": [
    "Oziq-ovqat",
    "Продукты"
  ],
  "Transport": [
    "Transport",
    "Транспорт"
  ],
  "Kommunal": [
    "Kommunal",
    "Коммунальные услуги"
  ]
};
export function uiLabel(code,ru=false){return Object.hasOwn(labels,code)?labels[code][ru?1:0]:code}
export function uiCodes(){return Object.keys(labels)}
