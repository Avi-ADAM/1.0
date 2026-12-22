/**
 * Socket.IO Server for Unified Action System
 * 
 * This is a standalone server that handles real-time updates via Socket.IO.
 * It runs separately from the main SvelteKit application and can be deployed
 * on a different server.
 */

import { Server, type Socket } from 'socket.io';
import { createServer as createHttpServer } from 'http';
import { createServer as createHttpsServer } from 'https';
import { readFileSync } from 'fs';
import { config } from 'dotenv';
import { verifyToken, extractToken } from './auth.js';
import { SessionManager } from './session-manager.js';
import { verifyInviteToken, meetingRoom } from './guest-invite.js';
import { registerP2pHandlers } from './p2p.js';
import { registerPresenceHandlers } from './presence.js';
import { registerTypingHandlers } from './typing.js';
import { registerVoiceHandlers } from './voice.js';
import { checkInternalRequest, isInternalAuthConfigured } from './internal-auth.js';
import { resolveBroadcastEvent } from './broadcast-event.js';
import { isSocketIoRequest } from './socket-path.js';
import type { AuthData, NotificationPayload, BroadcastRequest, SocketData } from './types.js';

// Load environment variables
config();

const PORT = process.env.PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const NODE_ENV = process.env.NODE_ENV || 'development';

// SSL Configuration for production
let httpServer;
if (NODE_ENV === 'production' && process.env.SSL_CERT && process.env.SSL_KEY) {
  try {
    const sslOptions = {
      cert: readFileSync(process.env.SSL_CERT),
      key: readFileSync(process.env.SSL_KEY)
    };
    httpServer = createHttpsServer(sslOptions);
    console.log('[SSL] HTTPS server created with SSL certificates');
  } catch (error) {
    console.error('[SSL] Failed to load SSL certificates, falling back to HTTP:', error);
    httpServer = createHttpServer();
  }
} else {
  httpServer = createHttpServer();
  console.log('[Server] HTTP server created (development mode)');
}

// Create Socket.IO server with CORS configuration
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL.split(',').map(url => url.trim()),
    credentials: true, // Important: allows cookies to be sent
    methods: ['GET', 'POST']
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  // Allow cookies to be sent with handshake
  allowRequest: (req, callback) => {
    // Always allow, we'll validate JWT from cookie in middleware
    callback(null, true);
  }
});

// Initialize session manager
const sessionManager = new SessionManager();

/**
 * Helper function to parse cookies from header
 */
function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  
  return cookieHeader.split(';').reduce((cookies, cookie) => {
    const [name, value] = cookie.trim().split('=');
    if (name && value) {
      cookies[name] = decodeURIComponent(value);
    }
    return cookies;
  }, {} as Record<string, string>);
}

/**
 * Handlers every authenticated socket gets, guest or registered.
 *
 * Extracted so the guest branch cannot quietly drift from the registered one:
 * before this existed, returning early for guests would have left them without
 * a disconnect or error handler at all.
 */
function registerCommonHandlers(socket: Socket): void {
  /**
   * Space sync wake-up subscriptions (HANDOFF_DISTRIBUTED_DB T1).
   * A replica subscribes to its spaceId; the relay pokes /space-changed after
   * accepting new envelopes and everyone in the room gets a metadata-only
   * 'space:changed' — no content ever flows through here.
   */
  socket.on('space:subscribe', (data: { spaceId?: unknown }) => {
    const spaceId = typeof data?.spaceId === 'string' ? data.spaceId : null;
    if (!spaceId || spaceId.length > 200) return;
    socket.join(`space:${spaceId}`);
  });

  socket.on('space:unsubscribe', (data: { spaceId?: unknown }) => {
    const spaceId = typeof data?.spaceId === 'string' ? data.spaceId : null;
    if (!spaceId || spaceId.length > 200) return;
    socket.leave(`space:${spaceId}`);
  });

  /**
   * Disconnect handler
   */
  socket.on('disconnect', (reason: string) => {
    const userId = socket.data.userId;
    const guest = socket.data.guest;

    if (userId) {
      sessionManager.removeSession(socket.id);
      console.log(`[Socket.IO] User ${userId} disconnected: ${reason}`);
    } else if (guest) {
      // Nothing to clean up: the room membership goes with the socket, and
      // guests were never in the SessionManager.
      console.log(
        `[Socket.IO] Guest "${guest.displayName}" left meeting ${guest.meetingId}: ${reason}`
      );
    } else {
      console.log(`[Socket.IO] Unauthenticated socket ${socket.id} disconnected: ${reason}`);
    }
  });
  
  /**
   * Error handler
   */
  socket.on('error', (error: unknown) => {
    console.error(`[Socket.IO] Socket error for ${socket.id}:`, error);
  });
  
  /**
   * Ping/pong for connection health
   */
  socket.on('ping', () => {
    socket.emit('pong');
  });
}

