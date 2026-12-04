# crctl test 补齐 outbox 测试事实事件并清理死白名单规则 - 技术设计

## Context

在 Multica `ce3aa7885` × Tools `8c07e834` 的双仓隔离联验中，`code-implementation` 正常跑过登记、需求、设计、开发计划、`workspace-freshness`、`implement-code`、`write-test-report`（`crctl test` 成功执行命令并原子发布 `test-report.md`、`traceability.yml`、`review-loop.yml` 及 `test-evidence/cmd-*.log`），但 Run 卡死在 `write-test-report` 等待 `review_evidence / test_facts`（服务端 `stage=test` 事件为 0）。

### 现有系统与已核实跨仓边界

1. **Tools 现状**：
   - 多仓模式下 CR 分支工作区事件统一经 `{installRoot}/.crctl/outbox/*.json` 投递；`crctl.mjs` 已具备 `emitOutboxEvent`、`emitOutboxEventOnce`、`buildOutboxEvent` / `buildOutboxComparable`（`lib/outbox-contract.mjs`）和 `pending:` 占位 SHA 跨语言约定（`pendingCommitSha()`）。
   - `crctl.mjs#cmdTest` 当前只调用 `testCr(ctx, { cr, workspace: dataWs, planPath: flags.plan })` 并输出 `ok(result)`，未发任何 outbox 事件。
   - `skills/shared/controlled-shell/rules.json` 的 `git[sub="show"].shapes` 仍保留第 5 条 `trace.tests[.yml|.yaml|.json]` 放行规则（Tools 从未产出此类文件），`controlled-shell/SKILL.md`、`CUSTOM.md#CUSTOM-TODO-017` 和 `controlled-shell-rules.test.mjs` 仍与该死规则同步。
2. **Multica 消费契约（已在 Multica 仓就绪，本 change 不改 Multica）**：
   - `gate_projection.go#applyReview` 消费 `event_kind="review"`，以 `reviewEventPayload { cr-id, stage, verdict, attempt, repair-target }` 解析；当 `stage="test"` 且 `verdict` 为空（省略）时走 `factsOnly = true` 分支，将原始 payload JSON 合并写入 `pipeline_node_run.detail`。
   - `runner_code.go#codeTestFacts` / `validCodeTestFacts` 直接读取 `test-status` 及 `commands[{ commandDigest, exitCode, timedOut, sourceRevision }]`。
   - `crsync.go#projectableSha` 将 `pending:` 前缀排除在 `cr.projected_commit` 之外；`cr_sync_event` 以 `(workspace_id, cr_id, commit_sha, event_kind)` 唯一键去重。
   - `daemon/crevents.go#scanOutboxDir` 按文件名字典序扫描 `{installRoot}/.crctl/outbox/*.json`（依赖 ISO 时间戳前缀保序）。
   - `pkg/gitguard/gitguard_test.go:422` 直接加载 Tools 真实 `rules.json` 并断言 `git show --name-only --format= <40hex>` 放行；`crevents_test.go:997` 断言 `test-report.md` 放行。
3. **约束与边界**：
   - 仅改 Tools 仓库，不改 Multica 仓库、既有 active change 或原隔离现场。
   - 最小完整、优先复用、不增事件类型/新模块/新 flag/自动 `git commit`/`trace.tests*` 副本，不引入对抗性防篡改或冗余校验。

---

## Decisions

### 1. 发射接缝：`buildTestResponse` 透出 `inputDigest`，在 `cmdTest` 统一调用 `emitOutboxEventOnce`

