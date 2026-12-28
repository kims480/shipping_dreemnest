import type { Metadata } from 'next';
import { OG_IMAGE, languageAlternates } from '@/lib/site';

const title = 'سياسة الخصوصية | Privacy policy';
const description =
  'كيف يجمع موقع وتطبيق دريم نست بيانات التوصيل ويستخدمها ويحميها. How the Dreem Nest website and Android app handle personal data.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/privacy', languages: languageAlternates('/privacy') },
  openGraph: { title, description, url: '/privacy', images: [OG_IMAGE] },
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
