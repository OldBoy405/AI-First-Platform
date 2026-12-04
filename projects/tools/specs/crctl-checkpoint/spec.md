# Spec: crctl-checkpoint

> Change: 2026-12-04-checkpoint-push-authorization | Auto-generated Human View

## Requirements

### Requirement: 合同 CR 的 checkpoint 只发布本次执行授权覆盖的非 KB 目标；目标未授权或身份不符时，在任何本地提交、journal 创建和远端推送之前失败，并报告全部不匹配目标。

#### Scenario: SC-CPA-001

- **GIVEN** CR 带 `authorized-execution/v1` 合同；当前签名 grant 的 `allowed_repositories` 含 kb、multica；项目图含 kb、multica、tools；multica 与 tools 都有未提交改动且远端 requirement 分支都存在。
- **WHEN** 运行 `crctl checkpoint`。
- **THEN** SHALL 以 `AUTH_SCOPE_VIOLATION` 失败，错误列出 tools 且不含 multica，kb、multica、tools 的远端 ref 与本地 HEAD 均保持调用前的值。
- **AND** SHALL NOT 先推送合法的 multica 后才发现 tools 越界。
- **AND** SHALL NOT 静默跳过 tools 后报告整批成功。

#### Scenario: SC-CPA-002

- **GIVEN** 合同 CR；grant 含 kb、multica；项目图含 kb、multica、tools；三个仓的远端 requirement 分支都不存在；multica 与 tools 的 HEAD 都不同于远端（远端缺失）。
- **WHEN** 运行 `crctl checkpoint`。
- **THEN** SHALL 以 `AUTH_SCOPE_VIOLATION` 失败，错误列出 tools；tools 与 multica 的远端 requirement 分支都保持不存在。

#### Scenario: SC-CPA-003

- **GIVEN** 合同 CR；grant 含 kb、multica；项目图含 kb、multica、tools；tools 没有未提交改动且 HEAD 等于其远端 requirement 分支；multica 有未提交改动。
- **WHEN** 运行 `crctl checkpoint`。
- **THEN** SHALL 成功完成，推进 multica 与 kb 的远端 ref，tools 的远端 ref 保持不变。
- **AND** SHALL NOT 因 tools 出现在项目图但本批次不更新而拒绝合法批次。

#### Scenario: SC-CPA-004

- **GIVEN** 合同 CR，没有可信 grant（未提供 trust root 且安装根下无可用 grant）；multica 有未提交改动。
- **WHEN** 运行 `crctl checkpoint`。
- **THEN** SHALL 以 `EXECUTION_CONSUMPTION_REQUIRED` 失败，各仓远端 ref 与本地 HEAD 保持不变，不得回退为按项目图发布。

#### Scenario: SC-CPA-006

- **GIVEN** 合同 CR；签名 grant 安装在 daemon 信任根，仅通过 `CRCTL_EXECUTION_TRUST_ROOT` 提供；grant 含 kb、multica；tools 干净且 HEAD 等于远端；multica 有未提交改动。
- **WHEN** 不传 `--trust-root`，仅以该环境变量运行 `crctl checkpoint`。
- **THEN** SHALL 读取该 trust root 并完成 multica 与 kb 的发布，tools 远端 ref 保持不变。
- **AND** SHALL NOT 因未显式传 `--trust-root` 而把合同 CR 当作 legacy。

### Requirement: 不带执行合同的历史 CR 保持既有 checkpoint 行为，包括合法发布、no-op 与恢复用例。

#### Scenario: SC-CPA-005

- **GIVEN** 历史 CR 的 cr.md 不含 `execution-contract`，也没有合同登记或 grant。
- **WHEN** 运行既有 checkpoint happy path、no-op 与恢复用例。
- **THEN** SHALL 继续按既有行为完成发布、no-op 和恢复，不要求 grant，也不改变错误码或远端结果。

### Requirement: KB 是 CR 自己的账本根；合同 CR 只更新 KB、非 KB 仓无发布目标的批次，不依赖执行授权。

#### Scenario: SC-CPA-007

- **GIVEN** 合同 CR，没有可信 grant（未提供 trust root）；multica 与 tools 干净且 HEAD 等于远端 requirement 分支；KB 有未提交改动。
- **WHEN** 运行 `crctl checkpoint`。
- **THEN** SHALL 成功完成，KB 远端 ref 前进，multica 与 tools 远端 ref 保持不变。
- **AND** SHALL NOT 因缺少执行授权而拒绝只更新 KB 的批次。
