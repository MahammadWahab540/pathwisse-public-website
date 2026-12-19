#!/usr/bin/env node
/**
 * Zero-dependency stdio MCP (Model Context Protocol) server for Pathwisse's
 * AWS Amplify Gen 2 content backend (BlogPost, Skill, CareerPath, Resource).
 *
 * Environment variables:
 *   AMPLIFY_DATA_URL     AppSync GraphQL endpoint (required)
 *   AMPLIFY_API_KEY      Public read API key (for list_* tools)
 *   AMPLIFY_AGENT_TOKEN  Cognito ID token for a user in `agents` or `admins` (required for writes)
 *   AMPLIFY_WEBHOOK_URL  Optional Amplify Hosting incoming webhook (for trigger_site_rebuild)
 */

import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { triggerAmplifyRebuild } from '../src/amplify-client.mjs';

const SERVER_INFO = {
  name: 'pathwisse-amplify-content-mcp',
  version: '1.0.0',
};

const PROTOCOL_VERSION = '2024-11-05';

const SEO_PROPERTIES = {
  status: {
    type: 'string',
    enum: ['draft', 'review', 'published'],
    description: 'Workflow status. Defaults to "draft" on create.',
  },
  metaTitle: { type: 'string', description: 'SEO <title> (recommended 50–60 chars).' },
  metaDescription: { type: 'string', description: 'SEO meta description (recommended 140–160 chars).' },
  keywords: {
    type: 'array',
    items: { type: 'string' },
    description: 'Target SEO keywords.',
  },
  canonicalUrl: { type: 'string', description: 'Canonical URL, e.g. https://pathwisse.com/blog/...' },
  ogImage: { type: 'string', description: 'Open Graph image URL.' },
  schemaJson: { type: 'string', description: 'Optional JSON-LD string for structured data.' },
  publishedAt: { type: 'string', description: 'ISO-8601 timestamp when published.' },
};

