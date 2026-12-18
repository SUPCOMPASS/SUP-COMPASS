import { Router } from 'express';
import { z } from 'zod';
import { valider } from '../../middlewares/valider.js';
import { envoyerMessage } from './messages.controller.js';

/** POST /api/messages : formulaire de contact (public). La lecture se fait dans /api/admin/messages. */
export const messagesRoutes = Router();

messagesRoutes.post(
  '/',
  valider({
    body: z.object({
      nom: z
        .string({ error: 'Le nom est obligatoire.' })
        .trim()
        .min(1, { error: 'Le nom est obligatoire.' })
        .max(100),
      email: z
        .string()
        .trim()
        .pipe(z.email({ error: 'Adresse e-mail invalide.' })),
      message: z
        .string({ error: 'Le message est obligatoire.' })
        .trim()
        .min(10, { error: 'Le message doit contenir au moins 10 caractères.' })
        .max(5000, { error: 'Le message est trop long (5 000 caractères au maximum).' }),
    }),
  }),
  envoyerMessage,
);
