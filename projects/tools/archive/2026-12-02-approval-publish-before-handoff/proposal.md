# 审批收尾先发布再交接

<!-- source_hash: 09ff8eaee9a02a5c -->
<!-- generated_at: 2026-12-02T23:26:25.398469 -->
<!-- canonical: canonical/proposals/2026-12-02-approval-publish-before-handoff.yaml -->

## Why

`crctl approve`（grant 路径，需求/设计/开发启动/代码四阶段共用 `approveAndAdvance`）只在本地提交 approval+status，
不发布到 origin 的 `requirement/{CR-ID}` 分支，约定由下一阶段评审 checkpoint 或 merge 发布预检搭车发布。
Multica 对账快照只读已发布分支，周期约 5 分钟。审批到下一次发布之间，平台会先显示已批准，随后被远端仍处于
审批前状态的事实覆盖回去；而下一阶段入口（例如设计期 `cr pipeline start`）要求平台已显示批准。
两条规则互相等待：审批提交等下一阶段发布，下一阶段等已发布的审批。
2026-12-02 隔离联验已复现：需求审批后本地分支为 requirement-approved、远端分支仍为 requirement-reviewing，
投影回到 requirement-reviewing，设计期无法启动。


## What Changes

- 审批 commit 成功后、发出 status 事件和命令成功返回前，发布本次审批结果到该 CR 的受控远端分支；发布未确认时命令失败且不发 status 事件。
- 紧邻结果态重放（grant-already-applied）在本地领先远端时补发布，而不是直接返回成功；已发布则保持 changed=false。
- 同步 approve-requirement 等审批 Skill、push-progress Skill、AGENT-SKILL-MATRIX、README、cr-coordinator-agent 中「审批提交搭下一阶段发布」的措辞，改为审批命令自身发布。

### Modified Capabilities

- **crctl-approval-grant-consumption**：grant 消费收尾包含发布确认；未发布不交接，重放负责补发布，不重复写审批记录。

## Success Criteria

- [ ] 真实链路：用户批一次后，远端 CR 分支出现审批提交；超过一个对账周期后平台仍为已批准；正式入口可启动下一阶段。
- [ ] 在发布处注入一次失败：不发 status 事件、不交接；重跑同一命令只补发布，审批记录与提交数不变。
- [ ] 已发布后的重放仍返回 changed=false 且不新增提交或事件。
- [ ] 四阶段共用收尾，由共享路径的测试覆盖；实机只验需求到设计。
- [ ] 上述文字与断言同步后，Tools 相关既有测试保持通过。

## Constraints

- 审批提交先于事件：status outbox 事件只在审批提交已发布后发出。
- 复用现有发布与恢复原语（受控 Git 通道、远端分类、journal 恢复），不新增 pipeline 节点，不让 Agent 自行决定发布。
- 发布失败保持已签发 grant 和本地审批提交，不回滚、不要求重新审批；重跑同一命令只续办发布。
- 不夹带无关改动：发布范围限于该 CR 分支上已提交的内容。
- 四阶段共用同一收尾，不按阶段各补一份。
- 不改 Multica 候选；是否需要 Multica 侧改动由新匹配候选的联验结果决定。

## Non-Goals

- 不增加审批状态不许回退的特判、对账宽限期，不让设计入口读本地分支。
- 不改 merge 的发布预检、不改 checkpoint 的快照语义。
- 不重签 Tools change 2026-11-30-cr-controlled-registration 的 Gate，也不把当前联验补记为通过。

## Risks

- **crctl-approval-grant-consumption**：审批命令新增网络依赖：远端不可达时审批命令失败，用户看到的是已批准的 grant 却未交接。（失败只续办发布；错误输出结构化 recovery（重跑同一命令）。）
- **crctl-approval-grant-consumption**：改变已审的 CR-2026-066「审批后不单独发布」约定，相关文字与断言需同步。（仅改措辞与对应断言；审批后仍无 push-progress 节点，不单独开委派、不另起 run。）
