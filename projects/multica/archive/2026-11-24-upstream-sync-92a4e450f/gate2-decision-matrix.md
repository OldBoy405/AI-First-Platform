# Gate 2 Decision Matrix

## Scope

This matrix plans the three-way upstream sync without changing product code or advancing the STDD phase.

| Revision | Commit |
| --- | --- |
| BASE | `ff41e7a77010fcac63f9d1e7244161fe99b6b69e` |
| FORK code baseline | `dbe2bf0035c3e172b5484edc002e4cbfde1b6681` |
| FORK prepared first parent | `fa5b28c38000a089e575b13cf1be83c6eb76b562` |
| Previous UPSTREAM | `92a4e450fb5c7d1de40cd5656772f47a22c62096` |
| UPSTREAM | `b5e6204b00dd2a0896f73d1f458052910fc25c48` |

The exact intersection contains **244 paths**: BASE..FORK changes 1,100 paths and BASE..UPSTREAM changes 3,116 paths, using Git's default rename detection. The previous upstream changed 2,911 paths and intersected the fork at 242. All 242 previous rows remain; 95 of those paths changed again in the incremental upstream diff and are reviewed below. The only added intersection paths are `packages/views/locales/ru/squads.json` and `server/internal/daemon/terminal_report_queue_test.go`. The CSV has the original header, 244 unique rows, no missing or extra paths, only allowed decisions and no blank fields. Gate status is determined by current STDD approval records, not by this matrix.

All rows have stable ledger references, but attribution is **not fully closed for the new target**: #397 exists and is the related owner, yet does not currently register `ru/squads.json` or its `toolbar` field. Extend #397 in the candidate ledger before merge; this matrix does not itself change that ledger.

`none-located` means this review found no stable `CUSTOM-LEDGER.md` `#N` for the fork-specific behavior in that path. Literal path presence is not required: pinned diffs, `AIFIRST`/CR markers, neighboring implementations, test names, functional semantics, module indexes, the frontend customization inventory, and SQL/migration generation chains were all considered. Unsupported rows still block merge.

## Attribution results

| Measure | Rows |
| --- | ---: |
| Initial `none-located` | 111 |
| Replaced with evidence-backed references | 111 |
| Final `none-located` | 0 |
| Rows with one or more ledger references | 244 |
| New path with candidate ledger registration still required | 1 |

Only stable ledger IDs are cited; no ID was inferred from row order, cross-references, or malformed ledger entries. Generated files are attributed through their SQL/migration truth sources, locale files through the fork-added or modified key functionality, and tests through the implementation IDs they verify. New multi-ID references use semicolons; valid pre-existing comma-separated references and every previous decision were preserved. A numeric owner is not proof that every associated path and field is already registered: `ru/squads.json` remains pending under #397.

The previous 242-row closure added five logical increments as stable rows #396–#400 and mapped the remaining workflow-handoff signature adaptation to its existing presenter single-writer owner #22. The same logical IDs are attached to corresponding intersecting implementation or test paths, including cancelled-turn protocol/schema/task paths and Pi session invalidation in daemon and agent paths.

## Counts by decision

| Decision | Rows |
| --- | ---: |
| `regenerate` | 19 |
| `renumber-migration` | 1 |
| `union` | 117 |
| `reattach-hook` | 27 |
| `preserve-upstream` | 0 |
| `semantic-review` | 80 |
| **Total** | **244** |

No entire intersecting row is proven fully superseded by upstream. The Pi `#363` deadline is superseded only inside `server/pkg/agent/pi.go`; Windows pipes, shared output-drain budgeting, session invalidation, and skill delivery remain fork behavior, so that row is `semantic-review`, not whole-file `preserve-upstream`.

## Counts by area

