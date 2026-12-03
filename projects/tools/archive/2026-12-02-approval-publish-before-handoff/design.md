# 审批收尾先发布再交接 - 技术设计

## Context

`crctl approve --grant` 经 `approveAndAdvance`（`skills/shared/crctl/scripts/crctl.mjs` 约 L1668）把 `approval.yml` 与 `cr.md` 写进一次本地提交，随后立即发 status outbox 事件（`commit_sha` 取本地 HEAD）；没有任何发布。紧邻结果态重放（`approveWithGrant` 约 L2829 的 `grant-already-applied` 分支）经 `assertAdjacentApprove`、`assertResultLedgersCommitted` 直接返回 `changed=false`。本地「已批准」与远端「未发布」之间因此存在空窗：Multica 对账只读已发布分支，会把已批准覆盖回审批前。

可复用的现有机制（均已读码核实）：

- `controlledGit`（crctl.mjs）：固定 argv、`shell:false`、白名单（`skills/shared/controlled-shell/rules.json`）。`fetch origin <ref>`、`push origin <ref>`、`rev-parse --verify -q <ref>`、`merge-base --is-ancestor <sha> <sha>` 的形状均已放行，不需要扩白名单。
- `classifyCheckpointRemote`（`lib/workspace-transactions.mjs` L689）：`confirmed / create / pushable / advanced / diverged` 远端分类，`branchForCr` 给出 `requirement/{CR-ID}`。
- `resolveRepositories(ws)`（同文件 L109）：由 CR worktree 路径反解出 `ctx.cr / ctx.branch / ctx.installRoot`；`checkpointCr` 使用的 per-CR 锁 `checkpoint-{cr}` 以 `ctx.installRoot` 为根。
- 审批自身的 ledger 事务已覆盖提交前后崩溃的恢复（`beginLedgerCommand` / `finishLedgerTransaction` / `recoverLedgerCommand`）。

### 与 proposal 的偏差（读码核实，不改 proposal 范围）

1. **proposal 点名的「搭车」措辞多数并不存在。** 四个 approve Skill 与 `AGENT-SKILL-MATRIX.md` 均无该措辞，矩阵无需改。真实存在、需要对齐的位置是 `README.md` L65、`skills/sync/push-progress/SKILL.md` L9、`agents/dev-agent.md` L42–43、`agents/cr-coordinator-agent.md` L52、`agents/delivery-agent.md` 中「跨人工 gate 的首个节点…上一阶段尚未闭合的发布动作」一句、`ARCHITECTURE.md` L45（「approve 不受网络影响」）；四个 approve Skill 的「紧邻结果态重放…不重复 audit/commit/outbox」一行在补发布后不再准确。
2. **TTY 与 grant 的重放能力不对称。** TTY 同样调用 `approveAndAdvance`，但入口只接受审批前置态（`cmdApprove`），没有紧邻结果态重放；若 TTY 也发布，发布失败后「重跑同一命令」会先撞状态不匹配，满足不了 proposal 的恢复约束。本设计只对 grant 路径启用发布（proposal 的 Modified Capability 即 `crctl-approval-grant-consumption`）；TTY 本地审批保持现状。
3. **proposal Constraints 写「复用…journal 恢复原语」，本设计实际不使用发布 journal。** 审批自身 ledger 事务已覆盖提交前后崩溃；发布失败后的重放身份由「grant 验签一致 + 两账本已提交 + 本地 SHA 与远端 ref 的 Git 关系」确定，复用的是受控 Git 通道与远端分类，不是 journal。
4. **没有仓库图的布局没有受控远端 CR 分支。** 单仓布局（`dir-graph.yaml` 无 `repositories`，权威根即账本本身，`authorityWorkspace` 对它显式容忍）不存在 `requirement/{CR-ID}`，也无 checkpoint 概念；这类布局不发布，行为不变。

## Decisions

### 1. 发布器：KB 单分支轻发布，复用分类与受控 Git，不新增 journal

**方案**：在 `crctl.mjs` 增加一个仅供 grant 审批收尾调用的发布 helper：

