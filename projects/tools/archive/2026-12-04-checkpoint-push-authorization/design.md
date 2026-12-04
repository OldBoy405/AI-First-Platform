# checkpoint 发布前核对本次 CR 授权的非 KB 仓 — tools 技术设计

> 变更：`2026-12-04-checkpoint-push-authorization`
> 依据：`proposal.md`。本文件描述目标设计，不表示代码已经实现，也不表示 Gate 3 已通过。

## Context

- `crctl checkpoint` 的 CLI 入口是 `cmdCheckpoint`（`skills/shared/crctl/scripts/crctl.mjs`）：读 KB CR worktree 的 `cr.md` 状态、做终态守卫，然后调用 `checkpointCr`。
- `checkpointCr`（`lib/workspace-transactions.mjs`）按 `dir-graph.yaml#repositories` 解析全部 active 仓，依次：逐仓 worktree 事实校验 → 敏感预检（journal 前、零副作用）→ no-op 判定 → 创建 journal → 逐仓本地 source commit → 推送非 KB 仓 → KB metadata commit → 推送 KB。它不读取本次 CR 的执行授权。
- 授权读取能力已存在：`advance` 的 `preflightAdvanceAuthorization` 做合同选择（`resolveEvidenceContractSelection`）、读取当前 grant、拒绝撤销包；`readGrantForCR` / `readExecutionGrant` 验签并校验 scope；daemon 在节点任务预检时核对 head/撤销/claim，把当次任务代际的 trust store 以 `CRCTL_EXECUTION_TRUST_ROOT` 注入，评论触发的 source task 按设计不注入。
- 仓库冻结身份判定已存在于 `change-scope.mjs`（私有 `identityMismatch`）。`change-scope.mjs` 已 import `workspace-transactions.mjs`，所以事务层不应反向 import 它。
- 隔离联验 `CR-XRC-2026-002` 的实际故障：签名 grant 的 `allowed_repositories` 只有 `kb`，图里同时有 `kb` 和 `app`；checkpoint 把 `app` 的 `requirement/CR-XRC-2026-002` 推到了隔离远端（`747c026a`），整批仍返回成功。这是正常配置遗漏 + checkpoint 没有消费授权，不是恶意绕过。

## Decisions

1. **授权只管非 KB 仓；KB 是 CR 自己的账本根。**
   KB 由注册合同创建，只更新 KB 的批次（交接、需求与设计阶段的账本发布）不读取授权，因此无 trust root 的上下文（评论触发的 source task、人工 CLI）不受影响。非 KB 仓的发布才由本次 CR 的授权决定。
2. **目标集合在副作用之前由本地事实算出。**
   目标 = 非 KB 仓中满足「有未提交改动」或「CR 分支 HEAD 与 `origin/requirement/<CR>` 不同（含远端分支不存在）」者。每个非 KB 仓先 `fetch origin`，再读 `checkpointRemoteHead`、`git status --porcelain` 与 `rev-parse HEAD`。不做 ancestor 分类：`advanced` / `diverged` 仍按既有错误处理，这里只回答「本批次是否会向该仓发布」。
3. **检查放在 journal 之前，与敏感预检同位。**
   `checkpointCr` 在 `checkpointPreflightSensitive` 之后、no-op 判定之后、`loadOrCreateJournal` 之前计算目标并调用 `authorizePush(targets)`。失败时没有本地 source commit、没有 journal、没有远端写入：重跑前修配置（改授权或改仓库图）不会撞 `TX_INPUT_CONFLICT` 或 `GRAPH_CHANGED_DURING_TRANSACTION`。no-op 直接返回，不读授权。已有 journal 的恢复路径同样先过这一预检：非 KB 仓已推送则 HEAD 等于远端，不是目标。
4. **授权判定由 `crctl.mjs` 注入，事务层不认识 grant。**
   `checkpointCr` 新增可选参数 `authorizePush(repoIds)`；未传（直接调用事务的测试）等同无检查。`cmdCheckpoint` 传入闭包 `authorizeCheckpointTargets`：
   - 调用 `readContractGrant(dataWs, cr, flags)`（见 5）；legacy 返回 null → 直接放行；
   - 目标不在 `allowed_repositories` → finding `AUTH_SCOPE_REPOSITORY_UNKNOWN`；
   - 在列表内则用导出的 `identityMismatch(binding, repo)` 核对冻结身份 → finding `AUTH_SCOPE_REPOSITORY_IDENTITY_MISMATCH`；
   - 任一 finding：抛 `TxError('AUTH_SCOPE_VIOLATION', …, { repositories, findings, changed: false })`，一次列出全部。
5. **合同选择与授权读取只保留一份。**
   把 `preflightAdvanceAuthorization` 前半段（合同选择及各登记错误、合同版本、`--grant` / `readGrantForCR`、撤销包拒绝）抽成 `readContractGrant(ws, cr, flags)`：legacy 返回 null，合同 CR 返回 `grant`。`preflightAdvanceAuthorization` 改为调用它再做充分性判定；checkpoint 不做充分性判定（那是阶段推进的职责）。
6. **trust root 走既有通道。**
   `TRUST_ROOT_CONSUMERS` 加入 `checkpoint`，`--trust-root` 与 `CRCTL_EXECUTION_TRUST_ROOT` 仍由 `resolveTrustRoot` 合并、由 `installDirectory` 校验；无 trust root 时行为与 `advance` 一致（读 workspace `.crctl`），不新增规则。
7. **身份判定只导出，不搬家。**
   `change-scope.mjs` 的 `identityMismatch` 改为 `export`，`crctl.mjs` 在闭包内使用；不新建模块、不移动代码。

