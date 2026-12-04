# 测试报告 — 2026-12-04-checkpoint-push-authorization

## 选定 run 与候选

- **选定 run**：`validation/runs/cpa-evidence-2/`（与 Gate 3 `--run` 同一 run）
- **候选 commit**：`d2614e87c632f254746d01e101d522c3d31a92a8`（branch `1204`，父 `ee8acaf369f76eecf6601df8f781878919e93821` ← `8c07e83`）
- **证据产物**：`agent-verification-report.md`、`tc-evidence.json`、`suite-gate.json`、`suite-gate.ndjson`、`inputs/`
- 候选构成：`ee8acaf`（实现 7 文件）+ `d2614e87`（C1 评审回修 4 文件）。`crctl.mjs` / `workspace-transactions.mjs` / `change-scope.mjs` / `tac-control-fixture.mjs` 在回修中未改（变异试验已逐字还原，`git diff` 为空）。

## TC 覆盖率（planned vs actual）

| 项 | 值 |
|---|---|
| 计划 TC | 6（TC-CPA-001..006） |
| 实际处置 | 6/6（100%），自动通过 6 / 人工确认 0 / 失败 0 / 待完成 0 / 排除延期 0 |
| 新增测试用例 | 6（TCCPA001/002/003/004/006/007） |

逐 TC（`tc-evidence.json`，run cpa-evidence-2）：

| TC | case_id | 结果 |
|---|---|---|
| TC-CPA-001 | mixed-batch-fails-without-side-effects | pass |
| TC-CPA-002 | unauthorized-new-branch-not-created | pass |
| TC-CPA-003 | contract-non-kb-target-without-grant-fails-closed | pass |
| TC-CPA-004 | env-trust-root-and-unupdated-repo | pass |
| TC-CPA-005 | legacy-checkpoint-unchanged | pass |
| TC-CPA-006 | kb-only-batch-needs-no-grant | pass |

> TCCPA007（身份不符 + 聚合 findings 接线）是 Requirement 头部声明子句的额外集成覆盖，不对应独立 TC；由 CP-CPA-005 全文件运行执行，并经变异确认非空跑（见 C1/m）。

## 覆盖率状态

**豁免（`not_applicable`）**，依据证据计划 `coverage` 声明：Node 栈，STDD 覆盖率测量目前只支持 pytest-cov。`ci check-failures` (j) 判定「已声明无覆盖义务」通过。**无覆盖率测量保证**；行为覆盖由 6 TC + 全量回归承担。

## 每切片验证状态

| 切片 | 状态 | tc_coverage | new_tests | 证据 |
|---|---|---|---|---|
| S1 | done | 6/6 | 6 | run cpa-evidence-2；`stdd state --complete-slice S1`；ci「1 个切片均有验证证据」 |

无第三轮 strong 修复（回修属 C1 评审处置，非切片第三轮）。

## 全量回归（C2）

`suite-gate --run`（run cpa-evidence-2，`suite-gate.json`）：

- **verdict pass**，exit 0，converged true，duration 899155 ms
- **101 文件 / 2281 用例**，failures 0 / warnings 0 / skipped 0 / todo 0
- 15 项 check 全 ok；registry sha256 `dc1d36cd62e570bd6c8692a6e3c851ad65a17e5458e426b99f211b3d2786aff6`，exceptions 0
- platform win32 / node 24.15.0，pool=15
- 隔离证明：`AIFI45_ISOLATION_PROFILE=1500:1500`、`AIFI45_ISOLATION_AGENT=1501:1501`（真实 WSL 受限身份）；`execution-control-isolation.test.mjs` 3 用例 ok
- checkpoint-tx.test.mjs：38 用例 ok（419305 ms）
- 共享夹具 `merge-fixture.baseEnv` 改动后全量 0 失败，确认无级联回归

便宜检查（前移）：`lint-prompts` 0 findings；`check-agents-contract` 10 agents pass；`check-skill-matrix` 56 active skills / 8 actors pass；pipeline JSON 全解析 ok；`emit-registry.test.mjs` 全通过。

## C1：三路独立评审

- **configured**：3（quality.yaml review agents：code / test_config / docs_skills）
- **requested**：3（explore 子代理：代码质量 / 测试与夹具 / 文档与技能）
- **actual**：3 份报告均完成
- **模型**：explore profile 配置为 `OpenAIPersonal/gpt-6.1-terra`（thinking xhigh）；报告文本无法核实实际运行模型 → **actual model: unknown**

### 发现处置