**方案**：
- `lib/workspace-transactions.mjs#testCr` 保持函数签名 `export async function testCr(ctx, { cr, workspace, planPath })` 与尾部结构完全不变；在 4 处 `buildTestResponse(...)` 调用点（正常写入完成、同 `inputDigest` 幂等重放、带 write-set manifest 的中断恢复、无 manifest 的旧 `written` 恢复）均透传已有局部变量 `inputDigest`。
- `buildTestResponse` 在返回对象中新增 `inputDigest` 字段（与已有 `commandDigest` 同级）。
- `crctl.mjs#cmdTest` 在 `const result = await runTxAsync(testCr(...))` 成功返回后，直接从内存 `result` 构造并调用 `emitOutboxEventOnce(dataWs, ev)`，再将 `outbox` 字段并入输出 `ok({ ...result, outbox })`。
- **硬约束**：
  - `testCr` 前置校验失败、命令启动失败（`TEST_EXECUTABLE_INVALID`）、锁冲突、输出溢出（`ENOBUFS`）或 journal 损坏均在 `runTxAsync` 处 `fail()` 中止，绝不到达 `emitOutboxEventOnce`（零误报 outbox 事件）。
  - `crctl test` 不自动执行 `git commit`，不新增 `trace.tests*` 文件。
  - `emitOutboxEventOnce` 失败（含 `CRCTL_OUTBOX_FAIL` 故障注入）仍沿用 `emitOutboxEvent` 既有行为：向 `{installRoot}/.crctl/audit.log` 写 `EMIT_FAILED` 审计记录并返回 `null`，不改变 `crctl test` 的退出码与主返回结果。

**为什么**：
- 既有内存沙箱单测 `test-cr-read-memory.test.mjs:25` 以精确字面量 `'export async function testCr(ctx, { cr, workspace, planPath }) {'` 到 EOF 切片提取 `testCr`，且 `test-cr.test.mjs:196` 也在无 outbox mock 的 VM 沙箱里运行 `testCr`；保持 `testCr` 签名和内部不引入外部发射符号，零破坏既有 VM 测试。
- 全部 4 条成功/恢复/幂等返回路径汇聚到 `cmdTest` 单一发射点：既不会漏发恢复路径，也能在首次 outbox 落盘失败后经幂等重放自动补发。
- `inputDigest` 本就是 `testCr` 事务身份的确定性摘要（覆盖 `commandDigest + resultMetadata + tester + ownerAssignedAt`），透出复用无须二次哈希。

**备选方案及排除原因**：
- 备选 A（在 `testCr` 签名注入可选 `emitTestEvent` 回调）：改变 `testCr` 函数签名会导致 `test-cr-read-memory.test.mjs` 的精确字面量切片失败，且需在 `testCr` 内 4 处返回路径重复或包装发射逻辑，增加非必要改动面。
- 备选 B（仅在 `result.changed === true` 时发射）：若第 1 次执行写盘成功但 outbox 失败（如磁盘抖动或 `CRCTL_OUTBOX_FAIL`），幂等重放（`changed: false`）将永远无法补发；无条件走 `emitOutboxEventOnce` 兼顾本地去重与自愈补发。

### 2. Outbox 事件结构、确定性去重键与幂等语义

**方案**：
- 在 `cmdTest` 发射的事件严格采用以下结构（`dedup_name` 保持未设置，沿用时间戳前缀命名）：
  ```js
  const outbox = emitOutboxEventOnce(dataWs, {
    event_kind: 'review',
    cr_id: cr,
    commit_sha: `pending:test:${result.attempt}:${result.inputDigest.slice(0, 16)}`,
    actor: identity(dataWs),
    payload: {
      'cr-id': cr,
      stage: 'test',
      attempt: result.attempt,
      'test-status': result.status,
      commands: result.commands.map((c) => ({
        commandDigest: result.commandDigest,
        exitCode: c.exitCode,
        timedOut: c.timedOut,
        sourceRevision: c.sourceRevision,
      })),
    },
  });
  ```
