import { initials } from '@/lib/format';
import { useUserPhoto } from '@/hooks/useUserPhoto';

/**
 * Renders the current user's profile photo (from a private file_uri via a
 * signed URL) or, when no photo is set, a brand-colored avatar with initials.
 */
export default function UserAvatar({ user, size = 40, className = '' }) {
  const fileUri = user?.profile_photo;
  const { url } = useUserPhoto(fileUri);

  if (url) {
    return (
      <img
        src={url}
        alt={user?.display_name || user?.full_name || 'Аватар'}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.32)) }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-brand-emerald font-semibold text-brand-cream ${className}`}
    >
      {initials(user?.display_name || user?.full_name, user?.email)}
    </div>
  );
}