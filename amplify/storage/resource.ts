import { defineStorage } from '@aws-amplify/backend';

/**
 * S3 storage for agent-generated blog covers, resource media, and OG images.
 */
export const storage = defineStorage({
  name: 'pathwisseMedia',
  access: (allow) => ({
    'blog/*': [
      allow.guest.to(['read']),
      allow.groups(['admins']).to(['read', 'write', 'delete']),
      allow.groups(['agents']).to(['read', 'write']),
    ],
    'resources/*': [
      allow.guest.to(['read']),
      allow.groups(['admins']).to(['read', 'write', 'delete']),
      allow.groups(['agents']).to(['read', 'write']),
    ],
    'og/*': [
      allow.guest.to(['read']),
      allow.groups(['admins']).to(['read', 'write', 'delete']),
      allow.groups(['agents']).to(['read', 'write']),
    ],
  }),
});