| Area | Rows |
| --- | ---: |
| `ci-build` | 5 |
| `core-api` | 4 |
| `core-chat` | 2 |
| `core-issues` | 1 |
| `core-paths` | 5 |
| `core-platform` | 1 |
| `core-projects` | 2 |
| `core-realtime` | 3 |
| `core-shared` | 2 |
| `core-types` | 7 |
| `database-codegen` | 20 |
| `database-queries` | 8 |
| `desktop` | 4 |
| `desktop-build` | 1 |
| `e2e` | 1 |
| `localization` | 77 |
| `mobile` | 1 |
| `server-agent` | 5 |
| `server-cli` | 5 |
| `server-daemon` | 21 |
| `server-handler` | 18 |
| `server-inbox` | 1 |
| `server-integrations` | 1 |
| `server-migrations` | 1 |
| `server-protocol` | 2 |
| `server-realtime` | 2 |
| `server-security` | 2 |
| `server-service` | 8 |
| `server-taskfailure` | 2 |
| `views-auth` | 1 |
| `views-chat` | 7 |
| `views-dashboard` | 1 |
| `views-editor` | 4 |
| `views-inbox` | 3 |
| `views-issues` | 2 |
| `views-layout` | 4 |
| `views-modals` | 2 |
| `views-projects` | 2 |
| `views-search` | 3 |
| `views-shared` | 1 |
| `views-skills` | 1 |
| `web` | 1 |
| **Total** | **244** |

Risk totals are 11 `critical`, 69 `high`, 81 `medium`, and 83 `low`. `critical` identifies the named Gate 2 chains below; `high` identifies other authorization, lifecycle, privacy, data-shape, or broad rewrite risks.

## Critical rows

| Path | Decision | Required reconciliation |
| --- | --- | --- |
| `server/internal/handler/daemon.go` | `semantic-review` | Preserve strict execution authorization and runtime/workspace ownership. Authorization must precede cancellation side effects where required; reclaimed generations and lost responses remain fenced. |
| `server/internal/service/runtime_teardown.go` | `semantic-review` | Keep chat draft-restore deletion, then upstream wakeup deletion, then builder-draft deletion, then fork private system-carrier session deletion. Preserve `project_shared` Discussion sessions; any cleanup failure stops the sequence and rolls back the transaction. |
| `server/internal/daemon/daemon.go` | `semantic-review` | Read the execution claim before root preparation; run preflight before slot lease or directory wait; release every acquired resource on early returns. |
| `server/internal/service/task.go` | `semantic-review` | Preserve retry-child uniqueness and CR/presenter/execution controls while attaching the upstream enqueue lock. Do not weaken authorization or terminal settlement. |
| `server/internal/daemon/terminal_report_queue.go` | `semantic-review` | Fence on the generation/claim tuple, never task ID alone; release slots after retry exhaustion and keep health endpoints responsive. |
| `server/cmd/server/listeners.go` | `semantic-review` | Combine private `task:message`/`task:progress`, ownerless-event drop, `project_shared` workspace routing, and workspace lifecycle fanout with upstream recipient-scoped inbox and duplicate-reader routing. |
| `server/internal/handler/workspace_revoke.go` | `semantic-review` | Attach presenter-grant cleanup and post-commit socket disconnect to the shared removal/demotion path, including guest demotion; do not gate disconnect on an empty revocation result. |
| `server/internal/service/autopilot.go` | `semantic-review` | Retain the local-directory gate and accountable user's project-chat reuse/binding while incorporating upstream request-key idempotency, metering, locking, and webhook recovery. |
| `server/pkg/agent/pi.go` | `semantic-review` | Use upstream natural-exit cleanup instead of fork `#363`; retain Windows deadline-capable pipes, bounded reads, shared drain budget, `InvalidatePiSession`, and skill diagnostics. |
| `.github/workflows/ci.yml` | `union` | Union path scopes and jobs while preserving fork Windows/full-only policy, tool pinning, checkout/evidence gates, disposable DB wiring, and regular-only serialization. Keep `windows-execenv` `if: full` paired with `JOB_SCOPES: full`. |
| `scripts/ci-scope.test.mjs` | `union` | Combine scope and CI wiring coverage, including comment stripping, CRLF normalization, independent registration, and the fork Windows/full-only policy. |

The CSV supplies planned verification commands for each row. No direct runtime-teardown ordering test was located; that critical row uses the service package suite and still requires explicit order/failure-side-effect review.

## Mandatory semantic-review groups

These groups are not mechanical unions even when individual additions look additive:

- `packages/core/realtime/`: 3 rows covering auth-session generation guards, notification claim/release, guest behavior, collaboration URLs, and new event handlers.
- `packages/views/chat/components/`: 7 rows covering cancelled text, adapter isolation, wakeups, motion/timeline changes, recent-agent ordering, and archive advancement.
- `packages/views/inbox/components/`: 3 rows covering presenter routing, Team Agent/Discussion containers, and the upstream selection/tab/snooze/archive rewrite.
- `packages/views/issues/components/`: 2 rows covering presenter audit/source display and the upstream detail/collaboration/guest rewrite.

## Incremental upstream review

The following reviews the actual `92a4e450..b5e6204` changes to all 95 previously intersecting paths: 61 individually listed paths and 34 locale paths. Each keeps its original CSV decision and stable attribution; the reconciliation below is a planned requirement, not an implemented merge or test result. `union` still requires resolving same-key conflicts; `regenerate` means reconcile the sources first, then generate rather than hand-edit the output.

| Previously intersecting path | Incremental change and required reconciliation |
| --- | --- |
| `.github/workflows/ci.yml` | Playwright Docker image, host networking and checkout mount for E2E; retain fork Windows/full-only policy and CI gates. |
| `apps/desktop/src/main/index.ts` | Add `/chat` deep links alongside `/issue`; retain auth/session and notification gates. |
| `apps/mobile/components/inbox/detail-label.tsx` | Add app-tool quota labels alongside presenter labels. |
| `apps/mobile/locales/en/inbox.json` | Add app-call quota type, blocked and detail text; retain fork copy. |
| `apps/mobile/locales/zh-Hans/inbox.json` | Add app-call quota type, blocked and detail text; retain fork copy. |
| `packages/core/api/client.ts` | Add doc runs, app-call usage, wakeup timing and squad handoff/briefs; retain fork auth/client behavior and schema fallbacks. |
| `packages/core/api/schemas.test.ts` | Add blocking, handoff fallback/briefs and malformed snoozed-field tests; retain fork tests. |
| `packages/core/api/schemas.ts` | Add blocking, doc IDs, handoff/briefs, snoozed fields and billing app calls; retain fork compatibility and cancelled-turn schema. |
| `packages/core/realtime/use-realtime-sync.ts` | Add doc-task and blocker invalidation; retain auth-generation and notification guards. |
| `packages/core/types/agent.ts` | Add doc IDs and `doc_comment` kind; retain fork agent types. |
| `packages/core/types/chat.ts` | Add 256-codepoint preview contract and wakeup timing; retain cancelled-turn behavior. |
| `packages/core/types/events.ts` | Add `blockers_changed`; retain fork project/presenter events. |
| `packages/core/types/inbox.ts` | Add quota notice type and optional snoozed fields; retain presenter types. |
| `packages/core/types/index.ts` | Export blocker, wakeup, squad and billing types/constants alongside fork exports. |
| `packages/core/types/issue.ts` | Add optional detail-only `blocking` alongside fork issue fields. |
| `packages/views/editor/content-editor.tsx` | Add `mentionHideSquads`; retain fork editor behavior. |
| `packages/views/editor/extensions/index.ts` | Pass `hideSquads` to mention suggestions; retain fork extensions. |
| `packages/views/editor/extensions/mention-suggestion.tsx` | Hide squads for doc discussions; retain fork mention and quick actions. |
| `packages/views/inbox/components/inbox-detail-label.tsx` | Add app-call quota labels alongside presenter labels. |
| `packages/views/inbox/components/inbox-page.tsx` | Add snoozed/archive prefetch, quota notice and settled menu; retain presenter, Team Agent/Discussion routing and selection. |
| `packages/views/issues/components/issue-detail.test.tsx` | Cover header controls when sidebar closes; retain fork tests. |
| `packages/views/issues/components/issue-detail.tsx` | Replace separate waiting/duplicates with relations, add squad-handoff timeline and header controls; retain presenter audit/source and guest boundaries. |
| `server/cmd/migrate/main.go` | Add cleanup keys `749/751/753`; combine both cleanup maps with the fork `+89` migration plan below. |
| `server/cmd/server/router.go` | Add quota, doc runs, doc-agent comment authorization, squad briefs and wakeup PATCH; retain fork router hooks and authorization. |
| `server/internal/daemon/client.go` | Add doc capability, structured failure and no-tool proof/old-server downgrade; retain fork retired-session and recovery details. |
| `server/internal/daemon/daemon.go` | Add doc scope/provenance, Hermes steer and Trae proof; retain fork preflight, claims, slots and recovery. |
| `server/internal/daemon/daemon_test.go` | Add Trae proof and older-server cases; retain fork denial and runtime tests. |
| `server/internal/daemon/execenv/context.go` | Include doc ID in marker; retain fork context hooks. |
| `server/internal/daemon/execenv/execenv.go` | Add doc provenance/GC; retain local-directory and fork controls. |
| `server/internal/daemon/execenv/local_worktree.go` | Add doc-conversation identity; retain fork worktree ownership/isolation. |
| `server/internal/daemon/execenv/runtime_config_sections.go` | Add doc-discussion commands, output and workflow; retain fork prompt/skill constraints. |
| `server/internal/daemon/execenv/runtime_config_test.go` | Require doc brief to reply in discussion; retain fork config tests. |
| `server/internal/daemon/prompt.go` | Route `DocID` to doc prompt; retain fork pipeline/governance prompts. |
| `server/internal/daemon/terminal_report_queue.go` | Persist no-tool proof; retain generation/claim fencing and structured recovery. |
| `server/internal/daemon/types.go` | Add doc fields and no-tool proof alongside fork pipeline fields. |
| `server/internal/handler/agent.go` | Add doc task DTO/kind alongside fork execution carrier. |
| `server/internal/handler/chat.go` | Add task-token `requireChatOwnerAccess` and 256-rune preview; reconcile fork private/shared chat permissions. |
| `server/internal/handler/comment.go` | Add direct squad-handoff plan and dispatch; retain presenter single-writer/Discussion behavior. |
| `server/internal/handler/daemon.go` | Add squad briefing, doc claims, protocol fail request and doc-agent visibility; retain execution authorization, ownership, recovery and fencing. |
| `server/internal/handler/issue.go` | Add blocking dependents, blocked filter and blocker event; retain fork issue/CR behavior. |
| `server/internal/handler/workspace.go` | Delete quota periods while retaining fork workspace cleanup. |
| `server/internal/handler/workspace_delete_manifest_test.go` | Include quota table in the manifest; retain fork workspace deletion assertions. |
| `server/internal/inbox/registry.go` | Add quota type and muted squad final-result behavior alongside presenter notifications. |
| `server/internal/service/builtin_skills_test.go` | Doc-discussion replies are no longer all human-only; retain fork CRLF normalization tests. |
| `server/internal/service/retry_deferred_test.go` | Add Trae proof/no-proof cases; retain fork `TestMRecovery002`. |
| `server/internal/service/task.go` | Add doc task scope/retry, squad attribution/leader recovery and Trae guard; retain retry uniqueness and CR/presenter controls, and inspect the separate bulk retry path below. |
| `server/pkg/agent/agent.go` | Carry turn-ended error and no-tool proof in `Result` alongside fork agent contracts. |
| `server/pkg/db/generated/agent.sql.go` | Regenerate doc scans/serialization/retry, direct-squad recovery and `TaskPassedWorkOn` from reconciled sources. |
| `server/pkg/db/generated/autopilot.sql.go` | Regenerate doc-task scan fields from reconciled sources. |
| `server/pkg/db/generated/chat.sql.go` | Regenerate doc-task scan fields from reconciled sources. |
| `server/pkg/db/generated/chat_supplement.sql.go` | Regenerate doc-task scan fields from reconciled sources. |
| `server/pkg/db/generated/models.go` | Regenerate doc IDs/comment source, squad handoff and app quota/metering models, retaining fork source ownership. |
| `server/pkg/db/generated/runtime.sql.go` | Regenerate doc-task result scan fields from reconciled sources. |
| `server/pkg/db/generated/supplement.sql.go` | Regenerate Hermes provider and doc-task fields from reconciled sources. |
| `server/pkg/db/generated/task_cleanup.sql.go` | Regenerate doc-task cleanup scan fields from reconciled sources. |
| `server/pkg/db/generated/wakeup.sql.go` | Regenerate doc-task result scan fields from reconciled sources. |
| `server/pkg/db/generated/workspace_delete.sql.go` | Regenerate quota-period deletion from reconciled sources. |
| `server/pkg/db/queries/agent.sql` | Propagate doc fields to retries, serialize per-doc claims, select direct-squad leader recovery and `TaskPassedWorkOn`; retain fork CR columns and retry invariants before regeneration. |
| `server/pkg/db/queries/workspace_delete.sql` | Delete quota periods alongside fork workspace cleanup before regeneration. |
| `server/pkg/protocol/messages.go` | Add doc-comment capability and structured fail request carrying proof alongside fork protocol fields. |
| `server/pkg/taskfailure/classify.go` | Recognize Trae stream disconnect and refine generic/old-server reason; classification alone must not authorize retry. |