1. 对权威根调用 `resolveRepositories`；仅当解析成功且 `ctx.cr === cr`（权威根就是本 CR 的 KB CR worktree）时发布，否则跳过（见决策 5）。
2. 在 `checkpoint-{cr}` 锁（`ctx.installRoot` 为根）内读一次本地 `HEAD` 记为 `sourceSha`；分类、push、事件都用这个 SHA。
3. 经 `controlledGit`：`fetch origin <branch>` → 读 `refs/remotes/origin/<branch>` → 双向祖先判断 → `classifyCheckpointRemote`（`journalSaysPublished=false`）。
4. `create / pushable`：`push origin <sourceSha>:refs/heads/<branch>`（非 force）；push 退出 0 即视为已发布，不再二次 fetch 确认。`confirmed`：不 push。`advanced / diverged`：失败，不 force、不改写。

**为什么**：审批提交已是不可再拆的本地事实，只需把既有 SHA 发布出去。非 force push 本身就禁止覆盖分叉；「push 成功但客户端没收到回执」的窗口由下一次重放的 fetch 分类收敛为 `confirmed`，所以既不需要发布 journal，也不需要 push 后重复核对。分类器与锁复用，不复制 checkpoint 的 source commit、全仓扫描或 metadata 逻辑。

**备选与排除**：
- 直接调 `checkpointCr`：会扫描、提交并发布全部 active 仓并新增 metadata commit，超出「只发布该 CR 已提交内容」。
- 抽取 checkpoint 的 KB 发布段共用：该段绑定 checkpoint journal 的 `metadataCommit/kbSourceSha` 相位与 `--force-with-lease`，抽出需同时改 checkpoint 的恢复合同，回归面大于本变更。
- 新增 approve-publication journal：失败重放的身份已由「grant 验签一致 + 两账本已提交 + 本地 SHA 与远端 ref 的 Git 关系」确定，再加一套 saga 只增加相位与清理语义。

### 2. 时序：ledger 完成 → 发布 → status 事件 → 成功回执

**方案**：`approveAndAdvance` 在 commit 成功并 `finishLedgerTransaction` 后（仅 `ctx.grant` 路径）调用发布 helper；status 事件改在发布 helper 的锁内、发布完成后写，`commit_sha` 取 `sourceSha`；之后才 `ok(result)`。发布失败：不写事件、不 `ok`，经 `TxError → runTxAsync → fail` 以 exit 1 输出；不回滚审批提交、不改 grant 文件、不重新写审批记录。失败错误沿用既有码（受控 Git 失败/远端冲突码），只补 `cr/stage/sourceSha/remoteRef/classification` 与 `buildRecovery` 构造的原 grant 命令（保留 stage、`--grant` 形式、`--spec-id`、归一后的 `--workspace`，`requiresTTY=false`）。`emitOutboxEvent` 自身 best-effort 语义不变（写失败返回 `null`，不逆转 Git）。

**为什么**：把失败停在重放可识别的「紧邻结果态 + 本地领先」上，下一次重跑无需重审、无新提交。事件放在锁内，是为了避免旧事件排在同机更新的 checkpoint 事件之后（服务端投影会无条件取 `commit_sha`，参见 `cmdCheckpoint` 的 F1 注释）。

**备选与排除**：先发事件再发布（即当前缺陷）；先 `ok` 再发布或把发布降级为 warning（调用方会把未发布当成功交接）；发布失败走原 commit 失败的回滚分支（会删掉已合法成立的审批事实）。

### 3. 重放（`grant-already-applied`）：先证明账本，再按远端分类补发布

**方案**：保留全部 grant 验签与 `assertAdjacentApprove`，`assertResultLedgersCommitted` 之后调用同一发布 helper：

| 远端分类 | 行为 | 提交 / 事件 |
|---|---|---|
| `confirmed` | 不 push，直接成功 | `changed=false`；无新提交，无事件 |
| `create / pushable` | 补发布后成功 | `changed=false`；无新提交；补发一条 status 事件（`from_status` 取 `stageCfg.expect[0]`，四个 stage 均唯一前置态） |
| `advanced / diverged` | 失败，保留 recovery | 无提交、无事件、不 force |

`changed` 始终只表示审批账本是否改变，不因补 push 变 `true`。

**为什么**：补发布后的事件不是重复——失败那次本来就没发；已发布后的再次重放既无 push 也无事件，满足「已发布重放无新提交或事件」。

**备选与排除**：重放仍直接成功（即当前缺陷）；重放重新走 `approveAndAdvance`（会重写 approval、生成新提交）；已发布重放也无条件发事件（emitter 事件名含时间戳，会新增事件）。

### 4. 发布面与 checkpoint 的关系

