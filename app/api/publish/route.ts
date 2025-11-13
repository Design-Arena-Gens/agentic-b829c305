import { NextResponse } from "next/server";
import { z } from "zod";
import type { PublishRequest } from "@/lib/types";
import { publishToPlatform } from "@/lib/platformClients";
import { schedulePlatformPublish } from "@/lib/scheduler";

const platformSchema = z.object({
  platform: z.enum(["twitter", "linkedin", "facebook"]),
  text: z.string().min(1, "Post text is required"),
  link: z.string().url().optional(),
  imageUrl: z.string().url().optional(),
  tags: z.array(z.string()).max(8).optional(),
  scheduledAt: z.string().datetime().optional()
});

const publishSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  canonicalUrl: z.string().url(),
  heroImage: z.string().url().optional(),
  tags: z.array(z.string()).max(12),
  platforms: z.array(platformSchema).min(1),
  meta: z.record(z.unknown()).optional()
});

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = publishSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid payload",
          details: parsed.error.flatten()
        },
        { status: 400 }
      );
    }

    const data: PublishRequest = parsed.data;
    const now = Date.now();
    const isScheduledReplay = data.meta && data.meta["scheduled"] === true;

    const results = await Promise.all(
      data.platforms.map(async (platformPayload) => {
        const scheduleTime = platformPayload.scheduledAt
          ? new Date(platformPayload.scheduledAt).getTime()
          : null;

        if (scheduleTime && scheduleTime > now && !isScheduledReplay) {
          return schedulePlatformPublish(data, platformPayload);
        }

        return publishToPlatform(platformPayload);
      })
    );

    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
