import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, handleRpcMessage } from '../scripts/amplify-content-mcp.mjs';

const ENV = {
  AMPLIFY_DATA_URL: 'https://abc.appsync-api.ap-southeast-2.amazonaws.com/graphql',
  AMPLIFY_API_KEY: 'da2-public-key',
  AMPLIFY_AGENT_TOKEN: 'cognito-id-token-123',
};

test('MCP initialize and tools/list expose content tools', async () => {
  const init = await handleRpcMessage({ jsonrpc: '2.0', id: 1, method: 'initialize' });
  assert.equal(init.result.serverInfo.name, 'pathwisse-amplify-content-mcp');

  const list = await handleRpcMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const names = list.result.tools.map((t) => t.name);
  assert.equal(list.result.tools.length, TOOLS.length);
  for (const expected of [
    'list_blog_posts',
    'create_blog_post',
    'update_blog_post',
    'publish_blog_post',
    'create_skill',
    'create_career_path',
    'create_resource',
    'trigger_site_rebuild',
  ]) {
    assert.ok(names.includes(expected), `missing tool ${expected}`);
  }
});

test('list_blog_posts uses public API key when token absent', async () => {
  let seenHeaders;
  const res = await handleRpcMessage(
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_blog_posts', arguments: { status: 'published', limit: 10 } } },
    {
      env: { AMPLIFY_DATA_URL: ENV.AMPLIFY_DATA_URL, AMPLIFY_API_KEY: ENV.AMPLIFY_API_KEY },
      fetchImpl: async (_url, init) => {
        seenHeaders = init.headers;
        return Response.json({ data: { listBlogPosts: { items: [{ id: '1', slug: 'post-one' }] } } });
      },
    },
  );
  assert.equal(res.result.isError, undefined);
  assert.equal(seenHeaders['x-api-key'], ENV.AMPLIFY_API_KEY);
  assert.deepEqual(JSON.parse(res.result.content[0].text), [{ id: '1', slug: 'post-one' }]);
});

test('create_blog_post refuses writes without AMPLIFY_AGENT_TOKEN', async () => {
  const res = await handleRpcMessage(
    {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'create_blog_post',
        arguments: { slug: 'seo-post', category: 'Engineering', title: 'SEO Post', description: 'Summary.' },
      },
    },
    { env: { AMPLIFY_DATA_URL: ENV.AMPLIFY_DATA_URL, AMPLIFY_API_KEY: ENV.AMPLIFY_API_KEY } },
  );
  assert.equal(res.result.isError, true);
  assert.match(res.result.content[0].text, /AMPLIFY_AGENT_TOKEN/);
});

test('create_blog_post defaults to draft/agent and sends Bearer token', async () => {
  let seenAuth;
  let seenVars;
  const res = await handleRpcMessage(
    {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: {
        name: 'create_blog_post',
        arguments: {
          slug: 'idempotent-webhooks',
          category: 'Engineering',
          title: 'Idempotent Webhooks',
          description: 'How to handle retries safely.',
          metaTitle: 'Idempotent Webhooks | Pathwisse',
          keywords: ['webhooks', 'idempotency'],
        },
      },
    },
    {
      env: ENV,
      fetchImpl: async (_url, init) => {
        seenAuth = init.headers.Authorization;
        seenVars = JSON.parse(init.body).variables;
        return Response.json({ data: { createBlogPost: { id: 'bp-1', ...seenVars.input } } });
      },
    },
  );
  assert.equal(res.result.isError, undefined);
  assert.equal(seenAuth, `Bearer ${ENV.AMPLIFY_AGENT_TOKEN}`);
  assert.equal(seenVars.input.status, 'draft');
  assert.equal(seenVars.input.authorType, 'agent');
  assert.deepEqual(seenVars.input.keywords, ['webhooks', 'idempotency']);
});

test('publish_blog_post sets status=published and publishedAt', async () => {
  let seenVars;
  const res = await handleRpcMessage(
    { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'publish_blog_post', arguments: { id: 'bp-1' } } },
    {
      env: ENV,
      fetchImpl: async (_url, init) => {
        seenVars = JSON.parse(init.body).variables;
        return Response.json({ data: { updateBlogPost: seenVars.input } });
      },
    },
  );
  assert.equal(res.result.isError, undefined);
  assert.equal(seenVars.input.status, 'published');
  assert.ok(seenVars.input.publishedAt);
});

test('trigger_site_rebuild posts to AMPLIFY_WEBHOOK_URL', async () => {
  const res = await handleRpcMessage(
    { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'trigger_site_rebuild', arguments: {} } },
    {
      env: { ...ENV, AMPLIFY_WEBHOOK_URL: 'https://webhooks.amplify.ap-southeast-2.amazonaws.com/hook?id=1' },
      fetchImpl: async () => new Response(null, { status: 200 }),
    },
  );
  assert.equal(res.result.isError, undefined);
  assert.deepEqual(JSON.parse(res.result.content[0].text), { triggered: true, status: 200 });
});