**方案**：只发布 KB 的 `requirement/{CR-ID}` 固定 ref，不遍历仓库图、不 push 非 KB 仓或 trunk，不动 `checkpointCr`、merge 预检与 latest-checkpoint 内容。设上次 checkpoint 为 source `S` → metadata `M`（parent=S），审批提交 `A`（parent=M）；发布 `A` 后下一次 checkpoint 的 no-op 判定要求 `localHead===remoteHead` 且 `parent(localHead)===snap.sourceSha`，此时 `parent(A)=M≠S`，不会误判 no-op，会以 `A` 为新 KB source 建下一批次。**这与未发布时一致**（旧方案下 `A≠远端 M` 同样不是 no-op），没有新增退化。

**为什么**：审批账本与 `cr.md` 都在 KB CR 分支，这是平台判断审批状态所需的最小发布面；审批提交是独立事实，不冒充一个完整 checkpoint 批次。

### 5. 适用边界：grant 路径 × KB CR worktree

**方案**：发布仅在两个条件同时成立时发生——(a) `ctx.grant` 存在（grant 路径；TTY、reject、resign 不进入）；(b) 权威根经 `resolveRepositories` 反解为本 CR 的 KB CR worktree。仓库图缺失或无 `repositories` 声明（单仓布局）即无受控远端 CR 分支，跳过且行为不变，与 `authorityWorkspace` 的既有容忍口径一致（声明了 repositories 却解析失败仍按原码上行，不吞）。四阶段共用 `approveAndAdvance` 末尾与重放分支两个汇合点，不按阶段各补；`code` 阶段 release-subjects 重核仍在任何写入之前，发布发生在其后，严格度不变。

**为什么**：既有单仓布局夹具无需 origin 即保持通过，把非业务失败面限制在声明了 `repositories` 的图布局夹具；生产布局（任务绑定的 KB CR worktree）全部覆盖。

**备选与排除**：无条件发布（单仓布局与既有夹具会因无 origin 大面积失败，且单仓无受控分支可发）；给 TTY 也发布（缺重放，见偏差 2）；按阶段各自发布（四份算法，违反约束）。

### 6. 文字与断言：只改因行为变化而失真的句子

**方案**：
- `README.md` L65、`skills/sync/push-progress/SKILL.md` L9：删除「未发布的审批提交由下一阶段评审 checkpoint / merge 预检搭车承担」，改为 grant 审批命令自身发布 KB CR 分支；评审 checkpoint 与 merge 自身的恢复说明保留。
- `agents/dev-agent.md`、`agents/cr-coordinator-agent.md`、`agents/delivery-agent.md`：删除「跨人工 gate 携带上一阶段尚未闭合的发布动作」中针对审批的部分；保留「不为 `push-progress`/checkpoint 单独开委派、不自行启动下一阶段」，以及 delivery 针对 merge 的 `MERGE_SOURCE_MISSING / RELEASE_REMOTE_NOT_PUSHED` 同 run recovery。
- `ARCHITECTURE.md` L45：「approve 不受网络影响」收窄为本地证据重核与 TTY；登记 grant approve 的 KB 单分支发布与失败重放边界。
- 四个 approve Skill：「紧邻结果态重放」一行改为「已发布：`changed=false` 幂等；本地领先远端：补发布后 `changed=false`」，错误表新增一行「发布未确认：命令失败，按 `error.recovery` 重跑同一命令」。不复述 crctl 已执行的状态前置（遵守 AGENTS.md「流程事实归属」）。
- `contract-scan.test.mjs`（约 L731–743 与 L923–939）：同步成与新文字一致的断言，不为保留旧句子而保留旧断言。
- 不改：`AGENT-SKILL-MATRIX.md`、pipeline JSON、`merge-feature-branch` Skill、生命周期流程图 HTML（「审批后无 checkpoint 节点」仍成立）。

**为什么**：旧文字描述的是即将失效的合同；其余仍成立的恢复规则（评审 checkpoint、merge 预检）不得误删。

### 7. 测试策略

**方案**：扩展既有 `crctl.test.mjs`，不新增套件、不新增生产注入点。
- 夹具：一个共享 bare origin helper（把审批前基线发布到 `requirement/{CR}`），只接入「声明了 `repositories` 且走 grant approve」的图布局夹具（`makeBoundLayout`、code 审批 release-subjects 夹具等；清单以 grep `repositories:` 与 approve 用例交集为准，BUILD 中逐个确认）；单仓夹具不变（无仓库图→不发布，既有断言即回归保护）。
- 新用例（图布局、requirement、grant）：
  1. fresh 成功：远端 `requirement/{CR}` 精确等于本地审批提交；status 事件 `commit_sha` 同值。
  2. 发布失败与补发布：把 `origin` 指向不可达路径，命令 exit 1、无 status 事件、grant 字节与审批提交不变、错误带原命令 recovery；恢复 `origin` 后执行 recovery：`changed=false`、提交数与 `approval.yml` 不变、远端等于原 HEAD、补发一条事件；再重放一次：`changed=false`、提交数与事件数不增。
  3. 远端分叉：另一 clone 推送不相关提交后重放，既有远端冲突码失败，无新提交、无事件、远端未被覆盖。
