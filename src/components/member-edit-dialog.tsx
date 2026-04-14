"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import { updateMember } from "@/actions/members";

interface MemberEditDialogProps {
  member: {
    id: string;
    name: string;
    nickname: string | null;
    email: string;
    role: string;
  };
  isAdmin: boolean;
}

export function MemberEditButton({ member, isAdmin }: MemberEditDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(member.name);
  const [nickname, setNickname] = useState(member.nickname ?? "");
  const [email, setEmail] = useState(member.email);
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(member.role);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    setSaving(true);
    setError("");
    try {
      const data: Record<string, string> = {};
      if (name.trim() !== member.name) data.name = name.trim();
      if (nickname.trim() !== (member.nickname ?? "")) data.nickname = nickname.trim();
      if (email.trim() !== member.email) data.email = email.trim();
      if (password.trim()) data.password = password.trim();
      if (isAdmin && role !== member.role) data.role = role;

      if (Object.keys(data).length === 0) {
        setOpen(false);
        return;
      }

      const result = await updateMember(member.id, data);
      if (!result.success) {
        setError(result.error || "保存失败");
        return;
      }
      setOpen(false);
      setPassword("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Pencil className="size-3.5" />
        编辑
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>编辑成员资料</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>姓名</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>昵称</Label>
              <Input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="选填，用于显示"
              />
            </div>
            <div className="space-y-1.5">
              <Label>邮箱</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>新密码</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="留空则不修改"
                autoComplete="new-password"
              />
            </div>
            {isAdmin && (
              <div className="space-y-1.5">
                <Label>角色</Label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="MEMBER">成员</option>
                  <option value="ADMIN">管理员</option>
                </select>
              </div>
            )}
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSave}
              disabled={saving || !name.trim() || !email.trim()}
            >
              {saving ? "保存中..." : "保存"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
