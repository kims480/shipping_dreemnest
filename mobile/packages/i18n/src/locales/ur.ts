/** Urdu locale strings (RTL), matching the web app's Urdu support. */
const ur = {
  common: {
    appName: "ڈریم نیسٹ",
    login: "لاگ ان",
    logout: "لاگ آؤٹ",
    continueAsGuest: "بطور مہمان جاری رکھیں",
    save: "محفوظ کریں",
    submit: "جمع کرائیں",
    cancel: "منسوخ کریں",
    loading: "لوڈ ہو رہا ہے…",
    identifier: "فون یا ای میل",
    password: "پاس ورڈ",
  },
  driver: {
    loginTitle: "ڈرائیور لاگ ان",
    loginSubtitle: "کام وصول کرنا شروع کرنے کے لیے سائن ان کریں",
    myJobs: "میرے کام",
    myJobsSubtitle: "آپ کو تفویض کردہ پک اپ اور ڈیلیوری",
    jobDetail: "کام کی تفصیل",
    noJobs: "ابھی تک کوئی کام تفویض نہیں ہوا — جلد دوبارہ دیکھیں۔",
  },
  dfp: {
    loginTitle: "DFP لاگ ان",
    loginSubtitle: "اپنے زون کی قطار کا انتظام کرنے کے لیے سائن ان کریں",
    dashboard: "زون ڈیش بورڈ",
    dashboardSubtitle: "SLA الٹی گنتی کے ساتھ ورک آرڈرز کی براہ راست قطار",
    signOff: "ڈیلیوری کی تصدیق",
    signOffSubtitle: "تصدیق اور اطمینان کا سوالنامہ درج کریں",
    customerName: "وصول کنندہ کا نام",
    satisfied: "مطمئن",
    notSatisfied: "غیر مطمئن",
    remarks: "تبصرے (اختیاری)",
    closeWorkOrder: "ورک آرڈر بند کریں",
  },
  customer: {
    loginTitle: "ڈریم نیسٹ میں خوش آمدید",
    loginSubtitle: "اپنی ڈیلیوریز اور واپسیوں کو براہ راست ٹریک کریں",
    myDeliveries: "میری ڈیلیوریز",
    myDeliveriesSubtitle: "ہر شپمنٹ کو مرحلہ وار ٹریک کریں",
    profile: "پروفائل اور پتے",
    profileSubtitle: "اپنی ایڈریس بک اور ترجیحات کا انتظام کریں",
    defaultAddress: "ڈیفالٹ",
  },
  woType: {
    NEW: "نیا",
    RETURN: "واپسی",
  },
  sla: {
    ON_TRACK: "وقت پر",
    AT_RISK: "خطرے میں",
    BREACHED: "تاخیر شدہ",
  },
} as const;

export default ur;
