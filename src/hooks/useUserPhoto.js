import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

// Module-level cache: file_uri -> { url, expiresAt }
// avoids re-minting a signed URL on every mount/remount of nav and profile.
const photoCache = new Map();

/**
 * Given a private file_uri of a user's profile photo, returns a signed URL
 * that can be used in an <img>. Returns null while loading or if no photo.
 * Signed URLs are short-lived; this hook refreshes them transparently.
 */
export function useUserPhoto(fileUri) {
  const cached = fileUri ? photoCache.get(fileUri) : null;
  const [url, setUrl] = useState(cached?.url || null);
  const [loading, setLoading] = useState(Boolean(fileUri) && !cached);

  useEffect(() => {
    if (!fileUri) {
      setUrl(null);
      setLoading(false);
      return;
    }
    const existing = photoCache.get(fileUri);
    if (existing && existing.expiresAt > Date.now() + 60000) {
      setUrl(existing.url);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 3600 })
      .then((res) => {
        if (!active) return;
        const signed = res?.signed_url || null;
        if (signed) {
          photoCache.set(fileUri, { url: signed, expiresAt: Date.now() + 3500 * 1000 });
        }
        setUrl(signed);
      })
      .catch(() => {
        if (!active) return;
        setUrl(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fileUri]);

  return { url, loading };
}

// Invalidate cache entry when the photo changes (e.g. after upload/remove).
export function invalidateUserPhoto(fileUri) {
  if (fileUri) photoCache.delete(fileUri);
}