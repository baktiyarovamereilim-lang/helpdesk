export type TicketCategory =
  | 'ONEC_ERROR'
  | 'DATABASE_ISSUE'
  | 'INSTALLATION'
  | 'CONFIGURATION'
  | 'UPDATES'
  | 'TECH_SUPPORT'
  | 'OTHER';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type TicketStatus =
  | 'NEW'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'WAITING_CLIENT'
  | 'RESOLVED'
  | 'CLOSED';

export interface Attachment {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  sender: {
    id: string;
    fullName: string;
    role: string;
    avatarUrl?: string | null;
  };
  attachments?: Attachment[];
}

export interface TicketItem {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  companyId: string;
  clientId: string;
  assignedDeveloperId?: string | null;
  resolutionSummary?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  company: {
    id: string;
    name: string;
  };
  client: {
    id: string;
    fullName: string;
    email: string;
    phone?: string | null;
  };
  assignedDeveloper?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  messages?: TicketMessage[];
  attachments?: Attachment[];
  _count?: {
    messages: number;
    attachments: number;
  };
}