The following brace notation expands to each of `en`, `es`, `fr`, `ja`, `ko`, `ru`, `zh-Hans`, and `zh-Hant` separately (32 paths); the two explicit Russian paths make 34. Retain each existing `union` decision and fork-specific queue-full, Team Agent/Discussion, presenter and CR content where applicable.

| Previously intersecting locale paths | Incremental change and required reconciliation |
| --- | --- |
| `packages/views/locales/{en,es,fr,ja,ko,ru,zh-Hans,zh-Hant}/chat.json` | Add wakeup timing keys, remove `wakeup.limits_hint`, and change `message_list.failure.local_directory_missing` copy; reconcile retained fork keys against the final UI. |
| `packages/views/locales/{en,es,fr,ja,ko,ru,zh-Hans,zh-Hant}/inbox.json` | Add app-call quota messages and undo/unsubscribed keys; retain fork inbox/presenter copy. |
| `packages/views/locales/{en,es,fr,ja,ko,ru,zh-Hans,zh-Hant}/issues.json` | Add blocker/relations, squad handoff, app-call quota and waiting-marker keys; remove old waiting/add-row keys. Preserve applicable fork copy and Russian `few`/`many` plural forms. |
| `packages/views/locales/{en,es,fr,ja,ko,ru,zh-Hans,zh-Hant}/projects.json` | Add/reorganize resource-list keys and remove older keys. In **all eight**, fork and upstream independently added `resources.empty` with different values: fork says no resources are attached, upstream directs users to add a repo/local folder. Choose or merge copy according to the final resource-list UI and permissions; do not blindly take either value. |
| `packages/views/locales/ru/agents.json` | Add doc-run source labels; retain fork `actions:{}` parity object. |
| `packages/views/locales/ru/settings.json` | Add connected-app catalog/quota, revise account/admin and squad-handoff wording, and remove old category keys; retain fork `built_in_dialog:{}` parity object. |

