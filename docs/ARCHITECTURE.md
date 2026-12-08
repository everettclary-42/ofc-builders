# Architecture

This is a high-level, privacy-safe map of the system behind the demo: an AI assistant with durable memory that plans work and drives a headless, multi-environment build pipeline. Components are named with their roles only. No store contents, people or private hostnames appear here, and the boxes are abstract.

## 1. System map

```mermaid
flowchart LR
  subgraph STORES["Core bot data - all in Postgres"]
    MEM["Bot memory layer<br/>memory notes + handoffs"]
    HEART["The Heart of Eve<br/>versioned identity and values doc"]
    WIS["Wisdom Notes<br/>rules + lessons; sha/rev-checked,<br/>approval-ref writes"]
    MONO["Inner Monologue<br/>append-only reflective journal"]
    REL["Relationship Matrix<br/>per-person greeting and tone rules"]
    TASK["Living task list<br/>scratch-pad task rows"]
    CC["Control Center<br/>items, stage events, build_runs,<br/>proc_events, heartbeats; 8-stage lifecycle"]
  end
  PG[("Postgres<br/>single source of truth<br/>for persistent state")]
  FS[("File / object storage<br/>binaries only:<br/>media files, build outputs")]
  OWNER(("Owner"))
  EVE{{"Eve - the assistant<br/>reads Postgres at wake-up,<br/>plans and orchestrates work"}}
  LOOKUP["person-lookup tool<br/>queried at conversation start"]
  subgraph LOUNGE["Bot room - Lounge (draft)"]
    GW["Room gateway<br/>summons bots into a shared room"]
    PRES["Presence + thinking indicators"]
  end
  subgraph BUILD["Build pipeline"]
    ONX["Onyxia<br/>build shepherd bot"]
    BDF["Black Dragonfly<br/>build + test host<br/>Grok Build / Cursor CLI"]
  end
  subgraph ENVS["Environments"]
    DEV["dev"] --> TEST["TEST"] --> PROD["prod"]
  end
  MEM --> PG
  HEART --> PG
  WIS --> PG
  MONO --> PG
  REL --> PG
  TASK --> PG
  CC --> PG
  PG -->|wake-up load + live rows| EVE
  PG --> LOOKUP --> EVE
  EVE -->|rev-checked writes, appends,<br/>ledger rows| PG
  OWNER <-->|chat / voice| EVE
  EVE -->|ledger-first brief| ONX
  EVE <--> GW
  GW --- PRES
  ONX -->|dispatch| BDF
  BDF -->|compile + walk| DEV
  ONX -->|build_runs + proc_events| PG
  BDF -->|build outputs| FS
  OWNER -.->|explicit go| PROD
```

Rendered copies: [architecture.svg](architecture.svg) · [architecture.png](architecture.png) · source [architecture.mmd](architecture.mmd)

### Postgres is the single source of truth

All core bot infrastructure data lives in Postgres, which is the single source of truth for persistent state: the bot memory layer (memory notes and handoffs), Wisdom Notes, The Heart of Eve, the Inner Monologue, the Relationship Matrix, the Control Center rows (items, stage events, `build_runs`, `proc_events`) and the living task list (scratch-pad task rows). Each lives in its own schema behind least-privilege roles, for example a `memory` schema for notes and handoffs, a `core` schema for rev-controlled documents with sha and revision checks, a `people` schema for the relationship table and a `board` schema for the lifecycle and ledger, with narrow write roles such as a build-logging role that can only insert its own runs and events. The file system and object storage hold only large binary artifacts such as media files and build outputs. Drive copies are retired: nothing reads them and nothing falls back to them.

### Components

