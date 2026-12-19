import { getG } from '../../../../host/al';

let known: { projectiles: unknown; words: Set<string> } | undefined;

/** STAB!, PUNCH!, PURIFIED!, in English and in the client's language */
const readWords = (projectiles: Record<string, any>) => {
  const { phrase } = window as any;
  return Object.entries(projectiles).flatMap(([id, projectile]) => {
    const word: string | undefined = projectile?.hit_text?.[0];
    if (!word) return [];
    const local = phrase?.definition?.('projectile', id, 'hit_text.0', word);
    return [word, String(local ?? word)];
  });
};

export const isHitWord = (message: string) => {
  const projectiles = (getG() as any)?.projectiles;
  if (!projectiles) return false;
  if (known?.projectiles !== projectiles) {
    known = { projectiles, words: new Set(readWords(projectiles)) };
  }
  return known!.words.has(message);
};