export const TOOLS = [
  {
    name: 'list_blog_posts',
    description: 'List BlogPost records from Amplify Gen 2 Data (AppSync + DynamoDB).',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['draft', 'review', 'published'] },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 25 },
      },
    },
  },
  {
    name: 'create_blog_post',
    description: 'Create an SEO-friendly BlogPost in Amplify Gen 2 Data. Defaults to status="draft" and authorType="agent". Requires AMPLIFY_AGENT_TOKEN.',
    inputSchema: {
      type: 'object',
      required: ['slug', 'category', 'title', 'description'],
      properties: {
        slug: { type: 'string', description: 'URL slug (lowercase kebab-case).' },
        category: { type: 'string', description: 'e.g. Engineering, System Design, Careers, Learning.' },
        title: { type: 'string' },
        description: { type: 'string' },
        bodyMarkdown: { type: 'string', description: 'Full article content in Markdown.' },
        readTime: { type: 'string', description: 'e.g. "6 min read".' },
        featured: { type: 'boolean' },
        coverImage: { type: 'string' },
        ...SEO_PROPERTIES,
      },
    },
  },
  {
    name: 'update_blog_post',
    description: 'Update fields on an existing BlogPost by id. Requires AMPLIFY_AGENT_TOKEN.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Amplify record ID of the BlogPost.' },
        slug: { type: 'string' },
        category: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        bodyMarkdown: { type: 'string' },
        readTime: { type: 'string' },
        featured: { type: 'boolean' },
        coverImage: { type: 'string' },
        ...SEO_PROPERTIES,
      },
    },
  },
  {
    name: 'publish_blog_post',
    description: 'Publish an existing BlogPost by setting status="published" and publishedAt to now. Requires AMPLIFY_AGENT_TOKEN.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Amplify record ID of the BlogPost.' },
      },
    },
  },
  {
    name: 'create_skill',
    description: 'Create an SEO-ready Skill record in Amplify Gen 2 Data. Requires AMPLIFY_AGENT_TOKEN.',
    inputSchema: {
      type: 'object',
      required: ['slug', 'title', 'category', 'description'],
      properties: {
        slug: { type: 'string' },
        title: { type: 'string' },
        category: { type: 'string' },
        description: { type: 'string' },
        careerPathSlugs: { type: 'array', items: { type: 'string' } },
        checklistJson: { type: 'string' },
        ...SEO_PROPERTIES,
      },
    },
  },
  {
    name: 'create_career_path',
    description: 'Create an SEO-ready CareerPath record in Amplify Gen 2 Data. Requires AMPLIFY_AGENT_TOKEN.',
    inputSchema: {
      type: 'object',
      required: ['slug', 'title', 'domain', 'description'],
      properties: {
        slug: { type: 'string' },
        title: { type: 'string' },
        domain: { type: 'string' },
        family: { type: 'string' },
        description: { type: 'string' },
        roadmapJson: { type: 'string' },
        ...SEO_PROPERTIES,
      },
    },
  },
  {
    name: 'create_resource',
    description: 'Create an SEO-ready Resource record in Amplify Gen 2 Data. Requires AMPLIFY_AGENT_TOKEN.',
    inputSchema: {
      type: 'object',
      required: ['slug', 'category', 'title', 'summary'],
      properties: {
        slug: { type: 'string' },
        category: { type: 'string' },
        title: { type: 'string' },
        summary: { type: 'string' },
        bodyMarkdown: { type: 'string' },
        readTime: { type: 'string' },
        coverImage: { type: 'string' },
        ...SEO_PROPERTIES,
      },
    },
  },
  {
    name: 'trigger_site_rebuild',
    description: 'Trigger the Amplify Hosting incoming webhook (AMPLIFY_WEBHOOK_URL) to rebuild static SEO pages and sitemap.xml.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

async function executeGraphQL(query, variables, { requireWrite = false, env = process.env, fetchImpl = globalThis.fetch }) {
  const url = env?.AMPLIFY_DATA_URL?.trim();
  if (!url || !/^https:\/\//.test(url)) {
    throw new Error('AMPLIFY_DATA_URL is not configured or is not an HTTPS URL.');
  }

  const headers = { 'Content-Type': 'application/json' };
  const agentToken = env?.AMPLIFY_AGENT_TOKEN?.trim();
  const apiKey = env?.AMPLIFY_API_KEY?.trim();

  if (requireWrite) {
    if (!agentToken) {
      throw new Error(
        'AMPLIFY_AGENT_TOKEN is required for write mutations. Sign in a Cognito user in the `agents` or `admins` group and pass its ID token.'
      );
    }
    headers.Authorization = agentToken.startsWith('Bearer ') ? agentToken : `Bearer ${agentToken}`;
  } else if (agentToken) {
    headers.Authorization = agentToken.startsWith('Bearer ') ? agentToken : `Bearer ${agentToken}`;
  } else if (apiKey) {
    headers['x-api-key'] = apiKey;
  } else {
    throw new Error('Either AMPLIFY_API_KEY or AMPLIFY_AGENT_TOKEN is required to read from Amplify Data.');
  }

  const res = await fetchImpl(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10000),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(`AppSync HTTP ${res.status}: ${JSON.stringify(payload)}`);
  }
  if (payload?.errors?.length) {
    throw new Error(`GraphQL error: ${payload.errors.map((e) => e.message).join('; ')}`);
  }
  return payload?.data;
}

