import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';

// A URL é montada a partir do .env
process.env.DATABASE_URL ??=
  `postgresql://radio:${process.env.POSTGRES_PASSWORD}@postgres:5432/radio`;
export const db = new PrismaClient();
export const redis = new Redis('redis://redis:6379');

/** Limite de uso: no máximo `max` ações por janela de tempo */
export async function permitido(chave: string, max: number, seg: number) {
  const n = await redis.incr(chave);
  if (n === 1) await redis.expire(chave, seg);
  return n <= max;
}
