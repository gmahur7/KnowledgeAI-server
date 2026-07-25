import type { Request, Response, NextFunction } from 'express';
import type { RagService } from './raq.service.js';
import { StatusCodes } from 'http-status-codes';

export class RagController {
  constructor(private readonly ragService: RagService) {}

  query = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { query, knowledgeBaseId } = req.body as { query: string; knowledgeBaseId: string };
      const result = await this.ragService.streamAnswer(
        req.orgContext!.organizationId,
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
}
