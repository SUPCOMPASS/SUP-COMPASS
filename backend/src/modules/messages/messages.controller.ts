import type { RequestHandler } from 'express';
import { enregistrerMessage } from './messages.service.js';

/** POST /api/messages */
export const envoyerMessage: RequestHandler = async (_req, res) => {
  res.status(201).json(await enregistrerMessage(res.locals['body']));
};
