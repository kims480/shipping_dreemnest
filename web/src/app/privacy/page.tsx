'use client';

import { Card, CardTitle } from '@/components/ui/card';
import { useLocale } from '@/lib/locale';
import { SUPPORT_EMAIL } from '@/lib/site';

type Text = [en: string, ar: string, ur: string];

/** Date of the last change to the text below. */
const UPDATED = new Date('2026-12-28T00:00:00Z');

const SECTIONS: { title: Text; items: Text[] }[] = [
  {
    title: ['Who this covers', 'من تشملهم هذه السياسة', 'یہ پالیسی کن کے لیے ہے'],
    items: [
      [
        'This policy covers the Dreem Nest website and the Dreem Nest Android app. They are used by people receiving a delivery, by stores, and by the staff and drivers who deliver.',
        'تشمل هذه السياسة موقع دريم نست وتطبيق دريم نست على أندرويد، ويستخدمهما مستلمو الشحنات والمتاجر والموظفون والسائقون.',
        'یہ پالیسی ڈریم نیسٹ ویب سائٹ اور اینڈرائیڈ ایپ پر لاگو ہے، جنہیں ڈیلیوری وصول کرنے والے، اسٹورز، عملہ اور ڈرائیور استعمال کرتے ہیں۔',
      ],
    ],
  },
  {
    title: ['What we collect', 'البيانات التي نجمعها', 'ہم کیا جمع کرتے ہیں'],
    items: [
      [
        'Recipients: name, phone number, delivery address and, if the store provides it, email. This normally comes from the store you ordered from.',
        'المستلمون: الاسم ورقم الهاتف وعنوان التوصيل، والبريد الإلكتروني إن قدّمه المتجر. تصلنا هذه البيانات عادةً من المتجر الذي طلبت منه.',
        'وصول کنندگان: نام، فون نمبر، ڈیلیوری کا پتہ اور، اگر اسٹور فراہم کرے تو، ای میل۔ یہ معلومات عام طور پر اس اسٹور سے آتی ہیں جہاں سے آپ نے آرڈر کیا۔',
      ],
      [
        'Deliveries: order reference, status, times, payment records, the name of the person who received the parcel, and any rating or complaint you send.',
        'الشحنات: رقم الطلب وحالته وأوقاته وسجلات الدفع واسم من استلم الشحنة، وأي تقييم أو شكوى ترسلها.',
        'ڈیلیوری: آرڈر نمبر، حالت، اوقات، ادائیگی کا ریکارڈ، پارسل وصول کرنے والے کا نام، اور آپ کی بھیجی ہوئی درجہ بندی یا شکایت۔',
      ],
      [
        'Staff, drivers and stores: name, work email, role and an encrypted (hashed) password. Accounts are created by an administrator.',
        'الموظفون والسائقون والمتاجر: الاسم وبريد العمل والدور وكلمة مرور مشفّرة. ينشئ المسؤول هذه الحسابات.',
        'عملہ، ڈرائیور اور اسٹورز: نام، دفتری ای میل، کردار اور خفیہ شدہ پاس ورڈ۔ اکاؤنٹ منتظم بناتا ہے۔',
      ],
      [
        'The Android app does not read your location, contacts, photos or files, and it has no advertising or analytics trackers.',
        'لا يصل تطبيق أندرويد إلى موقعك أو جهات اتصالك أو صورك أو ملفاتك، ولا يحتوي على أدوات إعلانية أو أدوات تتبّع وتحليل.',
        'اینڈرائیڈ ایپ آپ کا مقام، رابطے، تصاویر یا فائلیں نہیں پڑھتی، اور اس میں اشتہاری یا تجزیاتی ٹریکر نہیں ہیں۔',
      ],
    ],
  },
  {
    title: ['How we use it', 'كيف نستخدم البيانات', 'ہم اسے کیسے استعمال کرتے ہیں'],
    items: [
      [
        'To deliver and return parcels, show tracking, contact you about a delivery, handle payments and complaints, and measure delivery performance.',
        'لتوصيل الشحنات وإرجاعها، وعرض التتبّع، والتواصل معك بشأن التوصيل، ومعالجة المدفوعات والشكاوى، وقياس أداء التوصيل.',
        'پارسل پہنچانے اور واپس کرنے، ٹریکنگ دکھانے، ڈیلیوری کے بارے میں رابطہ کرنے، ادائیگیوں اور شکایات کو نمٹانے، اور کارکردگی جانچنے کے لیے۔',
      ],
      [
        'We do not sell personal data or use it for advertising.',
        'لا نبيع البيانات الشخصية ولا نستخدمها في الإعلانات.',
        'ہم ذاتی معلومات فروخت نہیں کرتے اور نہ ہی اشتہارات کے لیے استعمال کرتے ہیں۔',
      ],
    ],
  },
  {
    title: ['Who can see it', 'من يمكنه الاطلاع عليها', 'اسے کون دیکھ سکتا ہے'],
    items: [
      [
        'Dreem Nest staff, the driver assigned to your delivery and store accounts that use the platform.',
        'موظفو دريم نست، والسائق المكلّف بشحنتك، وحسابات المتاجر التي تستخدم المنصة.',
        'ڈریم نیسٹ کا عملہ، آپ کی ڈیلیوری پر مامور ڈرائیور، اور پلیٹ فارم استعمال کرنے والے اسٹور اکاؤنٹس۔',
      ],
      [
        'Anyone with the full order reference can see its status, the store name, the recipient’s first name, the last four digits of the phone number and the city.',
        'يمكن لمن لديه رقم الطلب الكامل رؤية حالته واسم المتجر والاسم الأول للمستلم وآخر أربعة أرقام من الهاتف والمدينة.',
        'جس کے پاس مکمل آرڈر نمبر ہو وہ اس کی حالت، اسٹور کا نام، وصول کنندہ کا پہلا نام، فون کے آخری چار ہندسے اور شہر دیکھ سکتا ہے۔',
      ],
      [
        'Our hosting provider, which stores the data for us, and authorities when the law requires it.',
        'مزوّد الاستضافة الذي يخزّن البيانات لصالحنا، والجهات الرسمية عندما يُلزمنا النظام بذلك.',
        'ہمارا ہوسٹنگ فراہم کنندہ جو ہمارے لیے ڈیٹا محفوظ رکھتا ہے، اور قانونی تقاضے پر متعلقہ حکام۔',
      ],
    ],
  },
  {
    title: ['Security and keeping data', 'الحماية والاحتفاظ بالبيانات', 'حفاظت اور محفوظ رکھنے کی مدت'],
    items: [
      [
        'Data is sent over an encrypted connection (HTTPS). The app keeps your sign-in in the phone’s secure storage and removes it when you sign out.',
        'تُنقل البيانات عبر اتصال مشفّر (HTTPS). يحفظ التطبيق جلسة الدخول في التخزين الآمن بالهاتف ويحذفها عند تسجيل الخروج.',
        'ڈیٹا خفیہ کنکشن (HTTPS) کے ذریعے بھیجا جاتا ہے۔ ایپ آپ کا لاگ ان فون کے محفوظ اسٹوریج میں رکھتی ہے اور لاگ آؤٹ پر حذف کر دیتی ہے۔',
      ],
      [
        'We keep delivery and payment records for as long as they are needed for the service and for legal and accounting duties.',
        'نحتفظ بسجلات التوصيل والدفع طالما كانت لازمة لتقديم الخدمة وللالتزامات النظامية والمحاسبية.',
        'ہم ڈیلیوری اور ادائیگی کا ریکارڈ اس وقت تک رکھتے ہیں جب تک خدمت، قانونی اور حسابی ذمہ داریوں کے لیے ضروری ہو۔',
      ],
    ],
  },
  {
    title: ['Your choices', 'خياراتك', 'آپ کے اختیارات'],
    items: [
      [
        'You can ask to see, correct or delete your personal data, or to close a staff, driver or store account. We may have to keep some records where the law requires it.',
        'يمكنك طلب الاطلاع على بياناتك الشخصية أو تصحيحها أو حذفها، أو إغلاق حساب موظف أو سائق أو متجر. وقد نضطر إلى الاحتفاظ ببعض السجلات إذا ألزمنا النظام بذلك.',
        'آپ اپنی ذاتی معلومات دیکھنے، درست کرنے یا حذف کرنے، یا عملے، ڈرائیور یا اسٹور کا اکاؤنٹ بند کرنے کی درخواست کر سکتے ہیں۔ قانونی تقاضے پر کچھ ریکارڈ رکھنا پڑ سکتا ہے۔',
      ],
    ],
  },
];

