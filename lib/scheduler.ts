import { Client } from "@upstash/qstash";
import { env } from "./env";
import type { PlatformPayload, PublishRequest, PublishResult } from "./types";

const baseUrl =
  env.APP_BASE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

const qstash =
  env.QSTASH_TOKEN !== undefined
    ? new Client({
        token: env.QSTASH_TOKEN,
        baseUrl: env.QSTASH_URL
      })
    : null;

export async function schedulePlatformPublish(
  request: PublishRequest,
  payload: PlatformPayload
): Promise<PublishResult> {
  if (!payload.scheduledAt) {
    return {
      platform: payload.platform,
      success: false,
      error: "No schedule defined."
    };
  }

  if (!qstash) {
    return {
      platform: payload.platform,
      success: false,
      error:
        "Scheduling requires QStash. Provide QSTASH_TOKEN, and optionally QSTASH_URL + APP_BASE_URL."
    };
  }

  const scheduledFor = new Date(payload.scheduledAt);

  if (Number.isNaN(scheduledFor.getTime())) {
    return {
      platform: payload.platform,
      success: false,
      error: `Invalid scheduledAt value: ${payload.scheduledAt}`
    };
  }

  try {
    const response = await qstash.publishJSON({
      url: `${baseUrl}/api/publish`,
      body: {
        ...request,
        platforms: [payload],
        meta: {
          scheduled: true
        }
      },
      notBefore: Math.floor(scheduledFor.getTime() / 1000)
    });

    const externalId = Array.isArray(response)
      ? response[0]?.messageId
      : "messageId" in response
      ? response.messageId
      : undefined;

    return {
      platform: payload.platform,
      success: true,
      externalId
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return {
      platform: payload.platform,
      success: false,
      error: message
    };
  }
}
