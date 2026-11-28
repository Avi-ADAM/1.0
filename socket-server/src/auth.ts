/**
 * JWT Authentication utilities
 */
import jwt from 'jsonwebtoken';

// Get JWT_SECRET dynamically to ensure it's loaded after dotenv.config()
function getJwtSecret(): string | undefined {
  return process.env.JWT_SECRET;
}

function shouldSkipVerification(): boolean {
  const secret = getJwtSecret();
  return !secret || secret === 'your-jwt-secret-here';
}

export interface JWTPayload {
  id: string;
  [key: string]: any;
}

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Verify JWT token and extract user ID
 *
 * Without a real JWT_SECRET, development still decodes the token unverified
 * (so a local socket server works with no setup) — but production refuses
 * every connection. An unverified token is a claim anyone can write, so
 * accepting it would let any client listen as any user.
 */
export function verifyToken(token: string): { valid: boolean; userId?: string; error?: string } {
  const JWT_SECRET = getJwtSecret();

  if (shouldSkipVerification()) {
    if (isProduction()) {
      console.error('[Auth] JWT_SECRET not configured in production - refusing connection');
      return { valid: false, error: 'Server misconfigured: JWT_SECRET missing' };
    }

    console.warn('[Auth] JWT verification is DISABLED (development) - JWT_SECRET not configured');
    try {
      const decoded = jwt.decode(token) as JWTPayload | null;
      const userId = decoded?.id || decoded?.userId;
      if (userId) return { valid: true, userId: String(userId) };
    } catch {
      // fall through
    }
    return { valid: false, error: 'Token carries no user id' };
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET!) as JWTPayload;

    // Strapi JWT carries 'id'
    const userId = decoded.id || decoded.userId || decoded.sub;
    if (!userId) return { valid: false, error: 'Token carries no user id' };

    return { valid: true, userId: String(userId) };
  } catch (error) {
    console.error('[Auth] JWT verification failed:', error instanceof Error ? error.message : error);
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Invalid token'
    };
  }
}

/**
 * Extract token from bearer string
 */
export function extractToken(bearerToken: string): string | null {
  if (!bearerToken) return null;
  
  const parts = bearerToken.split(' ');
  if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
    return parts[1];
  }
  
  return bearerToken;
}
