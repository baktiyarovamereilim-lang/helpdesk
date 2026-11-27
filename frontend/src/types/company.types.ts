export interface CompanyItem {
  id: string;
  name: string;
  bin?: string | null;
  contractNumber?: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL';
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  createdAt: string;
  _count?: {
    tickets: number;
    users: number;
  };
}
