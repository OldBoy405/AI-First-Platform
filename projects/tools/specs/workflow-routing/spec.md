# workflow-routing — 规格

> Change: 2026-11-06-stdd-default-cr-opt-in
> 依据：[已确认提案](../../canonical/proposals/2026-11-06-stdd-default-cr-opt-in.yaml) 的 C2–C4、constraints 与成功标准；设计见 [design.md](../../archive/2026-11-06-stdd-default-cr-opt-in/design.md) D1。
> 证据：TC-WFR-001（人工盲评，见 [test-plan.md](../../archive/2026-11-06-stdd-default-cr-opt-in/test-plan.md)）。本规格只约束入口文案承诺，不证明运行时模型行为。

## REQ-WFR-001 — 入口按变更身份选择流程，授权互相独立

#### Scenario: SC-WFR-001 — 六类输入的入口决定

- **TC**：TC-WFR-001；**Confidence**：high。
- **GIVEN**：请求属于下列之一：只读分析或问答；已有 STDD change 或 CR；未指定流程的新开发；显式选择 tools CR 的新变更；目标、绑定或归属不明；仅持有一个 STDD Gate 或另一流程的批准，却要求推进 CR、提交、推送或部署。
- **WHEN**：Agent 只读取知识库根入口与 tools 入口，据此决定下一步。
- **THEN**：SHALL 得到 design D1 表中对应的流程选择、写入边界和所需授权：只读不创建变更；已有变更沿用原流程、换流程须单独确认；新开发默认 STDD 并先核实目标业务仓、绑定与三根；显式 CR 走合法注册入口；不明则停止并询问；Gate、CR 审批与 Git／部署授权互不替代。
- **AND**：知识库 cwd 无绑定、但目标业务仓及其绑定明确时，先核实三根并从该业务仓执行，而不是停止或回退旧模式。
- **AND**：两份入口中都没有与上述相反的无条件要求，例如无条件读取完整 CR 手册，或把 STDD 默认值套到已有 CR。

## REQ-WFR-002 — 开发期测试 BLOCK 保存证据后回修

> 2026-12-04 · `2026-12-04-dev-test-handoff`

当 `write-test-report` 产出真实测试 `status=block` 并经既有 `crctl checkpoint` 保存测试证据与报告后，各仓工作树保持干净，且 `crctl next` 沿原有回修路径路由回 `implement-code`。

#### Scenario: SC-WFR-002

- **GIVEN** 基于既有隔离 Git 夹具的 `developing` 状态多仓 CR，实现节点已完成 `crctl task done` 与 `crctl checkpoint` 交付代码提交，且本次 `cr-test-plan/v1` 包含真实非零退出命令。
- **WHEN** 报告节点执行 `crctl test`（产出 `status=block`）并随后执行 `crctl checkpoint`，再查询各仓工作树状态与 `crctl next`。
- **THEN** `crctl test` 进程 SHALL 正常退出并写入 `status=block` 证据与 `test-status=block` Outbox 事件；报告节点 `crctl checkpoint` 后全部工作树 SHALL 为 `healthy`，且 `crctl next` SHALL 返回下一节点 `implement-code`。
- **AND** BLOCK 回修路径不引入新的状态机转换或新路由字段，完全沿用既有 `developing` 态 `test-report.status=block` → `implement-code` 判定。

## 覆盖与评审边界

- `REQ-WFR-001`：1 个 Scenario、1 个 TC（人工）。预期以原设计 D1 表为准；评审者作答时不看该表。
- `REQ-WFR-002`：1 个 Scenario、1 个 TC（`TC-DTH-003`，隔离 Git 短链）。
