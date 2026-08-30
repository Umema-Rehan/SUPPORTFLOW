export type UserRole = 'customer' | 'agent' | 'admin';

export type TicketStatus = 'New' | 'Assigned' | 'In Progress' | 'Resolved';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TicketCategory =
  | 'Billing'
  | 'Technical'
  | 'Account'
  | 'Feature Request'
  | 'General';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  department?: string;
}

export interface AITriageResult {
  suggestedCategory: TicketCategory;
  suggestedPriority: TicketPriority;
  summary: string;
  sentiment: 'Positive' | 'Neutral' | 'Frustrated' | 'Urgent' | 'Negative';
  urgencyReasoning: string;
  confidenceScore: number;
  suggestedDraftReply?: string;
  status: 'pending_review' | 'accepted' | 'edited' | 'manual_fallback';
  reviewedByAgentId?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  editedFields?: {
    category?: TicketCategory;
    priority?: TicketPriority;
    summary?: string;
  };
  similarTicketIds?: string[];
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'agent' | 'admin' | 'system';
  senderAvatar?: string;
  content: string;
  timestamp: string;
  isInternalNote?: boolean;
  isAIAssistant?: boolean;
}

export interface TicketActivity {
  id: string;
  action: string;
  performedBy: string;
  timestamp: string;
  details: string;
}

export interface Ticket {
  id: string; // e.g., "SF-1042"
  customerId: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assignedAgentId?: string;
  assignedAgentName?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  resolutionNote?: string;
  aiTriage: AITriageResult;
  messages: TicketMessage[];
  activityLog: TicketActivity[];
  unreadCustomerCount?: number;
  unreadAgentCount?: number;
}

export interface DashboardStats {
  totalTickets: number;
  newTickets: number;
  assignedTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  avgResolutionTimeMinutes: number;
  aiTriageAccuracyRate: number;
  categoryBreakdown: Record<string, number>;
  priorityBreakdown: Record<string, number>;
  agentWorkloads: Array<{
    agentId: string;
    agentName: string;
    assignedCount: number;
    resolvedCount: number;
  }>;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  ticketId: string;
  read: boolean;
  type: 'ticket_created' | 'message_received' | 'status_changed' | 'ai_triaged';
}
