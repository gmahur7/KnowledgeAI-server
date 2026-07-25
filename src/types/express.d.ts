import type { OrganizationRole } from "../generated/prisma/enums.js";

/**
 * The authenticated caller's tenant scope, attached by the org-context
 * middleware once the access token is verified and membership is resolved.
 */
export interface OrgContext {
  userId: string;
  organizationId: string;
  role: OrganizationRole;
}

/**
 * The authenticated caller, attached by the `authenticate` middleware from a
 * verified access token — without resolving any organization.
 */
export interface AuthContext {
  userId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      /**
       * Present only on routes mounted behind the org-context middleware —
       * hence optional. Route handlers under it may narrow with `!`.
       */
      orgContext?: OrgContext;
      /**
       * Present only on routes behind the `authenticate` middleware — hence
       * optional. Route handlers under it may narrow with `!`.
       */
      auth?: AuthContext;
    }
  }
}
