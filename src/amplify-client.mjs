/**
 * Zero-dependency Fetch GraphQL client for AWS Amplify Gen 2 Data (AppSync + DynamoDB).
 *
 * Reads AMPLIFY_DATA_URL and AMPLIFY_API_KEY from env. Returns null when unconfigured
 * so local previews and static builds fall back cleanly to src/catalog.mjs.
 */

export function isAmplifyConfigured(env = process.env) {
  return Boolean(
    env?.AMPLIFY_DATA_URL &&
    env?.AMPLIFY_API_KEY &&
    /^https:\/\//.test(String(env.AMPLIFY_DATA_URL))
  );
}

export function buildAmplifyGraphQLRequest(query, variables = {}, env = process.env) {
  return {
    url: String(env.AMPLIFY_DATA_URL).trim(),
    init: {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': String(env.AMPLIFY_API_KEY).trim(),
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(7000),
    },
  };
}

async function queryAmplify(query, variables = {}, env = process.env, fetchImpl = globalThis.fetch) {
  if (!isAmplifyConfigured(env)) return null;
  const { url, init } = buildAmplifyGraphQLRequest(query, variables, env);
  const res = await fetchImpl(url, init);
  if (!res.ok) return null;
  const payload = await res.json();
  if (payload?.errors?.length) return null;
  return payload?.data || null;
}

const LIST_BY_STATUS = {
  skills: `query ListSkills($limit: Int) {
    listSkills(filter: { status: { eq: published } }, limit: $limit) {
      items { slug title category description metaTitle metaDescription canonicalUrl ogImage keywords publishedAt authorType }
    }
  }`,
  'career-paths': `query ListCareerPaths($limit: Int) {
    listCareerPaths(filter: { status: { eq: published } }, limit: $limit) {
      items { slug title domain family description metaTitle metaDescription canonicalUrl ogImage keywords publishedAt authorType }
    }
  }`,
  resources: `query ListResources($limit: Int) {
    listResources(filter: { status: { eq: published } }, limit: $limit) {
      items { slug category title summary readTime coverImage metaTitle metaDescription canonicalUrl ogImage keywords publishedAt authorType }
    }
  }`,
  blog: `query ListBlogPosts($limit: Int) {
    listBlogPosts(filter: { status: { eq: published } }, limit: $limit) {
      items { slug category title description readTime featured coverImage metaTitle metaDescription canonicalUrl ogImage keywords publishedAt authorType }
    }
  }`,
};

const RESULT_KEYS = {
  skills: 'listSkills',
  'career-paths': 'listCareerPaths',
  resources: 'listResources',
  blog: 'listBlogPosts',
};

/**
 * Fetches published records for a section ('skills' | 'career-paths' | 'resources' | 'blog').
 * Returns null if Amplify is not configured or the upstream request fails.
 */
export async function fetchPublishedFromAmplify(section, env = process.env, options = {}) {
  const query = LIST_BY_STATUS[section];
  const resultKey = RESULT_KEYS[section];
  if (!query || !resultKey) return null;

  const limit = Number.isInteger(options.limit) ? Math.max(1, Math.min(200, options.limit)) : 100;
  const data = await queryAmplify(query, { limit }, env, options.fetchImpl);
  if (!data?.[resultKey]?.items) return null;

  return data[resultKey].items.filter(Boolean);
}

/**
 * Triggers an Amplify Hosting incoming build webhook so newly published agent content
 * regenerates static HTML routes and sitemap.xml.
 */
export async function triggerAmplifyRebuild(env = process.env, fetchImpl = globalThis.fetch) {
  const webhookUrl = env?.AMPLIFY_WEBHOOK_URL?.trim();
  if (!webhookUrl || !/^https:\/\//.test(webhookUrl)) {
    return { triggered: false, reason: 'not-configured' };
  }
  const res = await fetchImpl(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
    signal: AbortSignal.timeout(7000),
  });
  return { triggered: res.ok, status: res.status };
}
