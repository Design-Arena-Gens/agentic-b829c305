import { env } from "./env";
import type { PlatformKey, PlatformPayload, PublishResult } from "./types";
import { TwitterApi } from "twitter-api-v2";

async function publishToTwitter(payload: PlatformPayload): Promise<PublishResult> {
  const {
    TWITTER_APP_KEY,
    TWITTER_APP_SECRET,
    TWITTER_ACCESS_TOKEN,
    TWITTER_ACCESS_SECRET
  } = env;

  if (!TWITTER_APP_KEY || !TWITTER_APP_SECRET || !TWITTER_ACCESS_TOKEN || !TWITTER_ACCESS_SECRET) {
    return {
      platform: "twitter",
      success: false,
      error:
        "Missing Twitter credentials. Provide TWITTER_APP_KEY, TWITTER_APP_SECRET, TWITTER_ACCESS_TOKEN, TWITTER_ACCESS_SECRET."
    };
  }

  try {
    const client = new TwitterApi({
      appKey: TWITTER_APP_KEY,
      appSecret: TWITTER_APP_SECRET,
      accessToken: TWITTER_ACCESS_TOKEN,
      accessSecret: TWITTER_ACCESS_SECRET
    });

    const response = await client.v2.tweet({
      text: payload.text
    });

    return {
      platform: "twitter",
      success: true,
      externalId: response.data.id
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return {
      platform: "twitter",
      success: false,
      error: message
    };
  }
}

async function publishToLinkedIn(payload: PlatformPayload): Promise<PublishResult> {
  const { LINKEDIN_ACCESS_TOKEN, LINKEDIN_PERSON_URN } = env;

  if (!LINKEDIN_ACCESS_TOKEN || !LINKEDIN_PERSON_URN) {
    return {
      platform: "linkedin",
      success: false,
      error: "Missing LinkedIn credentials. Provide LINKEDIN_ACCESS_TOKEN and LINKEDIN_PERSON_URN."
    };
  }

  try {
    const body = {
      author: LINKEDIN_PERSON_URN,
      lifecycleState: "PUBLISHED",
      specificContent: {
        "com.linkedin.ugc.ShareContent": {
          shareCommentary: {
            text: payload.text
          },
          shareMediaCategory: payload.imageUrl ? "IMAGE" : "ARTICLE",
          media: [
            {
              status: "READY",
              description: {
                text: payload.text
              },
              originalUrl: payload.link,
              title: {
                text: payload.text.slice(0, 70)
              }
            }
          ]
        }
      },
      visibility: {
        "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
      }
    };

    const response = await fetch("https://api.linkedin.com/v2/ugcPosts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LINKEDIN_ACCESS_TOKEN}`,
        "X-Restli-Protocol-Version": "2.0.0"
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`LinkedIn API error: ${errorText}`);
    }

    const data = (await response.json()) as { id?: string };

    return {
      platform: "linkedin",
      success: true,
      externalId: data.id
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return {
      platform: "linkedin",
      success: false,
      error: message
    };
  }
}

async function publishToFacebook(payload: PlatformPayload): Promise<PublishResult> {
  const { FACEBOOK_ACCESS_TOKEN, FACEBOOK_PAGE_ID } = env;

  if (!FACEBOOK_ACCESS_TOKEN || !FACEBOOK_PAGE_ID) {
    return {
      platform: "facebook",
      success: false,
      error: "Missing Facebook credentials. Provide FACEBOOK_PAGE_ID and FACEBOOK_ACCESS_TOKEN."
    };
  }

  try {
    const params = new URLSearchParams({
      message: payload.text
    });
    if (payload.link) {
      params.append("link", payload.link);
    }

    const response = await fetch(
      `https://graph.facebook.com/v19.0/${FACEBOOK_PAGE_ID}/feed?${params.toString()}&access_token=${FACEBOOK_ACCESS_TOKEN}`,
      {
        method: "POST"
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Facebook API error: ${errorText}`);
    }

    const data = (await response.json()) as { id?: string };

    return {
      platform: "facebook",
      success: true,
      externalId: data.id
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return {
      platform: "facebook",
      success: false,
      error: message
    };
  }
}

const publisherMap: Record<PlatformKey, (payload: PlatformPayload) => Promise<PublishResult>> = {
  twitter: publishToTwitter,
  linkedin: publishToLinkedIn,
  facebook: publishToFacebook
};

export async function publishToPlatform(payload: PlatformPayload): Promise<PublishResult> {
  return publisherMap[payload.platform](payload);
}
