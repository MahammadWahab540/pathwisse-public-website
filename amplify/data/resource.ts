import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

/**
 * Pathwisse public content & SEO schema for Amplify Gen 2 Data (AppSync + DynamoDB).
 *
 * Models: CareerPath, Skill, Resource, BlogPost
 * Workflow: draft -> review -> published (authorType: human | agent)
 * Later migration: export published items as JSON and import into db/0002_aws_postgres.sql.
 */
const contentStatus = ['draft', 'review', 'published'] as const;
const authorTypes = ['human', 'agent'] as const;

const schema = a.schema({
  CareerPath: a
    .model({
      slug: a.string().required(),
      title: a.string().required(),
      domain: a.string().required(),
      family: a.string(),
      description: a.string().required(),
      roadmapJson: a.json(),
      status: a.enum(contentStatus),
      authorType: a.enum(authorTypes),
      metaTitle: a.string(),
      metaDescription: a.string(),
      keywords: a.string().array(),
      canonicalUrl: a.string(),
      ogImage: a.string(),
      schemaJson: a.json(),
      publishedAt: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('slug').name('bySlug'),
      index('status').sortKeys(['publishedAt']).name('byStatus'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.group('admins'),
      allow.group('agents').to(['create', 'read', 'update']),
    ]),

  Skill: a
    .model({
      slug: a.string().required(),
      title: a.string().required(),
      category: a.string().required(),
      description: a.string().required(),
      careerPathSlugs: a.string().array(),
      checklistJson: a.json(),
      status: a.enum(contentStatus),
      authorType: a.enum(authorTypes),
      metaTitle: a.string(),
      metaDescription: a.string(),
      keywords: a.string().array(),
      canonicalUrl: a.string(),
      ogImage: a.string(),
      schemaJson: a.json(),
      publishedAt: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('slug').name('bySlug'),
      index('category').name('byCategory'),
      index('status').sortKeys(['publishedAt']).name('byStatus'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.group('admins'),
      allow.group('agents').to(['create', 'read', 'update']),
    ]),

  Resource: a
    .model({
      slug: a.string().required(),
      category: a.string().required(),
      title: a.string().required(),
      summary: a.string().required(),
      bodyMarkdown: a.string(),
      readTime: a.string(),
      coverImage: a.string(),
      status: a.enum(contentStatus),
      authorType: a.enum(authorTypes),
      metaTitle: a.string(),
      metaDescription: a.string(),
      keywords: a.string().array(),
      canonicalUrl: a.string(),
      ogImage: a.string(),
      schemaJson: a.json(),
      publishedAt: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('slug').name('bySlug'),
      index('category').sortKeys(['publishedAt']).name('byCategory'),
      index('status').sortKeys(['publishedAt']).name('byStatus'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.group('admins'),
      allow.group('agents').to(['create', 'read', 'update']),
    ]),

  BlogPost: a
    .model({
      slug: a.string().required(),
      category: a.string().required(),
      title: a.string().required(),
      description: a.string().required(),
      bodyMarkdown: a.string(),
      readTime: a.string(),
      featured: a.boolean(),
      coverImage: a.string(),
      status: a.enum(contentStatus),
      authorType: a.enum(authorTypes),
      metaTitle: a.string(),
      metaDescription: a.string(),
      keywords: a.string().array(),
      canonicalUrl: a.string(),
      ogImage: a.string(),
      schemaJson: a.json(),
      publishedAt: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('slug').name('bySlug'),
      index('category').sortKeys(['publishedAt']).name('byCategory'),
      index('status').sortKeys(['publishedAt']).name('byStatus'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.group('admins'),
      allow.group('agents').to(['create', 'read', 'update']),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'apiKey',
    apiKeyAuthorizationMode: {
      expiresInDays: 365,
    },
  },
});