## Architecture

```text
cmdCheckpoint
  (cr.md 状态/终态/评审对账：不变)
  checkpointCr(ctx, { ..., authorizePush })
    锁 → 逐仓 worktree 校验 → 敏感预检
    no-op 判定（命中即返回，不读授权）
    [新] 非 KB 目标预检：fetch → remote/dirty/HEAD → targets
         targets 非空 → authorizePush(targets)       ← 此前无 journal、无本地提交
    创建 journal → source commits → 推送非 KB → KB metadata → 推送 KB

authorizeCheckpointTargets(repoIds)      // crctl.mjs 闭包
  readContractGrant → null(legacy) | grant
  allowed_repositories / identityMismatch → AUTH_SCOPE_VIOLATION
```

## Error contract

| 条件 | 错误码 | 副作用 |
|---|---|---|
| 无非 KB 目标 | 不读授权 | 无变化，照常发布 |
| 合同 CR、有非 KB 目标、无可用当前授权 | `EXECUTION_CONSUMPTION_REQUIRED` | 无（journal 前失败） |
| 合同登记无效/降级/不一致 | `EVIDENCE_CONTRACT_REGISTRATION_INVALID` / `EVIDENCE_CONTRACT_DOWNGRADE` / `EVIDENCE_CONTRACT_MISMATCH` | 同上 |
| 当前授权是撤销包 | `EXECUTION_AUTHORIZATION_REVOKED` | 同上 |
| 非 KB 目标未授权或身份不符 | `AUTH_SCOPE_VIOLATION`，附 `repositories`、`findings` | 同上 |
| 既有远端推进/分叉/历史重写 | 既有 `CHECKPOINT_REMOTE_*` | 由既有逻辑决定，本 change 不改 |

不新增错误码，`findings` 沿用 `authorization-scope` 已有的 finding 码。

## Risks / Trade-offs

- **多一次 fetch**：非 KB 仓在预检里 fetch 一次，随后既有循环与推送各自仍按原逻辑 fetch；换来的是失败时零副作用，且不引入 ancestor 分类或结果复用状态。
- **KB 不按授权判定**：授权缺 `kb` 的退化配置不会被 checkpoint 拦截；KB 由注册合同创建，本 change 不改变其发布范围。
- **目标判定偏保守**：未提交改动在 `git add -A` 后可能无差异（如仅换行规范化），仍视作目标，可能多要求一次授权；不为此再做一次 diff。
- **无 trust root 的上下文**：source task、人工 CLI 对合同 CR 发布非 KB 仓时 `EXECUTION_CONSUMPTION_REQUIRED`，这是预期语义，写入 `push-progress` 说明。
- **legacy 不追溯**：无合同字段的历史 CR 仍按原路径发布。

## Rollback / Recovery

- 授权检查失败时没有任何副作用，不需要恢复；修配置（授权或仓库图）后重跑即可。
- 授权通过后沿用既有 journal、锁、推送与恢复语义，本 change 不改。
- 测试失败：fixture 在 `finally` 清理；生产失败不手工清理 CR worktree 或远端分支。

## Verification strategy

- 新增 5 个用例到既有 `skills/shared/crctl/scripts/test/checkpoint-tx.test.mjs`，复用其三 bare remote / worktree fixture（加可选的合同开关），签名 grant 与 trust root 复用 `tac-control-fixture.mjs`；用例名带 `TCCPAxxx` 令牌供 CP 过滤。
- 回归覆盖：混合批零副作用、越界新建分支、未更新的未授权仓、合同无授权且有非 KB 目标、仅 env trust root、合同无授权但只更新 KB；既有 `checkpoint-tx` 用例保持通过。
- `gate-registry.json` 同步 `checkpoint-tx.test.mjs` 的用例计数；运行 `suite-gate` 既有口径。
- 不新增 adversarial/anti-tamper 测试；身份核对复用 `authorization-scope` 已测函数，不单列用例。

## Out of scope

- Multica 契约、daemon 签发/安装 grant、source task 获取 trust root、旧授权选择或重登记问题。
- `authorization-scope` 的路径前缀检查。
- KB 账本发布的仓库范围授权。
- 为历史 CR 迁移授权或改变 legacy checkpoint 行为。
- 已推送远端 ref 的回滚。

## Affected files

| 文件 | 变更 |
|---|---|
| `skills/shared/crctl/scripts/crctl.mjs` | 抽出 `readContractGrant`；`cmdCheckpoint` 传入 `authorizePush` 闭包；`checkpoint` 加入 `TRUST_ROOT_CONSUMERS` |
| `skills/shared/crctl/scripts/lib/workspace-transactions.mjs` | `checkpointCr` 接收 `authorizePush`，在 journal 前计算非 KB 目标并调用一次 |
| `skills/shared/crctl/scripts/lib/change-scope.mjs` | `identityMismatch` 加 `export` |
| `skills/shared/crctl/scripts/test/checkpoint-tx.test.mjs` | 新增 5 个用例；fixture 加合同开关 |
| `skills/shared/crctl/scripts/test/tac-control-fixture.mjs` | 导出 `resourceBinding`，供测试构造多仓绑定 |
| `skills/shared/crctl/scripts/test/gate-registry.json` | 同步 `checkpoint-tx.test.mjs` 用例计数 |
| `skills/sync/push-progress/SKILL.md` | 说明 `AUTH_SCOPE_VIOLATION` / `EXECUTION_CONSUMPTION_REQUIRED` 的 checkpoint 失败语义与无 trust root 场景 |
