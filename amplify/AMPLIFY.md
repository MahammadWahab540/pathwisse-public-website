# Pathwisse Amplify Gen 2 Setup & Migration Guide

This folder defines Pathwisse's temporary **Amplify Gen 2** content backend (`auth`, `data` on AppSync + DynamoDB, and `storage` on S3) for:
- `CareerPath`
- `Skill`
- `Resource`
- `BlogPost`

Each model includes SEO fields (`metaTitle`, `metaDescription`, `keywords`, `canonicalUrl`, `ogImage`, `schemaJson`), publishing state (`draft | review | published`), and `authorType` (`human | agent`).

## 1. Local Sandbox / Deployment
```bash
npm install --save-dev @aws-amplify/backend @aws-amplify/backend-cli typescript
npm install aws-amplify
npx ampx sandbox
```
In AWS Amplify Console, connect this repository using `amplify.yml` at the repo root and set:
- `AMPLIFY_DATA_URL` — AppSync GraphQL endpoint from `amplify_outputs.json`
- `AMPLIFY_API_KEY` — Public read API key from `amplify_outputs.json`
- `AMPLIFY_WEBHOOK_URL` — Optional Amplify Hosting incoming webhook to rebuild `dist/` + `sitemap.xml` when content is published

## 2. How AI Agents Write Content
1. Authenticate an agent user belonging to the Cognito `agents` group (or promote a user to `admins` for publish/delete rights).
2. Create or update `BlogPost`, `Skill`, `CareerPath`, or `Resource` items with `authorType: 'agent'` and `status: 'draft'` (or `'review'`).
3. Upload cover/OG images to S3 prefixes `blog/*`, `resources/*`, or `og/*`.
4. After approval, set `status: 'published'` and `publishedAt`, then call the Amplify Hosting webhook so static SEO pages rebuild automatically.

## 3. Future Migration to PostgreSQL / AWS RDS
Because every model uses clean `slug`-keyed fields mirroring `db/0002_aws_postgres.sql`:
1. Export all `CareerPath`, `Skill`, `Resource`, and `BlogPost` items as JSON from AppSync.
2. Transform and upsert them into `pw_public_roles`, `pw_public_skills`, `pw_public_experiences`, and `pw_public_content`.
3. Set `DATABASE_URL` and unset `AMPLIFY_DATA_URL` / `AMPLIFY_API_KEY` — `src/service.mjs` automatically switches back to PostgreSQL with zero UI changes.
