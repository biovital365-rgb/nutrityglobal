import 'server-only';
import crypto from 'crypto';

function signingSecret(): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.STRIPE_SECRET_KEY || process.env.PAYPAL_CLIENT_SECRET;
  if (!secret) throw new Error('Signing secret not configured');
  return crypto.createHash('sha256').update(`nutrity-ebook:${secret}`).digest('hex');
}

export function createSignedDownloadToken(payload: { userId: string; ebookId: string; ttlSeconds?: number }): string {
  const exp = Math.floor(Date.now() / 1000) + (payload.ttlSeconds ?? 300);
  const body = Buffer.from(JSON.stringify({ u: payload.userId, e: payload.ebookId, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', signingSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySignedDownloadToken(token: string): { userId: string; ebookId: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', signingSecret()).update(body).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      u?: string;
      e?: string;
      exp?: number;
    };
    if (!decoded.u || !decoded.e || !decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { userId: decoded.u, ebookId: decoded.e };
  } catch {
    return null;
  }
}
