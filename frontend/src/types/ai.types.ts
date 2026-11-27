export interface AIMessageItem {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  createdAt: string;
  suggestedDraft?: {
    title: string;
    category: string;
    priority: string;
    description: string;
  } | null;
}

export interface AIKnowledgeArticle {
  id: string;
  category: string;
  question: string;
  answer: string;
  keywords: string[];
  sourceDoc?: string | null;
}
