export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
  timestampMs: number;
}

export interface ConversationMemory {
  conversationId: string;
  organizationId: string;
  userId: string;
  summary: string | null;     
  recentTurns: ConversationTurn[]; 
}