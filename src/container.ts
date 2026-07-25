import { env } from "./config/env.js";
import { AuthController } from "./api/auth/auth.controller.js";
import { AuthService } from "./api/auth/auth.service.js";
import { ProjectController } from "./api/project/project.controller.js";
import { ProjectRepository } from "./api/project/project.repository.js";
import { ProjectService } from "./api/project/project.service.js";
import { RefreshTokenController } from "./api/refresh-token/refreshToken.controller.js";
import { RefreshTokenRepository } from "./api/refresh-token/refreshToken.repository.js";
import { RefreshTokenService } from "./api/refresh-token/refreshToken.service.js";
import { UserRepository } from "./api/user/user.repository.js";
import { PasswordHash } from "./shared/hasing/password-hasing.js";
import { JwtTokenService } from "./shared/token/jwt-token.service.js";
import { TokenRevocationService } from "./shared/token/token-revocation.service.js";
import { SlidingWindowRateLimiter } from "./shared/rate-limiter/sliding-window.rate-limiter.js";
import { redis } from "./infra/cache/redis.js";
import { b2Client } from "./infra/storage/b2-client.js";
import { B2Service } from "./api/file-storage/b2.service.js";
import { DocumentRepository } from "./api/document/document.repository.js";
import { DocumentIngestionService } from "./api/document/document-ingestion.service.js";
import { DocumentController } from "./api/document/document.controller.js";
import { MembershipRepository } from "./api/organization/membership.repository.js";
import { OrganizationRepository } from "./api/organization/organization.repository.js";
import { OrganizationService } from "./api/organization/organization.service.js";
import { OrganizationController } from "./api/organization/organization.controller.js";
import { KnowledgeBaseRepository } from "./api/knowledge-base/knowledge-base.repository.js";
import { KnowledgeBaseService } from "./api/knowledge-base/knowledge-base.service.js";
import { KnowledgeBaseController } from "./api/knowledge-base/knowledge-base.controller.js";
import { createDocumentProcessingQueue } from "./infra/queue/document-processing.queue.js";
import { ChunkRepository } from "./infra/chunking/chunking.repository.js";
import { createEmbeddingProvider } from "./infra/embeddings/embedding-provider.factory.js";
import { createChatModel } from "./infra/llm/chat-model.factory.js";
import { RetrievalService } from "./api/rag/retrieval.service.js";
import { RagService } from "./api/rag/raq.service.js";
import { RagController } from "./api/rag/raq.controller.js";
import { orgContextMiddleware } from "./shared/middleware/org-context.middleware.js";
import { authenticateMiddleware } from "./shared/middleware/authenticate.middleware.js";
import type { RequestHandler } from "express";

/**
 * The wired object graph exposed to the HTTP layer. Routers depend on the
 * controllers here; they never construct their own dependencies.
 */
export interface Container {
  authController: AuthController;
  refreshTokenController: RefreshTokenController;
  projectController: ProjectController;
  documentController: DocumentController;
  organizationController: OrganizationController;
  knowledgeBaseController: KnowledgeBaseController;
  ragController: RagController;
  rateLimiter: SlidingWindowRateLimiter;
  fileStorage: B2Service;
  /** Authenticates + resolves tenant scope for tenant-scoped routers. */
  orgContext: RequestHandler;
  /** Authenticates the caller without resolving an organization. */
  authenticate: RequestHandler;
}

/**
 * Composition root: the single place the application's dependency graph is
 * assembled. Constructing everything here (rather than in feature modules)
 * keeps wiring explicit, makes swapping implementations trivial, and lets
 * tests build a container with fakes.
 */
export function createContainer(): Container {
  // Shared singletons.
  const userRepository = new UserRepository();
  const passwordHash = new PasswordHash();
  const tokenService = new JwtTokenService(
    env.JWT_ACCESS_SECRET,
    env.JWT_REFRESH_SECRET,
    env.JWT_ACCESS_TTL,
    env.JWT_REFRESH_TTL
  );
  const tokenRevocationService = new TokenRevocationService(redis);
  const rateLimiter = new SlidingWindowRateLimiter(redis);
  const fileStorage = new B2Service(b2Client, {
    bucketName: env.B2_BUCKET_NAME,
    endpoint: env.B2_ENDPOINT,
    presignTtlSeconds: env.B2_PRESIGN_TTL,
  });

  // Refresh-token persistence (revocation + rotation).
  const refreshTokenRepository = new RefreshTokenRepository();
  const refreshTokenService = new RefreshTokenService(
    refreshTokenRepository,
    tokenService
  );

  // Auth feature.
  const authService = new AuthService(userRepository, passwordHash);
  const authController = new AuthController(
    authService,
    tokenService,
    tokenRevocationService,
    refreshTokenService
  );
  const refreshTokenController = new RefreshTokenController(
    refreshTokenService,
    tokenService,
    userRepository
  );

  // Project feature.
  const projectRepository = new ProjectRepository();
  const projectService = new ProjectService(projectRepository);
  const projectController = new ProjectController(projectService);

  // Auth middleware. `authenticate` just verifies the token; `orgContext`
  // additionally resolves the caller's membership in the org named by the
  // X-Organization-Id header.
  const membershipRepository = new MembershipRepository();
  const authenticate = authenticateMiddleware(tokenService);
  const orgContext = orgContextMiddleware(tokenService, membershipRepository);

  // Organization feature.
  const organizationRepository = new OrganizationRepository();
  const organizationService = new OrganizationService(
    organizationRepository,
    membershipRepository
  );
  const organizationController = new OrganizationController(organizationService);

  // Document feature.
  const documentRepository = new DocumentRepository();
  const documentProcessingQueue = createDocumentProcessingQueue(redis);
  const documentIngestionService = new DocumentIngestionService(
    documentRepository,
    fileStorage,
    documentProcessingQueue
  );
  const documentController = new DocumentController(documentIngestionService);

  // Knowledge base feature. Reuses `projectRepository` to enforce that a
  // knowledge base's project belongs to the caller's organization.
  const knowledgeBaseRepository = new KnowledgeBaseRepository();
  const knowledgeBaseService = new KnowledgeBaseService(
    knowledgeBaseRepository,
    projectRepository
  );
  const knowledgeBaseController = new KnowledgeBaseController(
    knowledgeBaseService
  );

  // RAG feature. Retrieval embeds the query with the same provider the worker
  // uses at ingest time (via the shared factory) and runs pgvector similarity
  // search; the service grafts the retrieved chunks onto the chat model and
  // resolves document titles for citations. Both the embedding provider and the
  // chat model follow AI_PROVIDER, so development can run fully local on Ollama.
  const chunkRepository = new ChunkRepository();
  const embeddingProvider = createEmbeddingProvider();
  const retrievalService = new RetrievalService(
    embeddingProvider,
    chunkRepository
  );
  const ragService = new RagService(
    retrievalService,
    documentRepository,
    createChatModel()
  );
  const ragController = new RagController(ragService);

  return {
    authController,
    refreshTokenController,
    projectController,
    documentController,
    organizationController,
    knowledgeBaseController,
    ragController,
    rateLimiter,
    fileStorage,
    orgContext,
    authenticate,
  };
}