- 既有「伪造 remote-tracking ref 但审批仍成功」的用例（`crctl.test.mjs` 约 L6566 起，图布局的 code 审批夹具）改为以真实 stale 远端表达同一「本地 verifier 不读远端」意图，避免伪造 ref 在新发布阶段变成分叉。
- 回归：`crctl.test.mjs`、`contract-scan.test.mjs`、`checkpoint-tx.test.mjs`、`approve-snapshot-memory.test.mjs`，再跑 `suite-gate.mjs --run`。
- 实机：Multica 只验「需求审批 → 远端出现审批提交 → 超过一个对账周期仍为已批准 → 正式入口启动设计」一条；不以实机替代故障用例。

**为什么**：共享路径的集成测试直接证明失败恢复、幂等与远端事实；注入失败用真实不可达 origin，不引入生产 fault 点。

## Architecture

```text
cmdApprove → authorityWorkspace 归一 → recoverLedgerCommand
  └─ approveWithGrant（验签/归属/状态/evidence digest）
       ├─ fresh → approveAndAdvance
       │     [code: release-subjects 重核] → gate → ledger 两文件单次 commit → finishLedgerTransaction
       │     → 发布 helper ─┐
       └─ adjacent-approve  │
             assertAdjacentApprove → assertResultLedgersCommitted
             → 发布 helper ─┤
                            ▼
  发布 helper（仅 grant × KB CR worktree）
     acquire checkpoint-{cr} → 固定 sourceSha → fetch + 分类
       create/pushable → 非 force push；confirmed → 不 push；advanced/diverged → 失败
       → 本次实际发布过（fresh 恒是；replay 仅 create/pushable）才写 status 事件(commit_sha=sourceSha)
     release lock → fresh 正常回执 / replay changed=false
  TTY / reject / resign / 无仓库图布局：不进入发布 helper
```

不变量：未提交不发布；未发布不写事件、不返回成功；重放不重审（不写 approval、不增提交）；发布面限定 KB `requirement/{CR-ID}`；outbox 失败不逆转 Git；checkpoint 批次语义不变。

## Risks / Trade-offs

| 风险 | 缓解措施 |
|------|----------|
| 远端不可达时 grant 已签发、本地已批准但命令失败 | 保留 grant、提交与本地状态；失败前不写事件；错误携带原 grant 命令 recovery，重跑只补发布 |
| `advanced / diverged` 时重跑同一命令无效 | 保守失败、不 force；由既有远端冲突错误码引导 `pull-progress` 或人工处理，不为它新增错误码 |
| push 成功但客户端没收到回执，重放看到 `confirmed` 而不补事件 | 以远端 Git 为权威；Multica 可由已发布分支对账恢复；沿用 outbox best-effort 边界，不为它新增 journal |
| 分类与 push 之间的竞争 | 同机 checkpoint 由 `checkpoint-{cr}` 锁排除；跨机由固定 SHA 的非 force push 拒绝非快进 |
| 审批后下一次 checkpoint 不是 no-op | 既有 `parent !== snap.sourceSha` 规则的保守结果，本变更前就如此，不改 checkpoint 去掩盖 |
| TTY 本地审批仍不发布 | 设计显式限定 grant 路径并在文字中说明；若要 TTY 发布，须先补 TTY 紧邻结果态恢复设计，另起变更 |
| reject 回退同样只本地提交不发布 | 超出 proposal 的 What Changes（只含 approve grant 收尾）；记为已知未覆盖项，不在本变更处理 |
| 单仓布局不发布被误解为遗漏 | 明确为布局事实（无受控远端分支），与 checkpoint 要求仓库图同口径；生产的任务绑定布局全覆盖 |
| 文字同步漏改或误删仍成立的 merge 恢复规则 | 只改失真句；`contract-scan` 同步断言；保留 merge / 评审 checkpoint 的 recovery 文字 |
