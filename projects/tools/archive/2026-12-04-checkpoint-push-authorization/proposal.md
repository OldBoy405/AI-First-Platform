# checkpoint 发布前核对本次 CR 授权的非 KB 仓

<!-- source_hash: aa80bb5cf56c7445 -->
<!-- generated_at: 2026-12-04T16:14:24.667786 -->
<!-- canonical: canonical/proposals/2026-12-04-checkpoint-push-authorization.yaml -->

## Why

隔离联验 CR-XRC-2026-002 暴露了一个正常配置遗漏即可触发的发布越界：签名执行授权只允许
`kb`，项目 `dir-graph.yaml#repositories` 同时包含 `kb` 和 `app`，`crctl checkpoint`
按仓库图把 `app` 的 `requirement/CR-XRC-2026-002` 分支实际推到了隔离远端
（`747c026a`，ARCHITECTURE.md）。checkpoint 当前只读取 `cr.md` 状态，从不读取本次 CR
的执行授权；仓库图既负责定位仓库，又被误当成发布许可。结果是一个仓被静默发布，整批
仍报告成功，直到事后对账才发现。

现有授权读取（`advance` 已用的合同选择、`readGrantForCR` / `readExecutionGrant`）、
daemon 注入的 `CRCTL_EXECUTION_TRUST_ROOT` 和仓库冻结身份判定（`change-scope.mjs`）
都已存在；缺口是 checkpoint 没有消费它们。本 change 只修这个缺口，不新增授权机制。

授权管的是项目里的非 KB 仓能否被发布。KB 是 CR 自己的账本根，由注册合同创建，
只更新 KB 的批次（交接、需求与设计阶段的账本发布）不依赖授权读取。


## What Changes

- checkpoint 在任何本地提交、journal 创建和远端推送之前（与敏感路径预检同位），计算本批次的非 KB 发布目标：该仓有未提交改动，或其 CR 分支 HEAD 与远端 `requirement/<CR>` 不同（含远端分支尚不存在）。目标为空时不读取授权。
- 目标非空时，复用 `advance` 已有的合同选择与当前授权读取（抽出共享函数，不复制）：无合同且无登记的 legacy CR 保持原行为；合同 CR 读不到可用授权时 `EXECUTION_CONSUMPTION_REQUIRED`。
- 任一目标不在授权 `allowed_repositories`，或图定位到的仓库与 `repository_bindings` 冻结身份不符时，以 `AUTH_SCOPE_VIOLATION` 一次列出全部不匹配目标并失败；失败时各仓远端 ref、本地 HEAD 和 checkpoint journal 均不变。
- 把 `checkpoint` 纳入 trust-root 消费者，使 daemon 注入的 `CRCTL_EXECUTION_TRUST_ROOT` 对 checkpoint 生效；复用现有 `change-scope.mjs` 的冻结身份判定，不新增授权格式、账本、回滚或 Multica 契约。
- 新增回归覆盖：同批合法与越界目标时零副作用失败；越界仓新建远端分支不被创建；图内未授权但本批不更新的仓不阻断合法发布；合同 CR 在无授权时只更新 KB 照常发布；保留既有合法发布、no-op 与恢复用例。

### Modified Capabilities

- **crctl-checkpoint**：在现有 checkpoint 深原语内，按本次 CR 的当前授权核对本批次的非 KB 发布目标；越界时在任何副作用之前失败。

## Success Criteria

- [ ] 同一批存在合法与越界的非 KB 发布目标时，checkpoint 在任何本地提交、journal 创建和推送之前以 `AUTH_SCOPE_VIOLATION` 失败；错误列出全部不匹配的目标仓库，各仓远端 ref 和本地 HEAD 均保持原值。
- [ ] 越界仓的远端分支不存在、本次 checkpoint 本会新建该分支时，checkpoint 同样在创建前失败，远端分支保持不存在。
- [ ] 图内存在未授权仓，但它没有未提交改动且 HEAD 已等于远端（本批不更新）时，checkpoint 不因该仓失败；只发布本次实际更新的目标。
- [ ] 合同 CR 的批次含非 KB 发布目标但读不到当前执行授权时，checkpoint 以 `EXECUTION_CONSUMPTION_REQUIRED` 失败且零副作用，不回退为按仓库图发布。
- [ ] 合同 CR 的批次只更新 KB、非 KB 仓无发布目标时，不需要执行授权，checkpoint 照常发布。
- [ ] 不带 `execution-contract` 的历史 CR 继续通过既有 checkpoint happy path、no-op 与恢复用例。
- [ ] 不新增 Multica 契约、授权机制、账本或回滚；变更只落在 Tools 的 checkpoint、冻结身份判定的导出、`push-progress` 说明与测试。

## Constraints

- 只改 Tools 的 checkpoint。已有 change `2026-11-30-cr-controlled-registration` 明确排除 CR 分支 checkpoint，不把本修复塞回该 change。
- 检查对象是本批次实际会创建/推进远端 ref 的非 KB 仓，不是仓库图中出现的所有仓库；不做路径前缀判定、不做跨仓回滚、不静默过滤越界仓。
- KB 是 CR 账本根，不按 `allowed_repositories` 判定；只更新 KB 的批次不读取授权，保持 handover、人工账本发布等无 trust root 场景可用。
- 复用现有合同选择、授权读取与撤销过滤、trust-root 通道和仓库冻结身份判定；不新增授权机制、错误码族、账本或恢复状态。
- 验证以正常配置遗漏为边界，不做对抗性防篡改或恶意绕过测试。
- 不修改 Multica 契约。已确认 daemon 在节点任务预检时安装当前签名 grant 并导出 `CRCTL_EXECUTION_TRUST_ROOT`；本 change 只让 checkpoint 消费该既有路径。

## Non-Goals

- Multica 重登记误取旧授权、Run 归属或其他联验基础设施问题；source task 获取 trust root。
- KB 账本发布的仓库范围授权。
- `authorization-scope` 的路径前缀检查；checkpoint 只核对发布目标仓库，不复制整套路径判定。
- 修改执行授权格式、签名、撤销、消费回执或当前 head 判定。
- 回滚已经推送的远端 ref。
- 为历史 CR 迁移授权或改变 legacy checkpoint 行为。

## Risks

- **crctl-checkpoint**：目标计算漏掉新建远端分支，或检查放在本地提交之后，会让越界仓先被推送，或留下 journal 副作用使修复配置后无法重跑。（检查在 journal 创建之前，与敏感预检同位；目标含「远端分支不存在」；回归断言合法与越界仓的远端 ref、本地 HEAD 均不变。）
- **crctl-checkpoint**：把仓库图中的未更新仓也当作目标，导致合法发布被未授权但无变化的仓阻断。（只把有未提交改动或 HEAD 与远端不同的非 KB 仓列为目标；未变化仓不进入授权判定。）
- **crctl-checkpoint**：合同 CR 的非 KB 目标读不到授权时误回退 legacy，继续按仓库图发布。（合同由既有合同选择判定；有非 KB 目标而无可用授权直接 `EXECUTION_CONSUMPTION_REQUIRED`，零副作用。）
- **crctl-checkpoint**：无 trust root 的上下文（评论触发的 source task、人工 CLI）对合同 CR 发布非 KB 仓会失败。（这是预期语义：source task 本无控制写入，非 KB 发布需要节点任务的受信授权；只更新 KB 的批次不受影响，由回归覆盖。）
