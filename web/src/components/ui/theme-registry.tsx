'use client';

import { useMemo } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import theme from '@/lib/theme';
import { useLocale } from '@/lib/locale';

// Arabic flips MUI's layout: a right-to-left theme plus an Emotion cache that mirrors CSS.
const rtlCache = createCache({ key: 'muirtl', stylisPlugins: [prefixer, rtlPlugin] });

export function ThemeRegistry({ children }: { children: React.ReactNode }) {
  const { isRtl } = useLocale();
  const activeTheme = useMemo(() => (isRtl ? createTheme(theme, { direction: 'rtl' }) : theme), [isRtl]);

  const content = (
    <ThemeProvider theme={activeTheme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );

  return isRtl ? <CacheProvider value={rtlCache}>{content}</CacheProvider> : content;
}
