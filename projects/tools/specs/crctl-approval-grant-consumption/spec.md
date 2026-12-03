# Spec: crctl-approval-grant-consumption

> Change: 2026-12-02-approval-publish-before-handoff | Auto-generated Human View

## Requirements

### Requirement: grant 审批在 KB CR worktree 布局下，成功返回和 status 事件之前必须已把审批提交发布到该 CR 的受控远端分支；未发布不交接。

#### Scenario: SC-AP-001

- **GIVEN** 任务绑定的 KB CR worktree（分支 requirement/{CR-ID}，origin 可达，远端分支位于审批前基线），CR 处于审批前置态，grant 有效。
- **WHEN** 运行 crctl approve --grant。
- **THEN** SHALL 只产生一个审批提交（approval.yml 与 cr.md），并在命令成功返回前把该提交发布到 origin 的 requirement/{CR-ID}，使远端分支精确等于本地审批提交；status 事件 SHALL 在发布完成后写出，且其 commit_sha 等于该已发布提交。

#### Scenario: SC-AP-002

- **GIVEN** 同 SC-AP-001，但发布步骤失败（origin 不可达）。
- **WHEN** 运行 crctl approve --grant。
- **THEN** SHALL 以非零退出码失败，不写 status 事件，不返回成功回执；本地审批提交与 CR 状态保持，grant 文件字节不变，不要求重新审批。
- **AND** 错误输出 SHALL 带结构化 recovery，其 argv 为同一条 grant 审批命令。

### Requirement: 紧邻结果态重放负责补发布并保持幂等：不重复写审批记录、不新增审批提交；已发布的重放无副作用。

#### Scenario: SC-AP-003

- **GIVEN** 审批提交已在本地并领先远端（上一次发布失败），CR 已处于审批结果态，grant 与已提交账本一致。
- **WHEN** 执行 SC-AP-002 返回的 recovery 命令。
- **THEN** SHALL 返回 changed=false，不新增提交，approval.yml 与提交数不变；SHALL 把本地提交发布使远端精确等于该提交，并补发一条 status 事件。

#### Scenario: SC-AP-004

- **GIVEN** 审批提交已发布，远端精确等于本地提交。
- **WHEN** 再次重放同一 grant。
- **THEN** SHALL 返回 changed=false，不 push、不新增提交、不新增 status 事件。

#### Scenario: SC-AP-005

- **GIVEN** 重放时远端 requirement/{CR-ID} 已领先或与本地分叉（另一 clone 推送了不相关提交）。
- **WHEN** 重放同一 grant。
- **THEN** SHALL 以既有远端冲突错误码失败，不新增提交、不写 status 事件、不 force 覆盖远端。

### Requirement: 发布仅适用于 grant 路径且权威根为本 CR 的 KB CR worktree；TTY 审批、驳回回退和没有仓库图的单仓布局行为不变。

#### Scenario: SC-AP-006

- **GIVEN** 无 repositories 声明的单仓布局（无 origin）；另有带 origin 的图布局。
- **WHEN** 单仓布局运行 grant 审批；图布局分别运行 TTY 审批与 grant 驳回。
- **THEN** SHALL 单仓布局 grant 审批照旧成功且不触碰任何远端；图布局的 TTY 审批与 grant 驳回 SHALL 不改变远端 requirement/{CR-ID}。

### Requirement: 相关文字与断言与新合同一致，只改因行为变化而失真的句子，既有 Tools 测试保持通过。

#### Scenario: SC-AP-007

- **GIVEN** README、push-progress Skill、ARCHITECTURE、dev/coordinator/delivery Agent 提示词与四个 approve Skill 已按新合同同步。
- **WHEN** 运行文字合同断言。
- **THEN** SHALL 不再有「审批提交由下一阶段 checkpoint / merge 预检搭车发布」的表述，approve Skill 的重放与错误表 SHALL 反映补发布与发布未确认的重跑；merge 的 publication-lag 同 run recovery 与评审 checkpoint 的恢复文字 SHALL 保留。

#### Scenario: SC-AP-008

- **GIVEN** 全部改动完成。
- **WHEN** 运行 Tools 全量 suite-gate。
- **THEN** SHALL verdict=pass，既有审批、checkpoint、合约扫描测试无回退。

### Requirement: 真实链路只验需求审批到设计启动，证明投影不再被审批前的远端事实覆盖。

#### Scenario: SC-AP-009

- **GIVEN** 与本变更匹配的 Multica 候选及 Tools 候选的隔离联验环境，CR 处于 requirement-reviewing。
- **WHEN** 用户批准一次需求审批，等待超过一个对账周期，再通过正式入口启动设计期。
- **THEN** SHALL 远端 CR 分支出现审批提交，平台持续显示 requirement-approved，设计期可经正式入口启动。