### New intersection paths and Trae retry chain

- `packages/views/locales/ru/squads.json`: fork commit `d0a841ad0ffc5eb1d301a422849306ee55b57e7d` adds `toolbar:{}`; upstream adds `handoff.*` and changes the instructions description. Preserve both with `union`. This is parity/translation debt, not a finished translation. Its provenance matches #397, but that ledger row currently lists only `ru/agents.json` and `ru/settings.json`; **extend candidate ledger #397 to register this path and `toolbar` before merge**.
- `server/internal/daemon/terminal_report_queue_test.go`: keep fork `TestMRecovery003/004` covered by existing #146 (`CUSTOM-LEDGER.md:552`) and upstream `TestTerminalReportReplaysAfterDaemonRestart` carrying `noToolCallsStarted`. Preserve structured recovery and claim fencing as well as proof across persistence and restart.
- A recognized Trae prompt-stream disconnect is retryable only when there is appropriate evidence that no tool call began. In `traecli.go`, proof requires complete native original-turn history without uncertainty, reader error or cancellation, successful process exit and completed drain; `agent.Result` carries it. `daemon.go` additionally requires `result.NoToolCallsStarted && tools == 0`, clears proof after a fresh-session retry, and carries it in `TaskResult` and persisted/replayed terminal reports. `client.go` sends it in `TaskFailRequest` and downgrades a recognized `provider_network` disconnect without proof to `provider_server_error` for older servers. `handler/daemon.go` passes the request to `FailTaskWithTransition`, whose Trae-specific proof gate precedes retry eligibility and child creation. Planned coverage includes `TestTraecliDisconnectToolHistory`, `TestTraePromptStreamDisconnect`, `TestReportTaskResult_NonCompletedHitsFailEndpoint`, `TestTerminalReportReplaysAfterDaemonRestart`, and `TestFailTaskTraeDisconnectNeedsToolHistory`, in addition to the fork recovery tests.
- An independent bulk chain exists: runtime sweepers or `RecoverOrphanedTasks` → `HandleFailedTasks` → `MaybeRetryFailedTask` → `retryEligible`; the helper has no equivalent Trae proof field/guard. Static tracing shows recovery selects active/waiting tasks and writes `runtime_recovery`, not an already-failed `provider_network` row. A direct helper call with such a row may be eligible without proof, but no production caller reaching it has been established. An orphan recovery racing an undelivered terminal report is a hypothesis, not a reproduced bypass. Recheck the final combined chain and test any demonstrated reachable case without suppressing unrelated legitimate retries.