/**
 * Socket.IO connection handler with automatic cookie-based authentication
 */
io.on('connection', (socket) => {
  console.log(`[Socket.IO] New connection attempt: ${socket.id}`);

  // ── Guest handshake ──────────────────────────────────────────────────
  // A meeting guest has no account, so there is no jwt cookie to check.
  // Their credential is the signed invitation link that let them in, which
  // names exactly one meeting. Verified here, it buys exactly one thing:
  // membership of that meeting's room. Guests are never registered
  // with the SessionManager - nothing addresses them by user id, because
  // they have none.
  const handshakeAuth = (socket.handshake.auth || {}) as Record<string, unknown>;

  if (handshakeAuth.userType === 'guest') {
    const result = verifyInviteToken(handshakeAuth.inviteToken);

    if (!result.valid) {
      console.error(
        `[Socket.IO] Guest invitation rejected for ${socket.id}: ${result.error}`
      );
      socket.emit('auth_error', {
        message:
          result.error === 'expired'
            ? 'Your guest invitation has expired'
            : 'Invalid guest invitation'
      });
      socket.disconnect();
      return;
    }

    const rawName = handshakeAuth.displayName;
    const displayName =
      typeof rawName === 'string' && rawName.trim() !== ''
        ? rawName.trim().slice(0, 50)
        : 'Guest';
    const sessionId =
      typeof handshakeAuth.guestSessionId === 'string'
        ? handshakeAuth.guestSessionId.slice(0, 200)
        : null;

    const { meetingId } = result.invite;
    socket.data.guest = { meetingId, displayName, sessionId };
    socket.join(meetingRoom(meetingId));

    socket.emit('auth_success', {
      userId: sessionId ?? socket.id,
      userType: 'guest',
      guestSessionId: sessionId,
      meetingId
    });

    console.log(
      `[Socket.IO] Guest "${displayName}" joined meeting ${meetingId} (${socket.id})`
    );

    registerCommonHandlers(socket);
    return;
  }

  try {
    // Extract cookies from handshake
    const cookieHeader = socket.handshake.headers.cookie;
    const cookies = parseCookies(cookieHeader);
    
    const jwt = cookies.jwt;
    const userId = cookies.id;
    
    if (!jwt || !userId) {
      console.error(`[Socket.IO] Missing JWT or user ID in cookies for ${socket.id}`);
      socket.emit('auth_error', { message: 'Not authenticated - missing credentials' });
      socket.disconnect();
      return;
    }
    
    // Verify JWT token
    const token = extractToken(jwt);
    if (!token) {
      console.error(`[Socket.IO] Invalid JWT format from ${socket.id}`);
      socket.emit('auth_error', { message: 'Invalid JWT format' });
      socket.disconnect();
      return;
    }
    
    const verification = verifyToken(token);
    if (!verification.valid) {
      console.error(`[Socket.IO] JWT verification failed for ${socket.id}: ${verification.error}`);
      socket.emit('auth_error', { message: 'Invalid or expired JWT' });
      socket.disconnect();
      return;
    }
    
    // Verify userId matches JWT (compare as strings)
    const jwtUserId = String(verification.userId);
    const cookieUserId = String(userId);
    
    if (jwtUserId !== cookieUserId) {
      console.error(`[Socket.IO] UserId mismatch for ${socket.id}: JWT has "${jwtUserId}", cookie has "${cookieUserId}"`);
      socket.emit('auth_error', { message: 'UserId does not match JWT' });
      socket.disconnect();
      return;
    }
    
    // Store userId in socket data
    socket.data.userId = userId;
    
    // Register session
    sessionManager.addSession(userId, socket.id);
    
    // Send success confirmation
    socket.emit('auth_success', { userId });
    
    console.log(`[Socket.IO] User ${userId} authenticated successfully via cookie`);
  } catch (error) {
    console.error(`[Socket.IO] Auth error for ${socket.id}:`, error);
    socket.emit('auth_error', { message: 'Authentication failed' });
    socket.disconnect();
    return;
  }
  
  registerCommonHandlers(socket);
  // P2P pilot signaling — registered members only, never meeting guests
  // (1.0main docs/inprogress/PLAN_P2P_PILOT.md). Inert until P2P_TICKET_SECRET is set.
  registerP2pHandlers(io, socket);
  // Who is in the rikma right now - same ticket, registered members only (presence.ts).
  registerPresenceHandlers(io, socket);
  // "X is typing..." in a forum - forum ticket, registered members only (typing.ts).
  registerTypingHandlers(io, socket);
  // Talking on the rikma's page - signaling only, the audio is browser to browser (voice.ts).
  registerVoiceHandlers(io, socket);
});


/**
 * HTTP endpoint for broadcasting notifications
 * This is called by the Action System to send notifications to users
 */
