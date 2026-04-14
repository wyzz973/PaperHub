import { getAvatarUrl } from "@/lib/avatar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "size-6",
  md: "size-8",
  lg: "size-12",
};

export function UserAvatar({
  name,
  avatarUrl,
  size = "md",
  className,
}: UserAvatarProps) {
  const src = getAvatarUrl(avatarUrl, name);

  return (
    <img
      src={src}
      alt={name}
      className={cn(
        "rounded-full bg-muted",
        sizeMap[size],
        className,
      )}
    />
  );
}