- **硬约束**：
  - `event_kind` 固定 `"review"`；`payload.stage` 固定 `"test"`；省略 `payload.verdict` 以命中 Multica `applyReview` 的 `factsOnly = true` 路径。
  - `commit_sha` 固定 `pending:test:${attempt}:${inputDigest.slice(0, 16)}`：以 `pending:` 为前缀确保不污染 `cr.projected_commit`；含 `attempt` 与 `inputDigest` 前 16 位确保同输入重放键相同、第 2 轮自修复键不同（不被服务端 `(workspace_id, cr_id, commit_sha, event_kind)` 唯一键吞掉）。
  - `payload` 与 `commands[]` 100% 从 `result` 内存对象构造，不读取或二次解析 `test-report.md`、`traceability.yml` 或 `review-loop.yml`。
  - `commands[i].exitCode` 忠实保留内存值（成功为 `0`、失败为非零整数、超时/信号终止为 `null`），`timedOut` 为布尔值，`sourceRevision` 为对应代码仓 HEAD SHA，`commandDigest` 为计划级 `result.commandDigest`。
  - 不设置 `dedup_name`：保持 `${ts}-${cr}-review-pendingt.json` 时间戳前缀文件名以维持 daemon `scanOutboxDir` 的字典序投递顺序；本地同输入去重完全由 `emitOutboxEventOnce` 通过 `outbox-contract.mjs#buildOutboxComparable` 扫描 `.crctl/outbox/*.json` 完成（命中等价事件返回原文件名、不写新文件）。
  - `dataWs` 经 `deriveInstallRoot(dataWs)` 解析到 `{installRoot}/.crctl/outbox/`，与多仓 CR worktree 场景下所有其他 `crctl` outbox 事件落点一致。

**为什么**：
- 载荷每个键名与类型与 Multica `gate_projection.go#reviewEventPayload` 和 `runner_code.go#codeTestFacts` / `codeTestFactCommand` 一一对应。
- 复用既有 `emitOutboxEventOnce` + `outbox-contract.mjs` 唯一去重比较事实源，不新增去重协议，不破坏时间戳排序。
- 若 daemon 尚未消费旧 outbox 文件，幂等重放由 `emitOutboxEventOnce` 本地复用原文件（零新增文件）；若 daemon 已消费旧文件，再次落盘携带同一确定性 `commit_sha`，服务端 `cr_sync_event` 唯一键 `ON CONFLICT DO NOTHING` 天然幂等。

**备选方案及排除原因**：
- 备选 A（使用随机 `pendingCommitSha()`）：同输入重放会生成不同 `commit_sha`，破坏 `emitOutboxEventOnce` 本地比较与服务端唯一键去重。
- 备选 B（设置固定 `dedup_name` 如 `test-${cr}-${attempt}.json`）：文件名失去 ISO 时间戳前缀，会改变 `scanOutboxDir` 字典序排列，与 `review-record` 既有约定不一致。
- 备选 C（从已写入的 `test-report.md` 二次解析构造 payload）：增加无意义解析耦合与漂移风险，违反直接取内存结果原则。

### 3. 清理 `controlled-shell` 死白名单 `trace.tests*` 并保留仍被依赖的形状

**方案**：
- `skills/shared/controlled-shell/rules.json`：仅从 `git[sub="show"].shapes` 删除第 5 条 `^[0-9a-f]{40}:change-requests/CR-(?:[A-Z][A-Z0-9]{1,7}-)?[0-9]{4}-[0-9]{3,}/trace\\.tests(?:\\.yml|\\.yaml|\\.json)?$`。
- **硬约束**：
  - 保留 `git[sub="show"].shapes` 其余 4 条形状（`review-annotations/(requirement|sdd|dev-plan|code).yml`、`_backlog.yml|_history.yml|cr.md`、`--name-only --format= <40hex>`、`test-report.md`），保留 `callers: ["*"]`，不改动 `rules.json` 的其他子命令、`forbiddenFlags` 与 `protectedPaths`。
  - 同步更新 `skills/shared/controlled-shell/SKILL.md`（`show` 行改为 4 种形状并移除 `trace.tests`，版本历史追加 `v0.3.1` 记录）。
  - 同步更新 `CUSTOM.md` 第 24 行 `CUSTOM-TODO-017`（改为 4 种形状并移除 `trace.tests` 说明）。
  - 同步更新 `skills/shared/crctl/scripts/test/controlled-shell-rules.test.mjs`：从 `ALLOW` 移除 5 条 `trace.tests*` 样本，将 `trace.tests`、`trace.tests.yml`、`trace.tests.yaml`、`trace.tests.json` 及账本 KEY 形式 `CR-AFP-2026-1000/trace.tests.yml` 加入 `DENY`，保持 2 个顶层测试（`TCCSS001` / `TCCSS002`）以契合 `gate-registry.json` 基线。

