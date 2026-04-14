/**
 * Get avatar URL for a user.
 * If user has a custom avatarUrl, use it.
 * Otherwise, generate a DiceBear pixel-art avatar from the seed.
 */
export function getAvatarUrl(
  avatarUrl: string | null | undefined,
  seed: string,
): string {
  if (avatarUrl) return avatarUrl;
  return `https://api.dicebear.com/9.x/pixel-art/svg?seed=${encodeURIComponent(seed)}`;
}
