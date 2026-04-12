/**
 * Send a rich-text card message via Feishu (Lark) Incoming Webhook.
 *
 * Uses the "interactive" message type with a markdown element so that
 * the message renders nicely in the Feishu client.
 *
 * Silently skips sending when webhookUrl is empty / undefined.
 */
export async function sendFeishuMessage(
  webhookUrl: string | undefined | null,
  title: string,
  content: string,
): Promise<boolean> {
  if (!webhookUrl) {
    console.warn("Feishu webhook URL is empty — skipping notification.");
    return false;
  }

  const payload = {
    msg_type: "interactive",
    card: {
      header: {
        title: {
          tag: "plain_text",
          content: title,
        },
      },
      elements: [
        {
          tag: "markdown",
          content,
        },
      ],
    },
  };

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(
        `Feishu webhook returned ${response.status}: ${body}`,
      );
      return false;
    }

    return true;
  } catch (err) {
    console.error("Failed to send Feishu message:", err);
    return false;
  }
}
