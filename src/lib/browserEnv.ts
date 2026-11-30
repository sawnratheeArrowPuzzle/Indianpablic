export interface BrowserEnvironment {
  isInAppBrowser: boolean;
  isInstagramBrowser: boolean;
  isAndroid: boolean;
  isIOS: boolean;
  browserLabel: string;
  chromeIntentUrl: string | null;
  currentUrl: string;
}

export function buildChromeIntentUrl(targetUrl: string): string | null {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const scheme = parsed.protocol.replace(':', '');
    const pathAndQuery = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    return `intent://${pathAndQuery}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(
      targetUrl
    )};end`;
  } catch {
    return null;
  }
}

export function detectBrowserEnvironment(): BrowserEnvironment {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isInAppBrowser: false,
      isInstagramBrowser: false,
      isAndroid: false,
      isIOS: false,
      browserLabel: 'browser',
      chromeIntentUrl: null,
      currentUrl: '',
    };
  }

  const ua = navigator.userAgent || '';
  const currentUrl = window.location.href || '';
  const isAndroid = /android/i.test(ua);
  const isIOS = /iphone|ipad|ipod/i.test(ua);
  const isInstagramBrowser = /instagram/i.test(ua);
  const isFacebookBrowser = /fban|fbav|fb_iab|fbios|fbsv/i.test(ua);
  const isOtherInApp =
    /line\/|bytedance|musical_ly|tiktok|snapchat|twitter|linkedinapp/i.test(ua) ||
    (isAndroid && /(; wv\)|\bwv\b)/i.test(ua));

  const isInAppBrowser = isInstagramBrowser || isFacebookBrowser || isOtherInApp;

  const browserLabel = isInstagramBrowser
    ? 'Instagram in-app browser'
    : isFacebookBrowser
    ? 'Facebook in-app browser'
    : isInAppBrowser
    ? 'in-app browser'
    : 'browser';

  const chromeIntentUrl = isAndroid ? buildChromeIntentUrl(currentUrl) : null;

  return {
    isInAppBrowser,
    isInstagramBrowser,
    isAndroid,
    isIOS,
    browserLabel,
    chromeIntentUrl,
    currentUrl,
  };
}