| Component | Role |
|---|---|
| **Bot memory layer** | Durable facts plus structured memory notes (handoffs, blockers, reflections) in Postgres; loaded at wake-up so work resumes with context. |
| **The Heart of Eve** | A versioned identity and values document; the assistant's stable sense of voice and priorities. |
| **Wisdom Notes** | Operating rules and lessons learned. Every write is rev-controlled: expected sha and rev must match, and each change carries an approval reference. |
| **Inner Monologue** | An append-only reflective journal; existing entries are never edited. |
| **Relationship Matrix** | The relationship data store behind the bot's awareness of the people it talks with: a Postgres table with one row per person. Generic column categories: display name, relationship to the owner, greeting and tone rules for company mode, and pointers to fact records. A person-lookup tool queries it at conversation start (rules once, then one row per named person). |
| **Eve (the assistant)** | Reads the stores at wake-up, talks with the owner by chat and voice, turns decisions into briefs, dispatches builds and reports status only from live ledger rows. |
| **Bot room / Lounge** *(draft)* | A real-time voice and text room where humans and their AI bots share a room, reached through a gateway with presence and thinking indicators. See [section 3](#3-bot-room--lounge-draft). |
| **Onyxia** | The build shepherd bot: takes a brief, opens the ledger row, drives the builder, logs every phase and asks the assistant before any promotion. |
| **Black Dragonfly** | The dedicated build and test host. Runs Grok Build and Cursor CLI headless compiles plus browser TEST walks; never the server that serves production. |
| **Control Center** | Postgres-backed lifecycle board: an 8-stage item lifecycle (Idea → Planning → Design → Build → TEST → Review → Prod → Done), the `build_runs` ledger, `proc_events` verbose logging and heartbeats. |
| **dev → TEST → prod** | Structural changes move sandbox → dev → TEST → prod; data writes land in prod. Only prod needs a human go. |

<!-- DRAFT – pending owner review: the Bot room / Lounge card is generic and structural only. -->

## 2. Deploy and test flow at a glance

```mermaid
flowchart LR
  B["Brief<br/>named design targets,<br/>decision checklist"] --> L[("Ledger row<br/>build_runs opened")]
  L --> D["Build on dev<br/>Black Dragonfly"]
  D --> G1{"Gates<br/>gitleaks secret scan<br/>leak check"}
  G1 -->|fail| X["Fix forward<br/>in the same build"]
  X --> D
  G1 -->|pass| W["Automated TEST walk<br/>signed-in browser walk"]
  W --> T["Auto-promotion to TEST<br/>backup of what it replaces"]
  T --> V{"Verify from the live row<br/>never from a heartbeat"}
  V --> H{{"Human approval<br/>owner's explicit go"}}
  H --> P["Prod deploy<br/>backup first, migration-parity gate"]
  P --> ID{"BUILD_ID in the build log<br/>matches the live build?"}
  ID -->|yes| OK["Release recorded,<br/>ledger row closed"]
  ID -->|no| RB["Automatic rollback<br/>+ alert"]
```

Rendered copies: [deploy-flow.svg](deploy-flow.svg) · [deploy-flow.png](deploy-flow.png) · source [deploy-flow.mmd](deploy-flow.mmd)

## 3. Bot room / Lounge (draft)

<!-- DRAFT – pending owner review -->

A real-time voice and text room app where humans and their AI bots share a room. Structure only:

```mermaid
flowchart LR
  H(("Human")) -->|sign-in| IAP["Identity-aware proxy<br/>identity from sign-in, no picker"]
  IAP -->|short-lived single-use token| ROOM
  subgraph ROOM["Room service"]
    OPS["Ops room<br/>work"]
    SOC["Social room<br/>casual"]
    MIX["Server-side mixer<br/>one audio stream +<br/>active-speaker metadata"]
    ROS["Live roster + 20-exchange<br/>continuity tail + thinking indicator"]
  end
  ROOM -->|per-seat HMAC-signed webhook<br/>or pull queue| BOT["Bot runtime<br/>e.g. Eve, Onyxia"]
  BOT -->|restricted single-command channel| ROOM
  BOT -->|time-boxed grant| WORK["Real work in the bot's own runtime<br/>receipts posted back"]
  ROOM -->|append-only transcript, 30-day retention| MEMS[("Memory layer archive")]
```

| Concern | Design |
|---|---|
| Rooms | Two rooms: an Ops (work) room and a casual social room, each with its own speaking policy. |
| Human entry | Through an identity-aware proxy; identity comes from the sign-in, not a picker. The browser only ever holds short-lived, single-use tokens; keys stay server-side. |
| Bot entry | Summoned by per-seat HMAC-signed webhooks that wake the bot's own runtime, or via a pull queue. A signed self-entry door has a replay window and a rate cap. Bots can never summon humans. |
| Bot output | A restricted single-command channel back into the room; bot text can be spoken with TTS. |
| Audio | A server-side mixer produces one stream with active-speaker metadata. Barge-in triggers only on real human speech, and only humans can end a room. |
| Awareness | A live occupant roster pushed to bots, a continuity tail of the last 20 exchanges, and a "thinking…" indicator. |
| Work | Real work runs in each bot's own runtime under a time-boxed grant, with receipts posted back to the room. |
| Records | Append-only transcripts, 30-day retention, then archived into the memory layer. |
| Cost | Daily and per-session cost caps. |
| Lifecycle | dev → TEST → prod through Control Center, with sealed prod releases. |

## Design principles

- **Ledger first.** A build doesn't exist until its `build_runs` row is open; every phase writes `proc_events`, and the row closes itself on swap or release.
- **Status truth.** Status comes from the build log plus the live BUILD_ID, never from a heartbeat. A heartbeat older than five minutes means stalled, and the cause is recorded before any relaunch.
- **Gated promotion.** dev → TEST is automatic after a passing walk; TEST → prod needs the owner's explicit go, a backup, schema-parity checks and a verified BUILD_ID, with rollback always available and never gated.
- **Rev-controlled knowledge.** Rules and identity documents change only through a writer that checks the expected sha and rev and records an approval reference.
- **Privacy by construction.** Secret scanning and a leak check gate every push and every deploy.

See [the standards](standards/) for the build, test and deploy rules in more detail.
