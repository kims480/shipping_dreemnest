// Site-wide SEO constants: titles, descriptions, URLs and structured data.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://dreemnest.dandywaves.com').replace(/\/$/, '');

export const SITE_NAME = 'Dreem Nest';
export const SITE_NAME_AR = 'دريم نست';

/** Shown on the privacy page. Google Play requires a working contact there before release. */
export const SUPPORT_EMAIL = '';

export const SITE_TITLE = 'دريم نست | Dreem Nest — منصة التوصيل والتنفيذ في الرياض';
export const SITE_DESCRIPTION =
  'منصة موحّدة للتوصيل للميل الأخير والتنفيذ في الرياض: طلبات العمل، التتبّع اللحظي، نقاط التسليم، مستوى الخدمة، والدفع عند الاستلام.';
export const SITE_DESCRIPTION_EN =
  'Unified last-mile delivery & fulfillment platform for Riyadh: work orders, live tracking, delivery focal points, SLA monitoring and cash on delivery.';

export const OG_IMAGE = {
  url: '/og-image.jpg',
  width: 1200,
  height: 630,
  alt: 'Dreem Nest — منصة التوصيل والتنفيذ للميل الأخير في الرياض',
  type: 'image/jpeg',
};

/** Pages behind sign-in. Served with noindex and disallowed in robots.txt. */
export const PRIVATE_PATHS = [
  '/admin', '/dfp', '/integrations', '/merchant', '/payments',
  '/reports', '/settings', '/warehouse', '/login',
];

/** Public pages that belong in the sitemap. */
export const PUBLIC_PATHS = ['/', '/track', '/privacy'];

/** Locale alternates. The UI language is picked client-side; ?lang= preselects it. */
export function languageAlternates(path: string) {
  const base = `${SITE_URL}${path === '/' ? '' : path}`;
  const sep = path === '/' ? '/' : '';
  return {
    ar: `${base}${sep}`,
    en: `${base}${sep}?lang=en`,
    ur: `${base}${sep}?lang=ur`,
    'x-default': `${base}${sep}`,
  };
}

export const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: SITE_NAME_AR,
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png`, width: 512, height: 512 },
      image: `${SITE_URL}${OG_IMAGE.url}`,
      description: SITE_DESCRIPTION_EN,
      areaServed: { '@type': 'City', name: 'Riyadh', containedInPlace: { '@type': 'Country', name: 'Saudi Arabia' } },
      address: { '@type': 'PostalAddress', addressLocality: 'Riyadh', addressCountry: 'SA' },
      knowsLanguage: ['ar', 'en', 'ur'],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: SITE_NAME_AR,
      inLanguage: ['ar', 'en', 'ur'],
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#app`,
      name: `${SITE_NAME} Operations Console`,
      alternateName: 'لوحة عمليات دريم نست',
      url: SITE_URL,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'Logistics & Delivery Management',
      operatingSystem: 'Web, Android',
      inLanguage: ['ar', 'en', 'ur'],
      description: SITE_DESCRIPTION_EN,
      image: `${SITE_URL}${OG_IMAGE.url}`,
      featureList: [
        'Work order intake and dispatch',
        'Live shipment tracking for customers',
        'Delivery Focal Point (DFP) zone queues',
        'SLA monitoring with live countdowns',
        'Warehouse inbound and outbound',
        'Cash on delivery and payments',
        'Problem management and complaints',
        'Arabic, English and Urdu interface',
      ],
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};
