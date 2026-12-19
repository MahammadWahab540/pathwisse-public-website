# Pathwisse Amplify Content MCP Server

Zero-dependency stdio MCP server at `scripts/amplify-content-mcp.mjs` for connecting AI agents to your live **Amplify Gen 2** backend (`BlogPost`, `Skill`, `CareerPath`, `Resource`).

## Available Tools
- `list_blog_posts` — list blog posts (optionally filtered by `status` and `limit`)
- `create_blog_post` — create an SEO-friendly blog post (defaults to `status: "draft"`, `authorType: "agent"`)
- `update_blog_post` — update an existing blog post by `id`
- `publish_blog_post` — mark a blog post `status: "published"` with `publishedAt`
- `create_skill` — create an SEO-ready `Skill`
- `create_career_path` — create an SEO-ready `CareerPath`
- `create_resource` — create an SEO-ready `Resource`
- `trigger_site_rebuild` — POST to `AMPLIFY_WEBHOOK_URL` to rebuild static SEO pages & `sitemap.xml`

## MCP Client Configuration
Add this entry to your MCP client config (Antigravity, Claude Desktop, Cursor, etc.):

```json
{
  "mcpServers": {
    "pathwisse-content": {
      "command": "node",
      "args": [
        "C:/Users/NxtWave/Downloads/pathwisse-website/pathwisse-website/scripts/amplify-content-mcp.mjs"
      ],
      "env": {
        "AMPLIFY_DATA_URL": "https://noqgtoenajddflgwdqsqekslt4.appsync-api.ap-southeast-2.amazonaws.com/graphql",
        "AMPLIFY_API_KEY": "da2-uj26mkh4djfgvoxkoy2kgwc7wa",
        "AMPLIFY_AGENT_TOKEN": "<COGNITO_ID_TOKEN_FOR_AGENT_OR_ADMIN_USER>",
        "AMPLIFY_WEBHOOK_URL": "<OPTIONAL_AMPLIFY_HOSTING_WEBHOOK_URL>"
      }
    }
  }
}
```

## Notes
- `AMPLIFY_API_KEY` is read-only (`list_blog_posts`).
- Write mutations require `AMPLIFY_AGENT_TOKEN` (a Cognito ID token from a user in the `agents` or `admins` group of User Pool `ap-southeast-2_GKwvTA8Ir`).
- Run locally via `npm run mcp`.
