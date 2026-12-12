import type { Metadata } from 'next';
import { OG_IMAGE, languageAlternates } from '@/lib/site';

const title = 'تتبّع شحنتك | Track your delivery';
const description =
  'تابع شحنتك من دريم نست لحظة بلحظة، أكّد عنوانك واختر وقت التسليم المناسب. Track your Dreem Nest delivery in real time.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/track', languages: languageAlternates('/track') },
  openGraph: { title, description, url: '/track', images: [OG_IMAGE] },
  twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE.url] },
};

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
