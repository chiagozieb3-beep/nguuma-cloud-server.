# NEXORA architecture and release gates

## Product model

NEXORA is designed as a custodial, administrator-operated platform. Customers may submit deposit, manual-trade, investment-allocation, and withdrawal requests. An administrator reviews each request. A customer-visible balance must come from a trusted ledger, never from browser storage or a client-submitted amount.

## Required trust boundaries

- Browser: presentation only. Never holds Wix app secrets, private keys, signing keys, admin tokens, or privileged CMS credentials.
- Member identity: verified on the server from the Wix-managed member session. Never accept a member ID supplied by a form as proof of identity.
- Admin identity: separately verified and role-authorized on every admin operation. A hidden route or UI flag is not authorization.
- Persistence: server-only access to the private CMS collections. The seven current collections are ADMIN-only; customer browser code must not write to them.
- Ledger: every balance movement must be an immutable, uniquely referenced ledger entry. Updates must be atomic and idempotent; a request must never be processed twice.
- External chain: a submitted transaction hash is a claim, not proof of receipt. Deposits are credited only after independent chain verification and administrator approval.
- Withdrawals: do not mark processed until the actual transfer has been independently verified.

## Existing Wix collections

The current Wix site contains:
- NxCustomerProfiles
- NxWalletBalances
- NxDepositRequests
- NxTradeRequests
- NxInvestmentAllocations
- NxWithdrawalRequests
- NxLedgerEntries

All seven collections currently have ADMIN read/insert/update/remove permissions. Their schemas were inspected through a read-only Wix API request. No customer records were created or modified during this work.

## Suggested request lifecycle

- Deposit: SUBMITTED -> UNDER_REVIEW -> APPROVED or REJECTED. Approval requires independent on-chain receipt verification and a unique transaction/network reference. Only then may a credit ledger entry be posted.
- Manual trade: SUBMITTED -> UNDER_REVIEW -> APPROVED -> EXECUTED or REJECTED. The administrator records actual quantity, execution price, fees, and execution evidence. No execution is simulated as real.
- Investment allocation: REQUESTED -> APPROVED -> ACTIVE -> CLOSED. Terms, fees, risk disclosures, maturity and any return calculation must be defined and legally reviewed before activation.
- Withdrawal: SUBMITTED -> UNDER_REVIEW -> APPROVED -> PROCESSING -> PROCESSED or FAILED. Funds must be reserved before approval, and released on rejection/failure. A successful status requires transfer evidence.

## Required backend operations

Implement server-side functions for:
1. getMyProfile()
2. getMyBalances()
3. submitDepositRequest()
4. submitTradeRequest()
5. requestInvestmentAllocation()
6. submitWithdrawalRequest()
7. getMyTransactionHistory()
8. adminListPendingRequests()
9. adminReviewRequest()
10. adminPostLedgerEntry()
11. adminReconcileBalance()

Every customer operation derives the member ID from the authenticated session. Every admin operation checks an explicit administrator role. Validate asset/network pairs, positive finite decimal amounts, request ownership, status transitions, and duplicate references. Use integer base units or decimal-safe arithmetic; never use floating-point math for money.

## Release gates

This repository currently contains a plain Astro scaffold, not a Wix-managed Astro project. Wix's managed Astro integration is required for the supported automatic member authentication, private app OAuth handler, and Wix-hosted extensions. A complete Wix-managed project must be generated/attached through the Wix CLI in the authenticated Codespace, then committed to this repository. The generated private app configuration and environment variables must remain secret.

Do not deploy this scaffold as a production finance service. Do not enable deposits, custody, trading, investment allocation, or withdrawals until the Wix-managed backend, security tests, reconciliation controls, custody arrangements, and applicable legal authorisations have been independently verified.
