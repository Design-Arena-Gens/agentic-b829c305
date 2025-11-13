import type { PlatformKey, PlatformPayload } from "./types";

interface GenerateInput {
  title: string;
  summary: string;
  canonicalUrl: string;
  tags: string[];
}

const platformTemplates: Record<PlatformKey, (input: GenerateInput) => string> = {
  twitter: ({ title, summary, canonicalUrl, tags }) => {
    const tagText = tags
      .slice(0, 3)
      .map((tag) => `#${tag.replace(/\s+/g, "")}`)
      .join(" ");
    const truncatedSummary = summary.length > 180 ? `${summary.slice(0, 177)}...` : summary;
    return `${title}\n\n${truncatedSummary}\n\n${canonicalUrl}${tagText ? `\n${tagText}` : ""}`;
  },
  linkedin: ({ title, summary, canonicalUrl, tags }) => {
    const tagText = tags
      .slice(0, 5)
      .map((tag) => `#${tag.replace(/\s+/g, "")}`)
      .join(" ");
    return `${title}\n\n${summary}\n\nRead the full blog: ${canonicalUrl}${
      tagText ? `\n\n${tagText}` : ""
    }`;
  },
  facebook: ({ title, summary, canonicalUrl }) => {
    return `🚀 ${title}\n\n${summary}\n\nContinue reading: ${canonicalUrl}`;
  }
};

export function buildDefaultPayloads(input: GenerateInput, image?: string): PlatformPayload[] {
  return (Object.keys(platformTemplates) as PlatformKey[]).map((key) => ({
    platform: key,
    text: platformTemplates[key](input),
    link: input.canonicalUrl,
    imageUrl: image,
    tags: input.tags
  }));
}
