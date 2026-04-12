import Link from "next/link";
import { logoutAction } from "@/actions/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function NavHeader({
  userName,
  userId,
}: {
  userName: string;
  userId: string;
}) {
  const initials = userName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="flex h-14 items-center justify-end border-b border-border-gray bg-white px-6">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-light-gray">
          <Avatar className="h-7 w-7">
            <AvatarFallback className="bg-charcoal text-xs text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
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
