import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAmplifyConfigured,
  buildAmplifyGraphQLRequest,
  fetchPublishedFromAmplify,
  triggerAmplifyRebuild,
} from '../src/amplify-client.mjs';
import { handle } from '../src/service.mjs';

const noopAsset = async () => new Response('asset');

test('isAmplifyConfigured validates HTTPS URL and API key', () => {
  assert.equal(isAmplifyConfigured({}), false);
  assert.equal(isAmplifyConfigured({ AMPLIFY_DATA_URL: 'http://insecure.example/graphql', AMPLIFY_API_KEY: 'k' }), false);
  assert.equal(isAmplifyConfigured({ AMPLIFY_DATA_URL: 'https://abc.appsync-api.ap-south-1.amazonaws.com/graphql', AMPLIFY_API_KEY: 'da2-key' }), true);
});

test('buildAmplifyGraphQLRequest sets x-api-key header and JSON body', () => {
  const req = buildAmplifyGraphQLRequest('query { listSkills { items { slug } } }', { limit: 10 }, {
    AMPLIFY_DATA_URL: 'https://abc.appsync-api.ap-south-1.amazonaws.com/graphql',
    AMPLIFY_API_KEY: 'da2-test-key',
  });
  assert.equal(req.url, 'https://abc.appsync-api.ap-south-1.amazonaws.com/graphql');
  assert.equal(req.init.method, 'POST');
  assert.equal(req.init.headers['x-api-key'], 'da2-test-key');
  assert.deepEqual(JSON.parse(req.init.body), {
    query: 'query { listSkills { items { slug } } }',
    variables: { limit: 10 },
  });
});

test('fetchPublishedFromAmplify returns null when unconfigured or upstream fails', async () => {
  assert.equal(await fetchPublishedFromAmplify('skills', {}), null);

  const env = {
    AMPLIFY_DATA_URL: 'https://abc.appsync-api.ap-south-1.amazonaws.com/graphql',
    AMPLIFY_API_KEY: 'da2-test-key',
  };
  const failFetch = async () => new Response('error', { status: 500 });
  assert.equal(await fetchPublishedFromAmplify('skills', env, { fetchImpl: failFetch }), null);

  const gqlErrorFetch = async () => Response.json({ errors: [{ message: 'Unauthorized' }] });
  assert.equal(await fetchPublishedFromAmplify('blog', env, { fetchImpl: gqlErrorFetch }), null);
});

test('fetchPublishedFromAmplify returns published items on success', async () => {
  const env = {
    AMPLIFY_DATA_URL: 'https://abc.appsync-api.ap-south-1.amazonaws.com/graphql',
    AMPLIFY_API_KEY: 'da2-test-key',
  };
  const okFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    assert.match(body.query, /status: \{ eq: published \}/);
    return Response.json({
      data: {
        listSkills: {
          items: [{ slug: 'api-design', title: 'API Design', category: 'Engineering', description: 'Build resilient APIs.' }],
        },
      },
    });
  };
  const items = await fetchPublishedFromAmplify('skills', env, { fetchImpl: okFetch, limit: 25 });
  assert.equal(items.length, 1);
  assert.equal(items[0].slug, 'api-design');
});

test('triggerAmplifyRebuild skips when unset and posts when configured', async () => {
  const skipped = await triggerAmplifyRebuild({});
  assert.equal(skipped.triggered, false);

  let calledUrl = null;
  const result = await triggerAmplifyRebuild(
    { AMPLIFY_WEBHOOK_URL: 'https://webhooks.amplify.ap-south-1.amazonaws.com/prod/webhooks?id=123' },
    async (url, init) => {
      calledUrl = url;
      assert.equal(init.method, 'POST');
      return new Response(null, { status: 200 });
    },
  );
  assert.equal(result.triggered, true);
  assert.equal(calledUrl, 'https://webhooks.amplify.ap-south-1.amazonaws.com/prod/webhooks?id=123');
});

test('GET /api/public/amplify/status reflects configuration state', async () => {
  const r1 = await handle(new Request('http://localhost/api/public/amplify/status'), {}, noopAsset);
  assert.equal(r1.status, 200);
  const b1 = await r1.json();
  assert.equal(b1.configured, false);
  assert.deepEqual(b1.models, ['CareerPath', 'Skill', 'Resource', 'BlogPost']);

  const r2 = await handle(
    new Request('http://localhost/api/public/amplify/status'),
    { AMPLIFY_DATA_URL: 'https://abc.appsync-api.ap-south-1.amazonaws.com/graphql', AMPLIFY_API_KEY: 'da2-key' },
    noopAsset,
  );
  assert.equal(r2.status, 200);
  const b2 = await r2.json();
  assert.equal(b2.configured, true);
});
