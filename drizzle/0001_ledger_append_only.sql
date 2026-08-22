-- Append-only enforcement for ledger_entries.
-- Run this AFTER drizzle-kit migrate (which runs 0000_*.sql).
-- Run in the Supabase SQL editor or via psql against DIRECT_URL.
--
-- These rules fire at the database level — no application code can bypass them.
-- Silent: UPDATE returns success but does nothing; DELETE returns success but removes nothing.
-- That is intentional — the application layer treats the ledger as append-only;
-- these rules are the enforcement layer, not an error path.

CREATE RULE ledger_no_update AS ON UPDATE TO ledger_entries DO INSTEAD NOTHING;
CREATE RULE ledger_no_delete AS ON DELETE TO ledger_entries DO INSTEAD NOTHING;
