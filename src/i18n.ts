export type Lang = 'en' | 'fa'
const D: Record<string, [string, string]> = {
  hardware: ['Hardware', 'سخت‌افزار'], market: ['Gold & Currency', 'طلا و ارز'], clock: ['Clock & Weather', 'ساعت و هوا'], calendar: ['Calendar', 'تقویم'], settings: ['Settings', 'تنظیمات'],
  cpu: ['CPU', 'پردازنده'], ram: ['Memory', 'حافظه'], gpu: ['GPU', 'کارت گرافیک'], storage: ['Storage', 'ذخیره‌سازی'], used: ['Used', 'مصرف'], free: ['Free', 'آزاد'], temp: ['Temp', 'دما'],
  gold18: ['18K Gold (gram)', 'طلای ۱۸ عیار'], gold24: ['24K Gold (gram)', 'طلای ۲۴ عیار'], emami: ['Emami Coin', 'سکه امامی'], half: ['Half Coin', 'نیم‌سکه'], quarter: ['Quarter Coin', 'ربع‌سکه'], gerami: ['Gerami Coin', 'سکه گرمی'],
  usd: ['US Dollar', 'دلار'], sar: ['Saudi Riyal', 'ریال سعودی'], aed: ['UAE Dirham', 'درهم'], kwd: ['Kuwaiti Dinar', 'دینار کویت'], gbp: ['British Pound', 'پوند'], rub: ['Russian Ruble', 'روبل'], eur: ['Euro', 'یورو'], try: ['Turkish Lira', 'لیر ترکیه'], cad: ['Canadian Dollar', 'دلار کانادا'],
  toman: ['Toman', 'تومان'], rial: ['Rial', 'ریال'], live: ['Live', 'زنده'], cached: ['Cached', 'ذخیره‌شده'], demo: ['Demo data', 'داده نمایشی'],
  language: ['Language', 'زبان'], theme: ['Theme', 'پوسته'], unit: ['Price unit', 'واحد قیمت'], temperature: ['Temperature unit', 'واحد دما'], poll: ['Hardware refresh (s)', 'بازه به‌روزرسانی سخت‌افزار (ثانیه)'],
  api: ['Market API URL (optional)', 'نشانی API بازار (اختیاری)'], city: ['City', 'شهر'], h24: ['24-hour clock', 'ساعت ۲۴ ساعته'], seconds: ['Show seconds', 'نمایش ثانیه'], analog: ['Analog clock', 'ساعت عقربه‌ای'],
  calMode: ['Calendar', 'تقویم'], jalali: ['Jalali', 'شمسی'], gregorian: ['Gregorian', 'میلادی'], both: ['Both', 'هر دو'], density: ['Density', 'تراکم'], comfy: ['Comfortable', 'راحت'], compact: ['Compact', 'فشرده'],
  widgets: ['Desktop widgets', 'ویجت‌های دسکتاپ'], openW: ['Open on desktop', 'نمایش روی دسکتاپ'], top: ['Always on top', 'همیشه بالا'], lock: ['Lock position', 'قفل موقعیت'], opacity: ['Opacity', 'شفافیت'],
  humidity: ['Humidity', 'رطوبت'], wind: ['Wind', 'باد'], offline: ['Weather unavailable offline', 'هوا در حالت آفلاین در دسترس نیست'], designer: ['Designed by Eng. Hossein Poorandi', 'طراحی شده توسط مهندس حسین پورندی'],
  remind: ['Remind me before', 'یادآوری قبل از'], none: ['No reminder', 'بدون یادآوری'], days: ['days', 'روز'], upcoming: ['Upcoming reminders', 'یادآورهای پیش‌رو'], left: ['left', 'مانده'], goToday: ['Today', 'امروز'],
  bg: ['Run in tray & start with Windows', 'اجرا در پس‌زمینه و شروع با ویندوز'], bgHint: ['Closing the window keeps reminders alive. Ctrl+Alt+O shows/hides widgets.', 'با بستن پنجره، یادآورها فعال می‌مانند. Ctrl+Alt+O ویجت‌ها را نمایش/مخفی می‌کند.'],
  wealth: ['Portfolio & Alerts', 'دارایی و هشدار قیمت'], total: ['Total value', 'ارزش کل دارایی'], alerts: ['Price alerts', 'هشدار قیمت'], addAlert: ['Add alert', 'افزودن هشدار'], addAsset: ['Add asset', 'افزودن دارایی'], above: ['above', 'بالاتر از'], below: ['below', 'پایین‌تر از'],
  today: ['Today', 'امروز'], noData: ['Waiting for data…', 'در انتظار داده…'], notes: ['Notes for this day', 'یادداشت این روز'], openHub: ['Open settings', 'باز کردن تنظیمات'],
}
export const t = (k: string, l: Lang) => D[k]?.[l === 'fa' ? 1 : 0] ?? k
export const num = (n: number, l: Lang, d = 0) => n.toLocaleString(l === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d })