function cleanInput(obj, defaults = {}) {
  const out = { ...defaults };
  for (const [k, v] of Object.entries(obj || {})) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function asTextResult(value, isError = false) {
  return {
    content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

export async function callTool(name, args = {}, ctx = {}) {
  const env = ctx.env || process.env;
  const fetchImpl = ctx.fetchImpl || globalThis.fetch;

  switch (name) {
    case 'list_blog_posts': {
      const limit = Number.isInteger(args.limit) ? Math.max(1, Math.min(100, args.limit)) : 25;
      const filter = args.status ? { status: { eq: args.status } } : undefined;
      const query = `query ListBlogPosts($filter: ModelBlogPostFilterInput, $limit: Int) {
        listBlogPosts(filter: $filter, limit: $limit) {
          items { id slug category title description readTime featured status authorType metaTitle metaDescription keywords canonicalUrl ogImage publishedAt updatedAt }
        }
      }`;
      const data = await executeGraphQL(query, { filter, limit }, { requireWrite: false, env, fetchImpl });
      return asTextResult(data?.listBlogPosts?.items || []);
    }

    case 'create_blog_post': {
      const input = cleanInput(args, { status: 'draft', authorType: 'agent' });
      if (input.status === 'published' && !input.publishedAt) {
        input.publishedAt = new Date().toISOString();
      }
      const query = `mutation CreateBlogPost($input: CreateBlogPostInput!) {
        createBlogPost(input: $input) {
          id slug category title status authorType metaTitle metaDescription canonicalUrl publishedAt
        }
      }`;
      const data = await executeGraphQL(query, { input }, { requireWrite: true, env, fetchImpl });
      return asTextResult(data?.createBlogPost);
    }

    case 'update_blog_post': {
      const input = cleanInput(args);
      if (!input.id) throw new Error('id is required.');
      const query = `mutation UpdateBlogPost($input: UpdateBlogPostInput!) {
        updateBlogPost(input: $input) {
          id slug category title status authorType metaTitle metaDescription canonicalUrl publishedAt updatedAt
        }
      }`;
      const data = await executeGraphQL(query, { input }, { requireWrite: true, env, fetchImpl });
      return asTextResult(data?.updateBlogPost);
    }

    case 'publish_blog_post': {
      if (!args.id) throw new Error('id is required.');
      const input = {
        id: args.id,
        status: 'published',
        publishedAt: new Date().toISOString(),
      };
      const query = `mutation PublishBlogPost($input: UpdateBlogPostInput!) {
        updateBlogPost(input: $input) {
          id slug title status publishedAt
        }
      }`;
      const data = await executeGraphQL(query, { input }, { requireWrite: true, env, fetchImpl });
      return asTextResult(data?.updateBlogPost);
    }

    case 'create_skill': {
      const input = cleanInput(args, { status: 'draft', authorType: 'agent' });
      const query = `mutation CreateSkill($input: CreateSkillInput!) {
        createSkill(input: $input) {
          id slug title category status authorType metaTitle metaDescription
        }
      }`;
      const data = await executeGraphQL(query, { input }, { requireWrite: true, env, fetchImpl });
      return asTextResult(data?.createSkill);
    }

    case 'create_career_path': {
      const input = cleanInput(args, { status: 'draft', authorType: 'agent' });
      const query = `mutation CreateCareerPath($input: CreateCareerPathInput!) {
        createCareerPath(input: $input) {
          id slug title domain status authorType metaTitle metaDescription
        }
      }`;
      const data = await executeGraphQL(query, { input }, { requireWrite: true, env, fetchImpl });
      return asTextResult(data?.createCareerPath);
    }

    case 'create_resource': {
      const input = cleanInput(args, { status: 'draft', authorType: 'agent' });
      const query = `mutation CreateResource($input: CreateResourceInput!) {
        createResource(input: $input) {
          id slug category title status authorType metaTitle metaDescription
        }
      }`;
      const data = await executeGraphQL(query, { input }, { requireWrite: true, env, fetchImpl });
      return asTextResult(data?.createResource);
    }

    case 'trigger_site_rebuild': {
      const result = await triggerAmplifyRebuild(env, fetchImpl);
      return asTextResult(result);
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function handleRpcMessage(msg, ctx = {}) {
  const { id, method, params } = msg || {};

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (method === 'notifications/initialized') {
    return null;
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }

  if (method === 'tools/call') {
    try {
      const result = await callTool(params?.name, params?.arguments || {}, ctx);
      return { jsonrpc: '2.0', id, result };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: asTextResult(err instanceof Error ? err.message : String(err), true),
      };
    }
  }

  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

function startStdioServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let msg;
    try {
      msg = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n'
      );
      return;
    }
    const response = await handleRpcMessage(msg);
    if (response) {
      process.stdout.write(JSON.stringify(response) + '\n');
    }
  });
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  startStdioServer();
}
