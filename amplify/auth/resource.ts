import { defineAuth } from '@aws-amplify/backend';

/**
 * Amplify Gen 2 Auth for Pathwisse content admins and AI SEO agents.
 * Learner authentication continues to live in the core Pathwisse platform.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  groups: ['admins', 'agents'],
});