## Generated code and migrations

- All 19 intersecting files under `server/pkg/db/generated/` are `regenerate`; none may be hand-resolved. Their references identify SQL/migration ownership rather than registering generated code separately: task-column propagation maps to `#12`, `#22`, and `#55`; `project.settings` maps to `#17`; chat idempotency and its `created_at` override map to `#68`.
- `server/sqlc.yaml` maps through the `#68` generation chain. The aggregate `models.go` references cover the supported approval, CR, chat, drift, maturity, pipeline, presenter, project, skill, binding, notice, dispatch-root, and control structs. `CrExecutionActivation` and `CrExecutionConsumption` are now attributed to restored stable owners #171 and #172 respectively.
- All 77 locale JSON rows are `union`, with mobile parity checked separately from web/desktop parity. References follow key-level functionality: queue-full copy is `#17`, maturity/trend copy is `#46`, container/presenter copy is `#21`/`#22`, and French placeholder adaptations additionally cite `#107`. The new Russian squad parity path needs candidate-ledger registration as described above; `union` does not mean blindly accepting conflicting copy.
- No `server/migrations/*` file is in the exact path intersection. `server/cmd/migrate/main.go` is the intersection row that carries `renumber-migration`.
- Upstream adds `747–753`: squad handoff mode, app-call quota periods and their concurrent unique index, outcome/metering columns and their concurrent index, doc-discussion agent-run columns, and a concurrent doc-task queue index. Its cleanup keys `749`, `751`, and `753` must coexist with shifted fork keys. The proposed fork range move is outside the 244-row path set: move all 65 versions `665–729` by `+89` to `754–818`, preserving up/down pairs and order, updating both cleanup maps and all hook/condition references, and keeping each concurrent-index migration to one statement. The old plan's shifted `748/754/755/782` become `755/761/762/789`; these old shifted numbers are not the new upstream migrations.
- Renumbered fork `755/761` must recreate `issue_origin_type_check` with all eleven origin values and `762` must validate it. For a database already carrying fork `665–729`, static renumbering is insufficient: use independent equivalent isolated fixtures to demonstrate naïve full-range renaming fails at upstream `668`, and to verify the repair mapping 63 rows (`665–666`, `667–671`, `674–729`) by `+89`, preserving `applied_at` while legacy-prefixing old `672/673`, recording upstream `668` as applied/superseded, and replaying `761/762` to validate the eleven-value union. These are test/deployment-runbook requirements only; no deployed ledger is touched.
- Before any down SQL, hook, condition, or ledger mutation in a requested rollback range, preflight **every** origin predecessor constraint that the range will restore. If any rejects an existing origin, refuse the entire request and retain issue, comment, `project_chat_session`, and the complete `schema_migrations` including timestamps. Shifted `789` drops the project session table before `755`, so a guard at `755` alone is too late. Test `project_chat` and `project_discussion` independently, superseded `668` separately, and the existing `667` rejection of `weixin`. For compatible data, `762` restores 11 values NOT VALID, `761` restores 11 values validated, `755` restores 9 values validated, `668` restores 9 values NOT VALID, and `667` restores 8 values validated; re-up retains data where the selected range does not destroy it. Freeze business writes throughout rollback: the advisory migration lock does not block them. This is not an atomicity guarantee for unrelated execution failures, and compatible origins do not make the entire range data-preserving because `789` drops the project session table. The old `811–747` window is now `818–754`; its up/down/up round trip is planned only on an empty isolated database. Any operation on a business-data database requires separate assessment and authorization; earlier upstream versions remain applied.

