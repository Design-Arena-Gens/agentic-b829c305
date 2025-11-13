# Bloge Social Publisher

Bloge orchestrates automatic social publishing for every blog post you ship. Craft tailored copy per channel, optionally schedule releases, and push to all connected social accounts from a single dashboard.

## Features

- Centralized composer for blog metadata and channel-specific messaging
- Auto-generated starter copy for X (Twitter), LinkedIn, and Facebook
- Per-channel scheduling powered by optional Upstash QStash integration
- Live status feed showing post, schedule, or error details
- Real-time previews that mirror each platform’s style guidelines

## Tech Stack

- Next.js 14 (App Router) + React 18
- Tailwind CSS for styling
- TanStack Query for API orchestration
- Twitter API v2 SDK plus native fetch clients for LinkedIn & Facebook
- Optional QStash scheduling hook

## Getting Started

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` to access the dashboard.

## Required Environment Variables

Create an `.env.local` file and supply credentials for each platform you intend to automate.

```bash
TWITTER_APP_KEY=
TWITTER_APP_SECRET=
TWITTER_ACCESS_TOKEN=
TWITTER_ACCESS_SECRET=

LINKEDIN_ACCESS_TOKEN=
LINKEDIN_PERSON_URN=urn:li:person:...

FACEBOOK_ACCESS_TOKEN=
FACEBOOK_PAGE_ID=

# Optional scheduling support
APP_BASE_URL=https://agentic-b829c305.vercel.app
QSTASH_TOKEN=
QSTASH_URL=https://qstash.upstash.io # defaults to public endpoint
```

- Leave a variable blank to disable posting for that network. The API will return a descriptive error for missing credentials.
- `APP_BASE_URL` should match the deployed hostname so QStash can invoke the publish API.

## Deployment

```bash
npm run build
npm run start
```

To deploy on Vercel:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-b829c305
```

After deployment, verify the production edge:

```bash
curl https://agentic-b829c305.vercel.app
```

If the verification fails, retry the cURL check up to three times, waiting 5–10 seconds between attempts for DNS propagation.

## API Contract

- `POST /api/publish`
  - Body: `{ title, summary, canonicalUrl, heroImage?, tags[], platforms[] }`
  - Each platform payload accepts `{ platform, text, link?, imageUrl?, scheduledAt? }`
  - Returns `{ results: PublishResult[] }`, exposing success state, external IDs, or error messages.
  - When `scheduledAt` is in the future and QStash credentials are set, the request is queued for deferred execution; otherwise it posts immediately.

## Development Scripts

- `npm run lint` – static analysis
- `npm run typecheck` – TypeScript validation
- `npm run build` – production build

## Notes

- Facebook and LinkedIn APIs require approved apps and appropriate scopes (e.g., `w_member_social` for LinkedIn, `pages_manage_posts` for Facebook).
- Twitter/X credential pairs must belong to the account you’re posting on behalf of.
- Scheduling relies on Upstash QStash; without it, scheduled posts return an actionable error while immediate publishing remains unaffected.
