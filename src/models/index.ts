export enum Role {
  MEMBER = 'MEMBER',
  TREASURER = 'TREASURER',
  PRESIDENT = 'PRESIDENT',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  createdAt: number; // Timestamp in ms
}

export enum ObligationType {
  REG_FEE = 'REG_FEE',
  MONTHLY_DUE = 'MONTHLY_DUE',
  SPECIAL_LEVY = 'SPECIAL_LEVY',
  EMERGENCY = 'EMERGENCY',
}

export enum ObligationStatus {
  UNPAID = 'UNPAID',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
}

export interface Obligation {
  id: string;
  title: string;
  description: string;
  type: ObligationType;
  totalRequiredAmount: number;
  amountPaid: number;
  outstandingBalance: number;
  dueDate: number;
  status: ObligationStatus;
  memberId: string;
  createdAt: number;
}

export enum PaymentMethod {
  ONLINE = 'ONLINE',
  CASH = 'CASH',
  MANUAL_TRANSFER = 'MANUAL_TRANSFER',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  COMPLETED = 'COMPLETED',
}

export interface Payment {
  id: string;
  memberId: string;
  amount: number;
  date: number;
  method: PaymentMethod;
  status: PaymentStatus;
  referenceId?: string;
  receiptUrl?: string;
  linkedObligations: string[];
  verifiedBy?: string; // Treasurer ID
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: number;
  receiptUrl?: string;
  createdBy: string;
}

export interface LevyTemplate {
  id: string;
  name: string;
  description: string;
  amountPerMember: number;
  dueDate: number;
  targetGroup: string;
  allowPartialPayments: boolean;
}