## Fork-only promotion entry

`server/internal/handler/promotion.go` is not an intersecting path, but its former `CheckIssueCreateCapacity` dependency was removed globally by upstream commit `1ed474c97`. Proposed reconciliation follows upstream and does not restore an Issue-count limit only for promotion. Preserve ledger #79/#80 transaction, membership, idempotency and zero-residue contracts, and enforce private-project visibility before initial promotion and replay. The suspected private-project gap is a static finding in the old candidate, not a reproduced bypass; guest POST is already rejected by route middleware. CP-15 covers promotion access and transaction behavior, while code review checks the quota removal. This proposed behavior change requires Gate 1/2 reapproval.

## Verification status

The CSV commands and candidate checks in this matrix are **planned, not executed runtime evidence**. This refresh inspected the pinned Git diffs, existing ledger and locale keys read-only; it does not change the candidate ledger or worktrees. Structural checks reported by the matrix review cover the CSV header, 244 unique nonblank paths matching the pinned intersection, allowed decisions, MD/CSV counts, cited numeric ledger IDs, and coverage of the 95 incremental old paths. ID existence does not close the new #397 registration obligation. No new-target runtime tests, sqlc generation, merge, commits, database access, service operations or deployment were performed.

The related STDD documents must be synchronized and Gate 1/2 reapproved before execution or merge. Resolve the #397 registration and the bulk retry-chain question above as part of that candidate review; this matrix does not advance a Gate.

## Attribution closure

For the previous 242-path review, no CSV row remained `none-located` and no generated-model ownership residual remained. The former eight gaps were closed as follows; the new `ru/squads.json` registration remains outstanding as stated above.

| Path | Stable owner | Closure basis |
| --- | --- | --- |
| `packages/views/chat/components/chat-message-list.test.tsx` | #396 | Tests the explicit cancelled-turn kind, retained/copyable returned text, annotation-source exclusion, and stable answer-node identity. |
| `packages/views/chat/components/chat-message-list.tsx` | #18; #396 | Keeps existing message-flow ownership and adds the distinct cancelled-turn display/annotation behavior. |
| `packages/views/locales/ru/agents.json` | #397 | Registers the empty `actions` parity object as a locale-schema increment, not a completed translation. |
| `packages/views/locales/ru/settings.json` | #397 | Registers the empty `built_in_dialog` parity object under the same locale-schema increment. |
| `server/internal/daemon/runtime_mcp_test.go` | #398 | Registers Windows HOME/USERPROFILE isolation for MCP host-configuration tests. |
| `server/internal/service/builtin_skills_test.go` | #399 | Registers CRLF-to-LF normalization before strict frontmatter parsing in embedded-skill tests. |
| `server/internal/service/workflow_squad_handoff.go` | #22 | Reuses the existing presenter single-writer owner; the fork hunk only supplies the new upstream modifier default and adds no separate behavior. |
| `server/pkg/agent/pi_test.go` | #400 | Registers the AIFI-22 session-invalidation contract together with its implementation and daemon finalize call site. |

`server/pkg/db/generated/models.go` is complete through #171 (migration 645 activation) and #172 (migration 644 consumption). The restored #171–#178 rows also recover their original source paths in the M11 inventory, and #173/#174 now describe the actual mutex guard and correct client-to-server ownership chain.

This matrix does not itself approve or advance any Gate. Current approvals must be verified against the current proposal, design, specifications, and test plan before any worktree, sync branch, or merge is created.
