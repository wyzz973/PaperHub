import cron from "node-cron";
import { PrismaClient } from "@/generated/prisma";

const prisma = new PrismaClient();

interface FeishuMessage {
  msg_type: "interactive";
  card: {
    header: { title: { tag: string; content: string }; template: string };
    elements: Array<{ tag: string; text?: { tag: string; content: string } }>;
  };
}

async function getFeishuWebhookUrl(): Promise<string | null> {
  const config = await prisma.systemConfig.findUnique({
    where: { key: "feishu_webhook_url" },
  });
  return config?.value || process.env.FEISHU_WEBHOOK_URL || null;
}

async function sendFeishuNotification(
  webhookUrl: string,
  title: string,
  content: string,
  template: string = "orange"
): Promise<void> {
  const message: FeishuMessage = {
    msg_type: "interactive",
    card: {
      header: {
        title: { tag: "plain_text", content: title },
        template,
      },
      elements: [
        {
          tag: "div",
          text: { tag: "lark_md", content },
        },
      ],
    },
  };

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });
    if (!res.ok) {
      console.error(`[cron] Feishu webhook failed: ${res.status} ${res.statusText}`);
    } else {
      console.log(`[cron] Feishu notification sent: ${title}`);
    }
  } catch (err) {
    console.error("[cron] Failed to send Feishu notification:", err);
  }
}

async function checkAndNotify(): Promise<void> {
  console.log(`[cron] Running reminder check at ${new Date().toISOString()}`);

  const webhookUrl = await getFeishuWebhookUrl();
  if (!webhookUrl) {
    console.log("[cron] No feishu_webhook_url configured, skipping notification");
    return;
  }

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const in2h = new Date(now.getTime() + 2 * 60 * 60 * 1000);

  // Find upcoming sessions within 24 hours
  const upcomingSessions = await prisma.session.findMany({
    where: {
      status: "SCHEDULED",
      date: {
        gte: now,
        lte: in24h,
      },
    },
    include: {
      presentations: {
        include: {
          presenter: true,
          paper: true,
        },
      },
    },
  });

  if (upcomingSessions.length === 0) {
    console.log("[cron] No upcoming sessions within 24h");
    return;
  }

  for (const session of upcomingSessions) {
    // Find presenters who haven't uploaded PPT
    const unprepared = session.presentations.filter((p) => !p.pptPath);

    if (unprepared.length === 0) continue;

    const isUrgent = session.date <= in2h;
    const sessionDate = session.date.toLocaleDateString("zh-CN", {
      month: "long",
      day: "numeric",
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
    });

    const names = unprepared
      .map((p) => `**${p.presenter.name}**`)
      .join("、");

    const paperInfo = unprepared
      .map((p) => {
        const paperTitle = p.paper?.title || "（未选择论文）";
        return `- ${p.presenter.name}：${paperTitle}`;
      })
      .join("\n");

    if (isUrgent) {
      // Urgent reminder - within 2 hours
      await sendFeishuNotification(
        webhookUrl,
        "🚨 紧急提醒：组会即将开始！",
        [
          `组会时间：**${sessionDate}**`,
          "",
          `以下同学尚未上传 PPT：`,
          paperInfo,
          "",
          `⏰ 距离组会不到 2 小时，请尽快准备！`,
        ].join("\n"),
        "red"
      );
    } else {
      // Regular reminder - within 24 hours
      await sendFeishuNotification(
        webhookUrl,
        "📋 组会提醒：请准备汇报材料",
        [
          `组会时间：**${sessionDate}**`,
          "",
          `以下同学尚未上传 PPT：`,
          paperInfo,
          "",
          `请在组会前完成 PPT 上传。`,
        ].join("\n"),
        "orange"
      );
    }
  }
}

// Run every hour
cron.schedule("0 * * * *", () => {
  checkAndNotify().catch((err) => {
    console.error("[cron] Reminder check failed:", err);
  });
});

console.log("[cron] Cron service started - checking reminders every hour");

// Run once on startup
checkAndNotify().catch((err) => {
  console.error("[cron] Initial reminder check failed:", err);
});
