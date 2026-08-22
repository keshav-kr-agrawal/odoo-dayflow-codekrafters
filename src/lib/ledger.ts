import { and, eq, sql } from 'drizzle-orm';
import type { Db } from './db';
import { balanceProjections, ledgerEntries } from '@/db/schema';
import type { LedgerEntry, NewLedgerEntry } from '@/db/schema';

export type { LedgerEntry };

export interface BalanceMap {
  [account: string]: string; // numeric strings to avoid float precision
}

export interface ReconcileResult {
  ok: boolean;
  drifted: Array<{ account: string; projected: string; actual: string }>;
}

/**
 * Pure fold — no I/O. Computes balance per account from an ordered list of entries.
 * Returns a map of account → balance as numeric string (precision safe).
 */
export function foldLedger(entries: LedgerEntry[]): BalanceMap {
  const balances: Record<string, bigint> = {};
  for (const entry of entries) {
    const key = entry.account;
    // delta is stored as numeric string from postgres; scale by 100 to work in integers
    const scaled = BigInt(Math.round(parseFloat(String(entry.delta)) * 100));
    balances[key] = (balances[key] ?? BigInt(0)) + scaled;
  }
  // Convert back to decimal strings with 2dp
  const result: BalanceMap = {};
  for (const [key, value] of Object.entries(balances)) {
    const sign = value < BigInt(0) ? '-' : '';
    const abs = value < BigInt(0) ? -value : value;
    const whole = abs / BigInt(100);
    const frac = abs % BigInt(100);
    result[key] = `${sign}${whole}.${String(frac).padStart(2, '0')}`;
  }
  return result;
}

/**
 * Appends one ledger entry and rebuilds the balance projection in one transaction.
 * Uses the same DB transaction so projection is never stale.
 */
export async function appendEntry(db: Db, entry: NewLedgerEntry): Promise<LedgerEntry> {
  return await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(ledgerEntries)
      .values(entry)
      .returning();

    if (!inserted) throw new Error('Ledger insert returned no row');

    // Re-fold all entries for this subject+account up to effective_on
    const history = await tx
      .select()
      .from(ledgerEntries)
      .where(
        and(
          eq(ledgerEntries.tenant_id, entry.tenant_id as string),
          eq(ledgerEntries.subject_id, entry.subject_id as string),
          eq(ledgerEntries.account, entry.account),
        )
      )
      .orderBy(ledgerEntries.effective_on, ledgerEntries.id);

    const balances = foldLedger(history);
    const balance = balances[entry.account] ?? '0.00';
    const asOf = String(entry.effective_on).slice(0, 10);

    await tx
      .insert(balanceProjections)
      .values({
        tenant_id:     entry.tenant_id as string,
        subject_id:    entry.subject_id as string,
        account:       entry.account,
        as_of:         asOf,
        balance,
        last_entry_id: inserted.id,
      })
      .onConflictDoUpdate({
        target: [
          balanceProjections.tenant_id,
          balanceProjections.subject_id,
          balanceProjections.account,
          balanceProjections.as_of,
        ],
        set: { balance, last_entry_id: inserted.id },
      });

    return inserted;
  });
}

/**
 * Re-folds the full ledger from zero and compares against stored projections.
 * Returns ok=true when all projections match, or lists drifted accounts.
 */
export async function reconcile(
  db: Db,
  tenantId: string,
  subjectId: string,
): Promise<ReconcileResult> {
  const [history, projections] = await Promise.all([
    db
      .select()
      .from(ledgerEntries)
      .where(
        and(
          eq(ledgerEntries.tenant_id, tenantId),
          eq(ledgerEntries.subject_id, subjectId),
        )
      )
      .orderBy(ledgerEntries.effective_on, ledgerEntries.id),

    db
      .select()
      .from(balanceProjections)
      .where(
        and(
          eq(balanceProjections.tenant_id, tenantId),
          eq(balanceProjections.subject_id, subjectId),
        )
      ),
  ]);

  // Find the latest projection per account
  const latestProjected: Record<string, string> = {};
  for (const p of projections) {
    const key = p.account;
    if (!latestProjected[key] || p.as_of > (latestProjected[key + ':date'] ?? '')) {
      latestProjected[key] = p.balance;
      latestProjected[key + ':date'] = p.as_of;
    }
  }

  const actual = foldLedger(history);
  const drifted: ReconcileResult['drifted'] = [];

  const accounts = new Set([...Object.keys(latestProjected), ...Object.keys(actual)].filter(k => !k.endsWith(':date')));
  for (const account of accounts) {
    const proj = latestProjected[account] ?? '0.00';
    const act = actual[account] ?? '0.00';
    if (proj !== act) {
      drifted.push({ account, projected: proj, actual: act });
    }
  }

  return { ok: drifted.length === 0, drifted };
}
