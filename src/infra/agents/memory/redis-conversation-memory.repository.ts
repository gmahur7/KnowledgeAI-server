import type { Redis } from 'ioredis';
import { type ConversationTurn, type ConversationMemory } from './conversation.types.js';

const CONVERSATION_TTL_SECONDS = 24 * 60 * 60;
// const MAX_RECENT_TURNS = 10;

export class RedisConversationMemoryRepository {
  constructor(private readonly redis: Redis) {}

  private key(conversationId: string, organizationId: string): string {
    return `conversation:${organizationId}:${conversationId}`;
  }

  async get(conversationId: string, organizationId: string): Promise<ConversationMemory | null> {
    const raw = await this.redis.get(this.key(conversationId, organizationId));
    return raw ? (JSON.parse(raw) as ConversationMemory) : null;
  }

  async appendTurn(
    conversationId: string,
    organizationId: string,
    turn: ConversationTurn
  ): Promise<void> {
    const existing = (await this.get(conversationId, organizationId)) ?? {
      conversationId,
      organizationId,
      userId: '',
      summary: null,
      recentTurns: [],
    };

    existing.recentTurns.push(turn);

    await this.redis.set(
      this.key(conversationId, organizationId),
      JSON.stringify(existing),
      'EX',
      CONVERSATION_TTL_SECONDS
    );
  }

  async updateSummary(
    conversationId: string,
    organizationId: string,
    summary: string,
    remainingTurns: ConversationTurn[]
  ): Promise<void> {
    const existing = await this.get(conversationId, organizationId);
    if (!existing) return;
    existing.summary = summary;
    existing.recentTurns = remainingTurns;

    await this.redis.set(
      this.key(conversationId, organizationId),
      JSON.stringify(existing),
      'EX',
      CONVERSATION_TTL_SECONDS
    );
  }
}
