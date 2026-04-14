import Link from "next/link";
import { logoutAction } from "@/actions/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";

export function NavHeader({
  userName,
  userId,
  avatarUrl,
}: {
  userName: string;
  userId: string;
  avatarUrl?: string | null;
}) {
  return (
    <header className="flex h-14 items-center justify-end border-b border-border-gray bg-white px-6">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-light-gray">
          <UserAvatar name={userName} avatarUrl={avatarUrl} size="sm" />
          <span className="text-charcoal">{userName}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>
            <Link href={`/members/${userId}`} className="w-full">
              个人档案
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <form action={logoutAction} className="w-full">
              <button type="submit" className="w-full text-left">
                退出登录
              </button>
            </form>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
