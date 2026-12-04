# BUILD 偏离记录

BUILD 预检发现已批 Gate 1/Gate 2 材料内有一处自相矛盾，随后按用户采纳的方案一次同步修订 proposal、design、spec、test-plan。以下为修订依据，未改业务代码。

## 1. 撤回：授权来源「只读受信根、不回退 workspace `.crctl`」

撤回此前的建议。它在 `advance` 之外另立一条读取规则，且属对抗性防护，不在本项目边界内。checkpoint 复用 `advance` 已有的合同选择与当前授权读取（抽出共享函数 `readContractGrant`），无 trust root 时的行为与 `advance` 一致。

## 2. 删除：按 `phase !== complete` 预测 KB 发布目标

- 原设计 Decisions 4/6 要求把 KB metadata 也算作发布目标，并用 `phase !== complete` 预测。`complete` 的 journal 在检查点前总会被重置为 `prepared`，该谓词恒为真；它还与「恢复时只在仍需推送时检查」的表述冲突。
- 根因：把 KB 当作与项目仓同类的「被授权目标」。KB 是 CR 自己的账本根，由注册合同创建，不应由 `allowed_repositories` 判定；一旦把它排除，目标预测、恢复分支、`plannedPushes` 复用与布尔标记都不再需要。
- 方案：授权只管非 KB 仓。目标 = 非 KB 仓中有未提交改动，或 HEAD 与远端 `requirement/<CR>` 不同（含远端分支不存在）者；检查放在 journal 创建之前，只调用一次；目标为空时不读授权，因此只更新 KB 的批次（交接、需求与设计阶段账本发布）在无 trust root 的上下文里照常发布。

## 3. 同步影响

- Gate 1：`what_changes`、`constraints`、`non_goals`、`risk_areas`、`success_criteria` 收窄为非 KB 目标并新增「KB-only 免授权」标准。
- Gate 2：design 决策 1–7、错误表、受影响文件；新增 REQ-CPA-003 / SC-CPA-007 / TC-CPA-006 / CP-CPA-006；TC-CPA-003 改为「有非 KB 目标且无授权」；证据计划 `inputs` 不再含 `repository-identity.mjs` 与新测试文件，测试集中到既有 `checkpoint-tx.test.mjs`。
- 不变：不新增 Multica 契约、授权机制、错误码族、账本或回滚；不扩大到 Multica 重登记、Run 归属或真实跨仓联验。
