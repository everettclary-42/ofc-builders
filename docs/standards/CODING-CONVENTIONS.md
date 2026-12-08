# Coding conventions

Sanitized public version of the project's private development standards. Only the technical rules are kept.

## Repositories
- Every project gets its own private repository before its first build, and the work item records the repo URL.
- Never force-push. Feature work goes on branches and pull requests.
- A secret scan (gitleaks) runs before every push; a finding blocks the push.
- No secrets in code, logs, chat or email. Config comes from environment variables, with a committed `.env.example` holding placeholders only.

## Changes
- **Debugging: one change, then review.** Change one variable at a time and review the result before the next change.
- **Never change a shared script while a run series is active**, even in a gap in the lock; wait until the series is declared finished.
- **Back up first, verify live.** Any edit to a running system starts with a backup of what it replaces and ends with a live check.
- **Design targets are named in every build prompt**, so the builder aims at an explicit, reviewable spec.
- **Decision checklist.** For sliced work, every parent decision is listed verbatim and marked in-slice or deferred; the build carries it as a machine-readable decision file, and a build without one is refused.

## Documents
- Rules and standards documents are rev-controlled: a write must name the expected content hash and revision, and carries an approval reference.
- When a tool, gate or workflow changes, the workflow doc, the build document and the operating rules are updated in the same job.
