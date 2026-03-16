import type { Express } from "express";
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

export async function registerRoutes(app: Express): Promise<Server> {
  app.post('/api/support', (req, res) => {
    const { userId, username, category, message, contactEmail } = req.body;

    if (!message || !category) {
      return res.status(400).json({ error: 'category and message are required' });
    }

    const ticket: SupportTicket = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
      userId: userId || 'anonymous',
      username: username || 'anonymous',
      category,
      message,
      contactEmail: contactEmail || undefined,
      createdAt: Date.now(),
      status: 'open',
    };

    supportTickets.push(ticket);
    console.log(`[Support] New ticket #${ticket.id} — ${category} from ${username}`);

    return res.status(201).json({ ticketId: ticket.id, success: true });
  });

  app.get('/api/support', (req, res) => {
    return res.json({ tickets: supportTickets, total: supportTickets.length });
  });

  const httpServer = createServer(app);
  return httpServer;
}
