import type { Request, Response, NextFunction } from 'express';
import type { RagService } from './raq.service.js';
import type { AgentService } from '../../infra/agents/agent.service.js';
import type { RagQueryBody } from './rag.validations.js';
import { StatusCodes } from 'http-status-codes';

export class RagController {
  constructor(
    private readonly ragService: RagService,
    private readonly agentService: AgentService
  ) {}

  query = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // `mode` is defaulted by the validation schema, so it's always present here.
      const { query, knowledgeBaseId, mode } = req.body as RagQueryBody;
      const organizationId = req.orgContext!.organizationId;

      if (mode === 'agent') {
        await this.answerWithAgent(res, organizationId, query);
        return;
      }

      const result = await this.ragService.streamAnswer(
        organizationId,
        query,
        knowledgeBaseId
      );

      if (!result.hasContext) {
        res.status(StatusCodes.OK).json({
          success: true,
          data: {
            answer: "I don't have information about that in the knowledge base.",
            citations: [],
          },
        });
        return;
      }

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders();

      // Stream answer tokens as they arrive, then emit citations once, then close.
      for await (const textChunk of result.answerStream!) {
        res.write(`data: ${JSON.stringify({ type: 'token', content: textChunk })}\n\n`);
      }

      res.write(
        `data: ${JSON.stringify({ type: 'citations', citations: result.citations })}\n\n`
      );
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      if (res.headersSent) {
        res.write(
          `data: ${JSON.stringify({ type: 'error', message: 'Answer stream failed' })}\n\n`
        );
        res.end();
        return;
      }
      next(error);
    }
  };

  private async answerWithAgent(
    res: Response,
    organizationId: string,
    query: string
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const heartbeat = setInterval(() => res.write(': keep-alive\n\n'), 15000);
    try {
      for await (const event of this.agentService.runStream(organizationId, query)) {
        res.write(`data: ${JSON.stringify(event)}\n\n` );
      }
      res.write('data: [DONE]\n\n');
    } catch {
      res.write(
        `data: ${JSON.stringify({ type: 'error', message: 'Agent run failed' })}\n\n`
      );
    } finally {
      clearInterval(heartbeat);
      res.end();
    }
  }
}
