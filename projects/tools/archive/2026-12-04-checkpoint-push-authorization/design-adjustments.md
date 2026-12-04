# 设计调整汇总 — 2026-12-04-checkpoint-push-authorization

> C6 产出：汇总 Part B 的 `pending-adjustments.md`，作为后续迭代输入。

## 本轮已闭环的修订（无遗留）

BUILD 预检发现的两处已批材料矛盾，均在实现前按用户采纳的「授权只管非 KB 仓」方案一次同步修订并重签 Gate 1/Gate 2（指纹 `eeb55b34…` / `e884a3d9…`，2026-12-04T16:31:53）：

1. **撤回**「授权只读受信根、不回退 workspace `.crctl`」——属对抗性防护且另立读取规则，超出项目边界；checkpoint 复用 `advance` 的合同选择与当前授权读取（共享 `readContractGrant`），无 trust root 时行为与 `advance` 一致。
2. **删除**按 `phase !== complete` 预测 KB 发布目标——该谓词恒真且与恢复决策冲突；根因是把 KB 当作被授权目标。KB 是 CR 账本根，排除后目标预测、恢复分支、`plannedPushes` 复用与布尔标记均不再需要。

实现与修订后的 spec 一致，无新增偏离。

## 后续迭代输入（不在本 change 范围）

- **源任务语义实机确认**：评论触发的 source task 无 trust root（Multica SC-REC-009），合同 CR 的非 KB 发布按设计失败 `EXECUTION_CONSUMPTION_REQUIRED`；KB-only 交接/账本发布不受影响。待下一轮 Multica 隔离联验观察真实行为，不改 Multica 契约、不加兜底。
- **测试落点偏差已披露并随重签接受**：新用例集中在既有 `checkpoint-tx.test.mjs`（复用未导出的 `makeCheckpointFixture`），不新建 `checkpoint-authorization.test.mjs`。
- **C1 评审驳回的承继局限（如需修另起 change）**：
  - `identityMismatch` 校验 `remote get-url origin`（fetch URL）而非 effective pushurl；配置 divergent pushurl 时身份校验有盲区。属既有共享匹配器，修改须同时覆盖 `authorization-scope`。
  - `readContractGrant` 的显式 `--grant` 分支不核对已安装 revoke（既有 advance 语义）；如需收紧须统一改 advance 与 checkpoint 并附存量迁移。
  - Windows 受限令牌隔离证明 UNVERIFIED（ADJ-10），待具备第二受限令牌的宿主补验。
