# Build process

Sanitized public version of the private build guide.

## Where builds run
- Compiles and TEST walks run on a dedicated build host (Black Dragonfly), never on the server that serves production.
- Builds are serialized: one compile at a time on any shared host, enforced by a host build lock. Independent parallel builds need a logged reason.

## Steps
1. **Brief.** The assistant writes a ledger-first brief: named design targets, the decision checklist, acceptance checks.
2. **Ledger row.** A `build_runs` row is opened before any work; the build refuses to start without it.
3. **Identity check.** The builder confirms which identity and host it runs as.
4. **Isolate and back up.** Work happens in an isolated work directory; anything it replaces is backed up first.
5. **Compile on dev** with the chosen builder (Grok Build or Cursor CLI, headless), with phase progress markers.
6. **Verbose logging** (`proc_events`) is on for every build and walk, and logs always go to the production ledger, where the board reads them.
7. **Heartbeats** come from the status script while the build runs.
8. **Gates:** secret scan, leak check, unit tests.
9. **Close the row** on swap or release; the row records the result, never a guess.

## Rules
- **Bugs found in an actively testing build stay in that build.** New work items are only for bugs already in production.
- **Fix forward or rebuild** is decided explicitly and recorded.
- **Post-build CLI update.** After a build finishes, never mid-build, builder CLIs are updated to the newest official stable release and versions are recorded on the run row.
- **Stalled builds.** No heartbeat for more than five minutes means stalled: report it at once with the last heartbeat time, investigate, and record the cause on the row before any relaunch. No blind retries.
- **Stage before install.** New tools are staged and checked before they are installed into a live build path.
