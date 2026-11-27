# 合并上游 main 至 b5e6204b0 并保留二开行为契约

<!-- source_hash: a72154729588cae5 -->
<!-- generated_at: 2026-11-25T00:19:35.107798 -->
<!-- canonical: canonical/proposals/2026-11-24-upstream-sync-92a4e450f.yaml -->

## Why

Multica fork 需要同步上游 main 的最新更新。当前共同祖先为
ff41e7a77010fcac63f9d1e7244161fe99b6b69e，fork 代码基线为
dbe2bf0035c3e172b5484edc002e4cbfde1b6681，冻结的 fork 准备提交为
fa5b28c38000a089e575b13cf1be83c6eb76b562，实际 fetch 的上游目标为
b5e6204b00dd2a0896f73d1f458052910fc25c48。原已批准目标
92a4e450fb5c7d1de40cd5656772f47a22c62096 之后新增 32 个提交、561 个变更文件；
完整窗口双方共同修改路径由 242 个增至 244 个，apps/mobile 文件由 82 个增至 85 个。
上游新增迁移 747–753，fork 迁移 665–729 与上游 665–753 撞号；
多个二开执行链与上游新顺序存在语义冲突，根前端门禁不覆盖独立 mobile 客户端。


## What Changes

- Gate 1/2 重审批准后，在不同于旧候选的独立 worktree 和同步分支执行 no-ff/no-commit merge；两父 merge commit 须另获授权，完整覆盖 web/desktop/mobile 并保留冻结基线溯源。
- 按行为契约重接二开增量；功能重叠以上游实现为准，无 Git 冲突的 AIFIRST 挂钩也逐条归因。
- 保留上游 665–753，将 fork 迁移 665–729 整体顺延 +89 至 754–818，合并 origin 约束枚举并集，同步 cleanup map、hook/condition、迁移测试与号引用；请求回退范围内的旧约束不允许现存 origin 时，在任何 down 操作前拒绝整个请求，并在隔离库验证既有 fork 升级与限定范围回环。
- 从真源重跑 sqlc 与治理生成器，不手工解决生成文件冲突。
- 为授权与取消、runtime teardown、task slot lease、retry locking、terminal reporting、实时隐私、workspace revocation 和 autopilot 幂等链路补充或复用定向验证；#146 终态恢复测试同时验证上游 no_tool_calls_started，并执行 mobile 独立质量门禁。
- 合并前在新候选 CUSTOM-LEDGER.md 的 #397 补记 packages/views/locales/ru/squads.json 的原提交空 parity；记录同步 SHA、迁移映射、挂钩去留、测试证据与未执行事项。
- 讨论晋升跟随上游移除的 Issue 数量配额，不保留晋升专属限额；保留私有项目可见性、工作区成员校验、幂等及失败零残留。

### Modified Capabilities

- **upstream-sync**：将上游 main 更新合并进长期 fork，并保持二开增量可归因、可验证。
- **migration-compatibility**：迁移号顺延后，空库与既有 fork 库的版本账本均具备明确、可验证的兼容路径。
- **fork-behavior-preservation**：在上游新执行链上保留二开授权、隔离、清理与幂等行为，默认路径仍符合上游契约。

## Success Criteria

- [ ] 另获授权后创建的 merge commit 第一父为 fa5b28c38000a089e575b13cf1be83c6eb76b562，第二父为 b5e6204b00dd2a0896f73d1f458052910fc25c48，且无未解决冲突；旧目标未提交候选及其合并状态保持不变。
- [ ] fork 迁移 665–729 全部顺延 +89 至 754–818，上游 665–753 保持原版本；cleanup map、hook/condition、迁移测试与号引用同步；空隔离库 migrate up 末位为 818，既有 fork 夹具经隔离账本修复后升级成功且 origin 并集保持 validated。
- [ ] issue_origin_type_check 保留上游与 fork 的 11 值并集；请求范围内旧约束不允许现存 origin 时整个回退在任何 down 操作前被拒绝，issue、关联记录、项目会话及整个 schema_migrations 内容和 applied_at 保留；无并发业务写入时兼容夹具验证相应版本 down/up，空隔离库验证 818–754 回环，不声称多条 down 原子或业务库全回环安全。
- [ ] 授权/取消、teardown、slot lease、retry locking、terminal reporting、实时隐私、workspace revocation、autopilot 的高风险定向验证全部通过；#146 终态恢复与上游 no_tool_calls_started 一并验证；晋升跟随上游移除 Issue 数量限额并验证私有项目权限、幂等及失败零残留。
- [ ] sqlc 与治理生成器重跑后无意外 diff，所有二开改动逐项归因，已上游化项无双实现。
- [ ] pnpm typecheck、pnpm lint、pnpm test、make test 或等价 make check 达到仓库门禁；失败项与既有基线逐项对账。
- [ ] mobile typecheck、lint 和 test 全部退出 0；native/device 视觉与跨客户端验证不在本次范围，并在台账记录未执行。
- [ ] 新候选 CUSTOM-LEDGER.md 在合并前补齐 #397 的 ru/squads.json 空 parity 路径，记录 #146 终态恢复测试归因及本次同步 SHA、迁移映射、挂钩去留、实际测试结果和未执行事项。