**为什么**：
- `trace.tests*` 是 Tools 从未产出的假格式，且 Multica 侧已移除其 commit-scan 逻辑，无任何合法消费者。
- `--name-only --format= <40hex>` 已实证被 Multica `pkg/gitguard/gitguard_test.go:422` 直接针对真实 `rules.json` 断言，删掉会直接破坏 Multica 单测。
- `test-report.md` 是 `crctl test` 产出的真实 CR 产物，且兼容 `crevents_test.go:997` 断言，保留零风险；同时满足 `cr-id-format.test.mjs:66`（`show.shapes.length >= 2`）与 `pipeline-structure.test.mjs:339`（`show.callers = ['*']`）。

**备选方案及排除原因**：
- 备选 A（一并删除 `--name-only --format=` 和 `test-report.md`）：直接破坏 Multica `pkg/gitguard/gitguard_test.go:422`，且存在破坏 `crevents_test.go:997` 的风险。

### 4. 变更范围表与回归测试矩阵（对齐 EXP-2026-0002 / 0003 / 0004）

| 文件 | 改动内容 |
|------|----------|
| `skills/shared/crctl/scripts/lib/workspace-transactions.mjs` | `buildTestResponse` 增加 `inputDigest` 字段；`testCr` 内 4 处调用透传 `inputDigest`（函数签名与 EOF 位置不变） |
| `skills/shared/crctl/scripts/crctl.mjs` | `cmdTest` 在 `testCr` 成功后调用 `emitOutboxEventOnce(dataWs, ...)` 并返回 `{ ...result, outbox }` |
| `skills/shared/controlled-shell/rules.json` | 删除 `git[sub="show"].shapes` 中 `trace.tests*` 规则，其余字段逐字节不变 |
| `skills/shared/controlled-shell/SKILL.md` | 更新 `show` 行形状说明（5 → 4 种）及版本历史 |
| `CUSTOM.md` | 更新 `CUSTOM-TODO-017` 中 `git[sub=show].shapes` 描述（5 → 4 种，去掉 `trace.tests`） |
| `skills/shared/crctl/scripts/test/controlled-shell-rules.test.mjs` | `trace.tests*` 从 `ALLOW` 移至 `DENY`，保持 `--name-only --format=` 与 `test-report.md` 在 `ALLOW` |
| `skills/shared/crctl/scripts/test/test-cr.test.mjs` | 新增以 ASCII 令牌（`TCTOB001`–`TCTOB005`）命名的 E2E 测试，覆盖 pass、block（含非零与超时）、同 `inputDigest` 幂等重放、第 2 轮自修复、前置/启动失败零发射及 `CRCTL_OUTBOX_FAIL` 审计降级 |
| `skills/shared/crctl/scripts/test/gate-registry.json` | 同步 `test-cr.test.mjs` 顶层用例基线计数（31 → 实际新增后计数），避免 `suite-gate.mjs` 漂移 |

---

## Architecture

