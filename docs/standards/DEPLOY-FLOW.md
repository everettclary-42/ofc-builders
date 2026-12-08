# Deploy flow

Sanitized public version of the private production-release standard.

| Stage | Guarantees |
|---|---|
| **dev** | Build plus automated checks, ledger row opened, verbose logging. |
| **TEST** | Automated walk; backup of what it replaces before the swap; verified against the build log and the live BUILD_ID, never a heartbeat. |
| **prod** | Explicit human go; backup before the swap; verified against the build log; build output cleaned up after prod is verified (never source, backups or rollbacks). |

## Production release rules
- Production is refused without a passing tester-walk proof for the **exact** TEST BUILD_ID. There is no override.
- It is also refused when the TEST build has no decision list.
- **Schema parity, fail-closed.** Cumulative schema and migration diffs must be included, and production migrations, schema, indexes and constraints must not lag TEST. Migrations are never auto-applied: back up the tables, apply, then a NULL-only backfill.
- **Disk preflight.** A free-space hard stop blocks the deploy; retention runs first, with hard caps on rollback copies.
- **Deploy truth.** A deploy is reported done only from the build log and the live BUILD_ID. Every deploy job includes the swap or promotion step; a build-only script is not a deploy.
- **Rollback** is always available and never gated. A mismatch triggers automatic rollback and an alert.
- **Deletion** of anything (folders, backups, images) needs an explicit go, a saved listing first and a written record.
