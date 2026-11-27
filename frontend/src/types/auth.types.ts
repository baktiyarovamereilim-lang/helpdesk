export type Role = 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'CLIENT';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: Role;
  isActive?: boolean;
  companyId?: string | null;
  company?: {
    id: string;
    name: string;
    bin?: string | null;
    contractNumber?: string | null;
  } | null;
  invitation?: {
    codeMask: string;
    expiresAt: string;
    usedAt?: string | null;
    isRevoked: boolean;
  } | null;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}