**已修（in-scope 真实缺口）：**

| 来源 | 发现 | 处置 |
|---|---|---|
| 测试 Medium2 | TCCPA004 未断言 KB/multica 远端推进，而 SC-CPA-003 THEN 明确要求 | 补 KB+multica before 引用与 `notEqual` 推进断言 |
| 测试 Medium3 | 身份不符 + 聚合 findings 接线无 checkpoint 集成覆盖（Requirement 头部声明，无 Scenario） | 新增 TCCPA007（multica 身份不符 + tools 未授权 → 两 finding 聚合）；registry 37→38；变异禁用 identity 分支确认转红后还原 |
| 测试 Medium4 | `baseEnv` 不剥离宿主 `CRCTL_EXECUTION_TRUST_ROOT`（不在 BIND_KEYS），新用例前提可被宿主污染 | `baseEnv` 显式剥离该键（除非用例 override）；全量回归确认无副作用 |
| 测试 Low | `remoteBranchExists` 把任何非零当「不存在」，git 故障可假通过 | 区分 exit 1（缺失）与其它非零（抛错） |
| 文档 Medium1 | 「全仓零本地提交、零推送」对恢复语义含糊 | 改「本次调用不产生新的本地提交或推送」 |
| 文档 Medium2 | 「核对…仓库图后重跑」暗示改图绕过，可能与既有 journal 冲突 | 改「修正执行授权后重跑（不要改仓库图绕过）」 |
| 文档 Medium3 | 「无受信任任务根…时预期失败」把 trust root 当唯一判据（实际可回退安装根 grant） | 改「无可用当前执行授权」，trust root 缺失只作示例 |

**已驳回（核实为越界 / 既有 / 不可达，理由记录）：**

| 来源 | 发现 | 驳回理由 |
|---|---|---|
| 代码 High1 | 显式 `--grant` 可绕过已安装 revoke | `readContractGrant` 的 `--grant`/revoke 分支是 **既有 advance 语义**，抽取逐字保留；改它会动 advance，越界。属对抗性（显式递交已被取代的包），项目边界不含恶意 |
| 代码 High2 | 恢复可推送未审查的 journal source | **不可达**：checkpoint source commit 必改树（仅 `cachedDiff=1` 才提交）；head==remote 而 journal S 含真实改动时 `sameTreeFacts` 不等 → 推送前 `TX_RECOVERY_CONFLICT`。构造同树 S 需 crctl 之外的手工 HEAD reset，越界 |
| 代码 High3 | 冻结身份校验 fetch URL 而非 pushurl | `identityMismatch` 是 **既有共享匹配器**，本候选只 export 未改逻辑；改它波及 authorization-scope，越界。记为承继局限（见已知问题） |
| 代码 High4 | 授权后目标集被并发改变（TOCTOU） | 并发外部改动（collaborator/hook）超出「单操作者正常使用、不含恶意」边界；事务既有 `CHECKPOINT_WORKTREE_CHANGED_DURING_TRANSACTION` 已处理提交期工作树不稳；重验属重复校验 |
| 代码 Medium | fetch 无 `--prune`，已删远端分支看似存在 | `checkpointRemoteHead`/no-op 既有语义；CR 远端分支清理由 cr-archive 在归档后负责，在途删除非常规流程 |
| 代码 Q3 | authorization-scope 与 checkpoint 错误形状不同 | 各命令自有输出形状，checkpoint 内一致（`changed:false` 布尔）；无消费者要求统一 schema |
| 测试 Medium1 | 缺 env-only 负控 | TCCPA004 正控已证明 env 被读取（否则如 TCCPA003 退出 1）；env→flag 合并由 `resolveTrustRoot` 共享，负控经 flag 已覆盖（TCCPA001），重复 |
| 测试 Medium5 | 「工作树不变」只比 porcelain 非字节 | 断言与用例名声称一致（远端/本地 HEAD 不变）；失败路径在触碰工作树前抛出，字节级改动非现实失败模式；与风险相称 |
| 文档 Low | write-skill 合同（reads/_backlog 写入/validation）不全 | **既有**文档缺口，本候选只加 2 行错误表；越界，不顺手重构 |

## C3：逐文件 diff 审查

候选全量 diff（实现 7 文件 + 回修 4 文件，去重 8 文件）逐文件核对：与修订后 spec 一致，无调试残留、无死代码、无越界改动。变异试验后 `crctl.mjs` `git diff` 为空，确认还原。回修 diff（4 文件 +50/−7）已单独审查。

