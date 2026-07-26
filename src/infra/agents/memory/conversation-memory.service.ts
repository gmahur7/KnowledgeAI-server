import { generateText, type LanguageModel } from "ai";
import { type RedisConversationMemoryRepository } from "./redis-conversation-memory.repository.js";
import { type ConversationTurn } from "./conversation.types.js";

const MAX_RECENT_TURNS = 10;
const SUMMARIZE_THRESHOLD = 14;

export class ConversationMemoryService {
  constructor(
    private readonly repository: RedisConversationMemoryRepository,
    private readonly model: LanguageModel,
  ) {}

    async recordTurn(conversationId: string, organizationId: string, turn: ConversationTurn): Promise<void> {
    await this.repository.appendTurn(conversationId, organizationId, turn);

    const memory = await this.repository.get(conversationId, organizationId);
    if (memory && memory.recentTurns.length >= SUMMARIZE_THRESHOLD) {
      await this.compressHistory(conversationId, organizationId, memory);
    }
  }

  private async compressHistory(
    conversationId: string,
    organizationId: string,
    memory: { summary: string | null; recentTurns: ConversationTurn[] },
  ): Promise<void> {
    const turnsToSummarize = memory.recentTurns.slice(0, memory.recentTurns.length - MAX_RECENT_TURNS);
    const turnsToKeep = memory.recentTurns.slice(-MAX_RECENT_TURNS);

    const priorSummaryNote = memory.summary ? `Prior summary: ${memory.summary}\n\n` : "";
    const conversationText = turnsToSummarize.map((t) => `${t.role}: ${t.content}`).join("\n");

    const { text: newSummary } = await generateText({
      model: this.model,
      prompt: `${priorSummaryNote}Summarize the following conversation turns into a concise
        paragraph that preserves any facts, decisions, or context a later turn might
        need to reference. Do not include pleasantries, only substantive content.

        ${conversationText}`,
    });

    await this.repository.updateSummary(conversationId, organizationId, newSummary, turnsToKeep);
  }

  async buildPromptContext(conversationId: string, organizationId: string): Promise<string> {
    const memory = await this.repository.get(conversationId, organizationId);
    if (!memory) return "";

    const summaryBlock = memory.summary ? `Conversation summary so far: ${memory.summary}\n\n` : "";
    const turnsBlock = memory.recentTurns.map((t) => `${t.role}: ${t.content}`).join("\n");

    return `${summaryBlock}${turnsBlock}`;
  }
}