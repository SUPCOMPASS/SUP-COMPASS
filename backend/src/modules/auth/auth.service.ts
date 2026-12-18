import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { pool } from '../../config/database.js';
import { env } from '../../config/env.js';
import { HttpError, conflit, nonAuthentifie } from '../../utils/http-error.js';

/**
 * Comptes et sessions : inscription, connexion, jetons JWT, mot de passe, suppression du compte.
 * Le jeton ne contient que l'identifiant et le rôle ; l'utilisateur est relu en base à chaque
 * requête (utilisateurDuJeton), pour qu'un compte supprimé perde aussitôt l'accès.
 */
export type Role = 'student' | 'admin';

/** Utilisateur tel qu'il est renvoyé au front (jamais le mot de passe). */
export type Utilisateur = { id: string; prenom: string; nom: string; email: string; role: Role };
export type Session = { token: string; user: Utilisateur };

type LigneUser = { id: string; first_name: string; last_name: string; email: string; role: Role };

/** Coût de bcrypt (2^12 tours) : chaque essai de mot de passe est volontairement lent. */
const COUT_BCRYPT = 12;
const COLONNES = 'id, first_name, last_name, email, role';
/** Hash d'un mot de passe factice, comparé quand le compte n'existe pas (même temps de réponse). */
let hashFactice: Promise<string> | undefined;

const versUtilisateur = (r: LigneUser): Utilisateur => ({
  id: r.id,
  prenom: r.first_name,
  nom: r.last_name,
  email: r.email,
  role: r.role,
});

export const hacherMotDePasse = (motDePasse: string) => bcrypt.hash(motDePasse, COUT_BCRYPT);

function signer(user: Utilisateur): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
  });
}

export async function inscrire(input: {
  prenom: string;
  nom: string;
  email: string;
  motDePasse: string;
}): Promise<Session> {
  const hash = await hacherMotDePasse(input.motDePasse);
  try {
    const { rows } = await pool.query<LigneUser>(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'student')
       RETURNING ${COLONNES}`,
      [input.prenom, input.nom, input.email, hash],
    );
    const user = versUtilisateur(rows[0]!);
    return { token: signer(user), user };
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      throw conflit('Un compte existe déjà avec cette adresse e-mail.');
    }
    throw error;
  }
}

export async function connecter(email: string, motDePasse: string): Promise<Session> {
  const { rows } = await pool.query<LigneUser & { password_hash: string }>(
    `SELECT ${COLONNES}, password_hash FROM users WHERE email = $1`,
    [email],
  );
  const ligne = rows[0];
  // Même message (et même temps de calcul) que le compte existe ou non : pas de fuite d'information.
  hashFactice ??= bcrypt.hash('compte-inexistant', COUT_BCRYPT);
  const hash = ligne?.password_hash ?? (await hashFactice);
  const ok = await bcrypt.compare(motDePasse, hash);
  if (!ligne || !ok) {
    throw new HttpError(401, 'IDENTIFIANTS_INVALIDES', 'E-mail ou mot de passe incorrect.');
  }
  const user = versUtilisateur(ligne);
  return { token: signer(user), user };
}

/** Lit le jeton et renvoie l'utilisateur actuel (le compte peut avoir été supprimé depuis). */
export async function utilisateurDuJeton(token: string): Promise<Utilisateur> {
  let sub: unknown;
  try {
    sub = (jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload).sub;
  } catch {
    throw nonAuthentifie('Session expirée, reconnecte-toi.');
  }
  if (typeof sub !== 'string') throw nonAuthentifie('Session invalide, reconnecte-toi.');
  const { rows } = await pool.query<LigneUser>(`SELECT ${COLONNES} FROM users WHERE id = $1`, [
    sub,
  ]);
  if (!rows[0]) throw nonAuthentifie('Ce compte n’existe plus.');
  return versUtilisateur(rows[0]);
}

export async function changerMotDePasse(userId: string, motDePasse: string): Promise<void> {
  await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [
    userId,
    await hacherMotDePasse(motDePasse),
  ]);
}

/** Supprime le compte ; favoris et résultats partent avec (ON DELETE CASCADE). */
export async function supprimerCompte(userId: string): Promise<void> {
  await pool.query('DELETE FROM users WHERE id = $1', [userId]);
}