export default function PrivacyPage() {
  const { tx, dateLocale } = useLocale();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 px-6 py-10 sm:px-10">
      <header>
        <h1 className="text-2xl font-extrabold text-foreground">{tx('Privacy policy', 'سياسة الخصوصية', 'رازداری کی پالیسی')}</h1>
        <p className="mt-1 text-sm text-foreground/60">
          {tx('Last updated', 'آخر تحديث', 'آخری تبدیلی')}: {UPDATED.toLocaleDateString(dateLocale, { dateStyle: 'long', calendar: 'gregory', timeZone: 'UTC' })}
        </p>
      </header>

      {SECTIONS.map(({ title, items }) => (
        <Card key={title[0]}>
          <CardTitle>{tx(...title)}</CardTitle>
          <ul className="mt-2 flex list-disc flex-col gap-2 ps-5 text-sm leading-6 text-foreground/80">
            {items.map((item) => (
              <li key={item[0]}>{tx(...item)}</li>
            ))}
          </ul>
        </Card>
      ))}

      {SUPPORT_EMAIL && (
        <Card>
          <CardTitle>{tx('Contact us', 'تواصل معنا', 'ہم سے رابطہ کریں')}</CardTitle>
          <p className="mt-2 text-sm text-foreground/80">
            {tx('Privacy questions and requests:', 'لأسئلة وطلبات الخصوصية:', 'رازداری سے متعلق سوالات اور درخواستیں:')}{' '}
            <a className="font-semibold text-brand-purple" href={`mailto:${SUPPORT_EMAIL}`} dir="ltr">
              {SUPPORT_EMAIL}
            </a>
          </p>
        </Card>
      )}
    </div>
  );
}
