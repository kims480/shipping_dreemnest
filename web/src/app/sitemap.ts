import type { MetadataRoute } from 'next';
import { PUBLIC_PATHS, SITE_URL, languageAlternates } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path === '/' ? '/' : path}`,
    lastModified: new Date(),
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : 0.8,
    alternates: { languages: languageAlternates(path) },
  }));
}
