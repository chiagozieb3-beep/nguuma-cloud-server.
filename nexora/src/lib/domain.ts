/**
 * NEXORA domain contracts.
 *
 * These types describe the intended server-side API. They do not perform
 * financial operations and must not be treated as a live balance source.
 */

export type RequestStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "PROCESSING"
  | "PROCESSED"
  | "FAILED"
  | "ACTIVE"
  | "CLOSED"
  | "EXECUTED";

export interface AssetAmount {
  asset: string;
  /** Decimal string to avoid binary floating-point money arithmetic. */
  amount: string;
}

export interface DepositRequest {
  id: string;
  memberId: string;
  asset: string;
  network: string;
  amount: string;
  transactionId: string;
  status: RequestStatus;
  submittedAt: string;
}

export interface ManualTradeRequest {
  id: string;
  memberId: string;
  side: "BUY" | "SELL";
  asset: string;
  amount: string;
  orderType: "MARKET" | "LIMIT";
  status: RequestStatus;
  executedQuantity?: string;
  executionPrice?: string;
  fee?: string;
  completedAt?: string;
}

export interface WithdrawalRequest {
  id: string;
  memberId: string;
  asset: string;
  network: string;
  amount: string;
  destinationAddress: string;
  status: RequestStatus;
  submittedAt: string;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  entryType: "DEPOSIT_CREDIT" | "TRADE_DEBIT" | "TRADE_CREDIT" | "INVESTMENT_RESERVE" | "INVESTMENT_RELEASE" | "WITHDRAWAL_RESERVE" | "WITHDRAWAL_DEBIT" | "RESERVE_RELEASE" | "FEE";
  asset: string;
  amount: string;
  referenceId: string;
  createdAt: string;
  adminActorId: string;
  notes?: string;
}

export interface Balance {
  asset: string;
  available: string;
  reserved: string;
}

/**
 * Server adapter contract. Implement only inside a Wix-managed Astro
 * server/extension runtime after authenticated member and admin identities
 * are available. Never import this into browser code as a data provider.
 */
export interface NexoraService {
  getMyBalances(memberId: string): Promise<Balance[]>;
  getMyDepositRequests(memberId: string): Promise<DepositRequest[]>;
  getMyTradeRequests(memberId: string): Promise<ManualTradeRequest[]>;
  getMyWithdrawalRequests(memberId: string): Promise<WithdrawalRequest[]>;
}