httpServer.on('request', async (req, res) => {
  // socket.io answers its own path; writing here too crashed the process (socket-path.ts).
  if (isSocketIoRequest(req.url)) return;

  // Enable CORS for HTTP requests
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  // Health check endpoint
  if (req.method === 'GET' && req.url === '/health') {
    const stats = sessionManager.getStats();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      uptime: process.uptime(),
      stats,
      timestamp: new Date().toISOString()
    }));
    return;
  }
  
  // Stats endpoint
  if (req.method === 'GET' && req.url === '/stats') {
    const stats = sessionManager.getStats();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(stats));
    return;
  }
  
  // Server-to-server endpoints. This host is public (browsers open their
  // sockets through it), so the caller must prove it is the SvelteKit server
  // before it may push anything to anyone - see internal-auth.ts.
  if (req.method === 'POST' && (req.url === '/broadcast' || req.url === '/space-changed')) {
    const auth = checkInternalRequest(req);
    if (!auth.ok) {
      console.warn(`[HTTP] Refused ${req.url} (${auth.status}) from ${req.headers['x-real-ip'] ?? req.socket.remoteAddress}`);
      res.writeHead(auth.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: auth.error }));
      req.resume();
      return;
    }
  }

  // Broadcast endpoint
  if (req.method === 'POST' && req.url === '/broadcast') {
    let body = '';
    
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        const data: BroadcastRequest = JSON.parse(body);
        const { userIds, notification, meetingIds } = data;
        const event = resolveBroadcastEvent(data.event);

        if (!event) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'unknown event' }));
          return;
        }
        
        if (!userIds || !Array.isArray(userIds)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'userIds must be an array' }));
          return;
        }
        
        if (!notification) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'notification is required' }));
          return;
        }
        
        // Track delivery stats
        let deliveredTo = 0;
        let totalSockets = 0;
        
        // Send to all specified users
        for (const userId of userIds) {
          const socketIds = sessionManager.getUserSockets(userId);
          
          if (socketIds.length > 0) {
            deliveredTo++;
            totalSockets += socketIds.length;
            
            // Send to all sockets for this user
            for (const socketId of socketIds) {
              io.to(socketId).emit(event, notification);
            }
            
            console.log(`[Broadcast] Sent notification to user ${userId} (${socketIds.length} socket(s))`);
          } else {
            console.log(`[Broadcast] User ${userId} has no active connections`);
          }
        }
        
        // Guest rooms. A guest has no user id, so the loop above cannot
        // reach them; they are addressed by the meeting their signed
        // invitation names. Only guests join these rooms, so a registered
        // participant never receives the same notification twice.
        let guestRooms = 0;
        if (Array.isArray(meetingIds)) {
          for (const meetingId of meetingIds) {
            if (meetingId == null) continue;
            const room = meetingRoom(String(meetingId));
            io.to(room).emit(event, notification);
            guestRooms++;
            console.log(`[Broadcast] Sent notification to guest room ${room}`);
          }
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          deliveredTo,
          totalSockets,
          requestedUsers: userIds.length,
          guestRooms
        }));
        
        console.log(`[Broadcast] Notification sent to ${deliveredTo}/${userIds.length} users (${totalSockets} sockets)`);
      } catch (error) {
        console.error('[Broadcast] Error:', error);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'Invalid request',
          message: error instanceof Error ? error.message : 'Unknown error'
        }));
      }
    });
    
    return;
  }
  
  // Space-changed wake-up (HANDOFF_DISTRIBUTED_DB T1) — called by the relay
  // after accepting new envelopes. Metadata only: the body carries a spaceId,
  // never event content.
  if (req.method === 'POST' && req.url === '/space-changed') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body) as { spaceId?: unknown };
        const spaceId = typeof data?.spaceId === 'string' ? data.spaceId : null;
        if (!spaceId || spaceId.length > 200) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'spaceId (string) is required' }));
          return;
        }
        io.to(`space:${spaceId}`).emit('space:changed', { spaceId });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'Invalid request',
          message: error instanceof Error ? error.message : 'Unknown error'
        }));
      }
    });
    return;
  }

  // 404 for unknown routes
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

/**
 * Start server
 */
httpServer.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log('Socket.IO Server for Unified Action System');
  console.log('='.repeat(60));
  console.log(`Environment: ${NODE_ENV}`);
  console.log(`Port: ${PORT}`);
  console.log(`Allowed origins: ${CLIENT_URL}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Stats: http://localhost:${PORT}/stats`);
  console.log(`Broadcast: POST http://localhost:${PORT}/broadcast`);
  if (!isInternalAuthConfigured()) {
    console.warn('[Server] SOCKET_BROADCAST_SECRET is not set - /broadcast and /space-changed will refuse every request');
  }
  console.log('='.repeat(60));
});

/**
 * Graceful shutdown
 */
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received, closing server...');
  httpServer.close(() => {
    console.log('[Server] Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received, closing server...');
  httpServer.close(() => {
    console.log('[Server] Server closed');
    process.exit(0);
  });
});