## C4：失败模式检查（清单 a–m）

| 项 | 类别 | 判据 | 结果 / 证据（run cpa-evidence-2） |
|---|---|---|---|
| (a) | hallucination | CLI check_files_exist | ✓ ci (a) 必需文件 + Spec 存在 |
| (b) | scope_creep | 人工 C3 | ✓ C3 逐文件审查；改动限于 checkpoint 授权 + 测试 + 文档；TCCPA007 覆盖声明子句，已披露 |
| (c) | cascading_errors | 人工 | ✓ 共享 baseEnv 改动后全量 2281 用例 0 失败（suite-gate.json） |
| (d) | context_loss | CLI check_tcid_unique | ✓ ci (d) 6 TC-ID 唯一 |
| (e) | tool_misuse | 人工 | ✓ STDD 自 worktree+binding 运行；suite-gate 改前台跑（后台被会话终止）；隔离 env 正确 |
| (f) | runtime_deviation | CLI check_shall_keyword | ✓ ci (f) 全 THEN 含 SHALL；CP-CPA-001..006 PASS 证明运行时符合 spec |
| (g) | pipeline_break | CLI check_and_count / check_slice_completion | ✓ ci (g) AND 数量正常 + 1 切片均有验证证据 |
| (h) | content_quality | 人工 | ✓ SKILL.md 错误表回修后准确；报告完整 |
| (i) | instruction_decay | 人工 | ✓ 长程规则保持（候选先行、C2 全量、不直写 state、Gate 重签前置） |
| (j) | coverage_vacuum | CLI check_coverage_vacuum / check_tc_implementation_coverage | ✓ ci (j) 已声明无覆盖义务 + TC 6/6 100% |
| (k) | contract_gap | CLI check_contract_gap | ⏭ SKIP（<2 capability，规则跳过；非缺口） |
| (l) | anchor_missing | CLI check_anchoring_missing | ✓ ci (l) Non-critical change，锚定非必需 |
| (m) | agent_cp_failure | 人工 | ✓ agent-verification-report.md CP-CPA-001..006 全 PASS exit 0；TCCPA007 变异确认非空跑 |

**缺口（适用项无证据）：**

- **Windows 受限令牌隔离证明 UNVERIFIED**（ADJ-10，承继）：宿主无第二受限 Windows 令牌，`AIFI45_WINDOWS_ISOLATION_PROFILE` 未设；隔离测试的 Windows 分支未验证。Linux 受限身份隔离 3 用例已通过。影响：Windows 平台隔离保证缺实证；补完计划：另起 change 在具备第二受限令牌的宿主补验，不在本 change 范围。

> 覆盖率测量为已声明豁免（Node 栈），非缺口；无测量保证已如实记录。

## 已知问题 + 未完成项

| 名称 | 原因 | 影响 | 补完计划 |
|---|---|---|---|
| Gate 3 待用户确认 | 流程强制确认门 | 未确认不得交付 | 本报告 + gate preview 后由用户确认 |
| 交付（writeback/合入）未启动 | Gate 3 前置 | 候选仍在 worktree branch `1204` | Gate 3 通过后按交付流程 |
| source-task 语义实机联验 | 评论触发 source task 无 trust root（Multica SC-REC-009），非 KB 发布按设计失败 `EXECUTION_CONSUMPTION_REQUIRED` | 设计预期，非缺陷；KB-only 交接不受影响 | 下一轮 Multica 隔离联验观察真实行为；不改 Multica、不加兜底 |
| Windows 隔离 UNVERIFIED（ADJ-10） | 宿主无第二受限 Windows 令牌 | Windows 隔离保证缺实证 | 另起 change 补验 |
| 冻结身份校验 fetch URL 而非 pushurl（承继局限） | `identityMismatch` 既有共享逻辑，本候选未改 | 配置 divergent pushurl 时身份校验有盲区（既有，authorization-scope 同样） | 如需修，另起 change 统一改共享匹配器并覆盖 authorization-scope |

## 过程偏离（如实记录）

- 新用例集中于既有 `checkpoint-tx.test.mjs`（复用未导出夹具），不新建独立文件——已在 Gate 2 重签时披露并接受。
- 首次 suite-gate 后台启动被工具会话终止（0 字节日志、无产物），改前台长超时重跑成功；非产品缺陷。
- TCCPA007 超出已批 6 TC，覆盖 Requirement 头部声明子句（身份不符 + 聚合），未改 spec/test-plan（Gate 1/2 指纹不变），作为额外接线覆盖披露。
