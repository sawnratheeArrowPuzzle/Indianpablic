import { getSafeExternalUrl } from './urlSafety';

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a canonical 11-character YouTube video ID from standard watch,
 * short youtu.be, shorts, embed, live URLs, or a bare 11-char ID.
 */
export function extractYouTubeVideoId(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        ['embed', 'shorts', 'live', 'v'].includes(segments[0]) &&
        YOUTUBE_ID_REGEX.test(segments[1])
      ) {
        return segments[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function isYouTubeUrl(raw?: string | null): boolean {
  return Boolean(extractYouTubeVideoId(raw));
}

export function normalizeYouTubeInput(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return `https://www.youtube.com/watch?v=${trimmed}`;
  }
  return trimmed;
}

export function getYouTubeThumbnailUrl(
  raw?: string | null,
  quality: 'mqdefault' | 'hqdefault' = 'hqdefault'
): string | null {
  const id = extractYouTubeVideoId(raw);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/${quality}.jpg`;
}

export function getYouTubeEmbedUrl(raw?: string | null): string | null {
  const id = extractYouTubeVideoId(raw);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&modestbranding=1`;
}

export function getSafeVideoLink(raw?: string | null): string | null {
  const normalized = normalizeYouTubeInput(raw);
  return getSafeExternalUrl(normalized);
}
