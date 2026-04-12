import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { setConfig, generateShareToken, revokeShareToken } from "@/actions/settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default async function AdminSettingsPage() {
  await requireAdmin();

  const [webhookConfig, dayConfig, shareTokens] = await Promise.all([
    prisma.systemConfig.findUnique({ where: { key: "feishu_webhook" } }),
    prisma.systemConfig.findUnique({ where: { key: "meeting_day" } }),
    prisma.shareToken.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  async function saveWebhook(formData: FormData) {
    "use server";
    const value = formData.get("webhook") as string;
    await setConfig("feishu_webhook", value || "");
  }

  async function saveMeetingDay(formData: FormData) {
    "use server";
    const value = formData.get("day") as string;
    await setConfig("meeting_day", value);
  }

  return (
    <div className="space-y-6">
      <h1 className="font-cal text-3xl font-bold">系统设置</h1>

      {/* 飞书 Webhook */}
      <Card>
        <CardHeader>
          <CardTitle>飞书 Webhook</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveWebhook} className="flex items-end gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="webhook">Webhook URL</Label>
              <Input
                id="webhook"
                name="webhook"
                placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
                defaultValue={webhookConfig?.value ?? ""}
              />
            </div>
            <Button type="submit">保存</Button>
          </form>
        </CardContent>
      </Card>

      {/* 组会时间 */}
      <Card>
        <CardHeader>
          <CardTitle>组会时间</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveMeetingDay} className="flex items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="day">每周几</Label>
              <select
                id="day"
                name="day"
                defaultValue={dayConfig?.value ?? "5"}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {weekdays.map((label, i) => (
                  <option key={i} value={String(i)}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">保存</Button>
          </form>
        </CardContent>
      </Card>

      {/* 访客链接 */}
      <Card>
        <CardHeader>
          <CardTitle>访客链接</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form action={async () => { "use server"; await generateShareToken(); }}>
            <Button type="submit">生成新链接</Button>
          </form>

          {shareTokens.length > 0 && (
            <div className="space-y-2">
              {shareTokens.map((st) => (
                <div key={st.id} className="flex items-center justify-between rounded-md border px-3 py-2">
                  <div className="flex items-center gap-2">
                    <code className="text-sm">/share/{st.token}</code>
                    <Badge variant={st.isActive ? "default" : "outline"}>
                      {st.isActive ? "有效" : "已废弃"}
                    </Badge>
                  </div>
                  {st.isActive && (
                    <form action={async () => { "use server"; await revokeShareToken(st.id); }}>
                      <Button variant="outline" size="sm" type="submit">
                        废弃
                      </Button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