```text
crctl test <CR> --plan <tmp-plan.json> --workspace <crWs>
  │
  ├─ 1. cmdTest (crctl.mjs)
  │     ├─ 参数校验 (--plan 必填，拒绝 --cmd/--cwd/--timeout)
  │     ├─ ctx = resolveRepositories(ws)
  │     ├─ dataWs = authorityWorkspace(ws, cr, ...)
  │     └─ result = await runTxAsync(testCr(ctx, { cr, workspace: dataWs, planPath }))
  │           │
  │           ├─ [校验失败 / 启动失败 / 锁冲突 / ENOBUFS] ─▶ throw TxError ─▶ fail() (exit 1, 无 outbox)
  │           └─ [正常写入 / 幂等重放 / 崩溃恢复] ─▶ buildTestResponse({ ..., inputDigest })
  │
  ├─ 2. emitOutboxEventOnce(dataWs, {
  │        event_kind: "review",
  │        cr_id: cr,
  │        commit_sha: "pending:test:<attempt>:<inputDigest[0..16]>",
  │        actor: identity(dataWs),
  │        payload: {
  │          "cr-id": cr,
  │          stage: "test",
  │          attempt,
  │          "test-status": "pass" | "block",
  │          commands: [{ commandDigest, exitCode, timedOut, sourceRevision }]
  │        }
  │     })
  │     ├─ 扫描 {installRoot}/.crctl/outbox/*.json (buildOutboxComparable)
  │     │    ├─ 命中等价事件 ─▶ 返回原文件名 (零新文件)
  │     │    └─ 未命中 ─▶ 原子写 .tmp → rename {ts}-{cr}-review-pendingt.json
  │     └─ 落盘异常 ─▶ auditLog(installRoot, EMIT_FAILED) 返回 null (不阻塞主命令)
  │
  └─ 3. ok({ ...result, outbox })  (pass/block 均 exit 0，无 git commit，无 trace.tests*)
        │
        ▼ (Multica 既有消费者，本 change 不改动)
  daemon/crevents.go#scanOutboxDir ─▶ POST /api/daemon/cr-events
    ─▶ crsync.go#persistEvent (unique key: workspace_id, cr_id, commit_sha, event_kind; projectableSha 忽略 pending:)
    ─▶ gate_projection.go#applyReview (stage="test", verdict="" → factsOnly upsert detail)
    ─▶ runner_code.go#codeTestFacts / validCodeTestFacts
```

---

## Risks / Trade-offs

| 风险 | 缓解措施 |
|------|----------|
| 载荷字段或类型与 Multica `applyReview` / `codeTestFacts` 漂移 | 逐字段对齐 `reviewEventPayload`、`codeTestFacts`、`codeTestFactCommand`（含省略 `verdict` 触发 `factsOnly`），单测逐字段严格断言完整 outbox JSON |
| 同一输入重放写出重复 outbox 文件，或第 2 轮自修复键冲突被吞 | 使用 `pending:test:<attempt>:<inputDigest.slice(0, 16)>` 并通过 `emitOutboxEventOnce` 复用 `buildOutboxComparable` 去重；专测覆盖同 `inputDigest` 重放（文件数不变）与第 2 轮自修复（产生新文件且 `commit_sha` 不同） |
| 改动 `testCr` 破坏 `test-cr-read-memory.test.mjs` 或 `test-cr.test.mjs` VM 切片测试 | `testCr` 签名与 EOF 位置零改动，仅通过 `buildTestResponse` 透出 `inputDigest`；全量运行 `test-cr-read-memory.test.mjs` 与 `test-cr.test.mjs` 验证 |
| 清理 `rules.json` 误伤跨仓或其他单测断言 | 仅删 `trace.tests*` 一条，保留 `--name-only --format=`、`test-report.md`、`callers: ["*"]` 与其余条目；运行 `controlled-shell-rules.test.mjs`、`cr-id-format.test.mjs`、`pipeline-structure.test.mjs` 及全量套件验证 |
| 两个不同轮次在极罕见同毫秒内落盘导致时间戳文件名碰撞 | `crctl test` 每轮独立进程且需执行外部测试命令，跨轮耗时远超 1ms；不修改通用 `emitOutboxEvent` 命名规则，保持最小完整 |
