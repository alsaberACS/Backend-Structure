import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";

interface SupportTicket {
  id: string;
  userId: string;
  username: string;
  category: string;
  message: string;
  contactEmail?: string;
  createdAt: number;
  status: 'open' | 'resolved';
}

const supportTickets: SupportTicket[] = [];

const VALID_CATEGORIES = ['technical', 'payment', 'account', 'feedback', 'other'];
const MESSAGE_MAX_LENGTH = 2000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_\u0600-\u06FF\u0750-\u077F\s]{3,30}$/;

const rateLimitMap = new Map<string, { count: number; windowStart: number }>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

function getRateLimitKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : req.socket.remoteAddress || 'unknown';
  return ip;
}

function checkRateLimit(key: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(key, { count: 1, windowStart: now });
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfter = Math.ceil((entry.windowStart + RATE_LIMIT_WINDOW_MS - now) / 1000);
    return { allowed: false, retryAfter };
  }

  entry.count += 1;
  return { allowed: true };
}

function sanitizeString(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c] || c))
    .trim()
    .slice(0, maxLength);
}

setInterval(() => {
  const now = Date.now();
  rateLimitMap.forEach((entry, key) => {
    if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
      rateLimitMap.delete(key);
    }
  });
}, RATE_LIMIT_WINDOW_MS);

export async function registerRoutes(app: Express): Promise<Server> {

  app.post('/api/support', (req: Request, res: Response) => {
    const key = getRateLimitKey(req);
    const rateCheck = checkRateLimit(key);

    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfter));
      return res.status(429).json({
        error: 'Too many requests. Please wait before submitting again.',
        retryAfter: rateCheck.retryAfter,
      });
    }

    const rawUserId = req.body?.userId;
    const rawUsername = req.body?.username;
    const rawCategory = req.body?.category;
    const rawMessage = req.body?.message;
    const rawEmail = req.body?.contactEmail;

    const userId = sanitizeString(rawUserId, 64) || 'anonymous';
    const username = sanitizeString(rawUsername, 30) || 'anonymous';
    const category = sanitizeString(rawCategory, 50).toLowerCase();
    const message = sanitizeString(rawMessage, MESSAGE_MAX_LENGTH);
    const contactEmail = rawEmail ? sanitizeString(rawEmail, 254) : undefined;

    if (!category || !VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid category. Must be one of: ' + VALID_CATEGORIES.join(', ') });
    }

    if (!message || message.length < 10) {
      return res.status(400).json({ error: 'Message must be at least 10 characters.' });
    }

    if (contactEmail && !EMAIL_REGEX.test(contactEmail)) {
      return res.status(400).json({ error: 'Invalid email address format.' });
    }

    if (rawUsername && !USERNAME_REGEX.test(rawUsername as string)) {
      return res.status(400).json({ error: 'Invalid username format.' });
    }

    const ticket: SupportTicket = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
      userId,
      username,
      category,
      message,
      contactEmail,
      createdAt: Date.now(),
      status: 'open',
    };

    supportTickets.push(ticket);
    if (supportTickets.length > 5000) {
      supportTickets.splice(0, supportTickets.length - 5000);
    }

    console.log(`[Support] Ticket #${ticket.id} — ${category} from ${username}`);

    return res.status(201).json({ ticketId: ticket.id, success: true });
  });

  app.get('/api/support', (_req: Request, res: Response) => {
    return res.json({ tickets: supportTickets, total: supportTickets.length });
  });

  app.post('/api/moderate', async (req: Request, res: Response) => {
    const message = sanitizeString(req.body?.message, 2000);
    if (!message) return res.status(400).json({ error: 'No message provided' });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.json({ flagged: false, unavailable: true });
    }

    try {
      const response = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ input: message, model: 'omni-moderation-latest' }),
      });

      const data = await response.json() as any;
      const result = data.results?.[0];

      if (!result) return res.status(502).json({ error: 'Invalid moderation response' });

      return res.json({
        flagged: result.flagged,
        categories: result.categories,
      });
    } catch (err) {
      console.error('[Moderation] Error:', err);
      return res.json({ flagged: false, unavailable: true });
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    return res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
