# 流程文档版发布组成与旧站保护

状态：本组只完成本地脚本、固定基线、工作流草案及测试；未创建远程分支、提交、PR、合并或部署。实际远程操作由主控执行。脚本和两份工作流模板在本报告完成后冻结。

## 1. 固定发布契约

旧站快照来自 `Pixman022/fresnica-ui` 的 Pages run `46380438319`、artifact `15358432260`，源提交 `8fd936dd25f3593583698c514ddb893c8adab23a`。已下载原 ZIP 的 SHA-256 是 `4b1fa9c7dede1d026d1b7cdabdbe56c6b5ecb094127eefc79f8af2c3361d3ac1`，与 GitHub artifact digest 相同。仓库内 `deployment/frozen-baseline/site/` 保存解包后的 **109 个旧发布文件，共 9,966,020 字节**；`files.sha256` 原始清单哈希固定为 `9bc66c67514ef769f0ebf0c0e598b9c52a87b4fcd1c7587d5d8e53205e46e504`。这份证据来自已部署 artifact，并非对全部 CDN 文件的即时重新抓取；发布前仍须核对最新 deployment 是否发生变化。

发布输出默认是 `flow-pages-dist/`，组成严格限定为：

- 旧 artifact 的 109 个完整路径，保留 Web 1.1 demo、V2、V3、orb、字体和共享构建资源。
- 唯一可变旧文件是 `fresnica-v3-motion-preview/mobile-gallery-system.js`。变化只能是固定、幂等的尾部 IIFE，给 `.preview-sidebar` 增加“打开流程文档版”链接。原脚本全部字节仍是前缀，手机内部内容和旧 storage 均不变。
- `public/fresnica-flow-preview-20261130/` 的当前新源码全部原样复制至同名发布目录。
- 仅在新目录追加 `deployment-manifest.json`，列出每个发布文件的哈希、字节数、固定旧源 SHA、当前新源 SHA 和是否有未提交源码。清单明确排除自身哈希。

首次本地组合结果为 **108 个完全相同的旧文件 + 1 个精确追加脚本 + 78 个新源码文件 + 1 份发布清单 = 188 个发布文件**。后续新源码文件数量可以随最终整合变化，旧 109 个路径及 108 个原字节保护不变。

冻结目录由 `.prettierignore`、ESLint generated-output ignore 排除格式化，理由是字节契约；完整哈希验证负责校验其每个文件。新源码、脚本和工作流仍须通过正常格式化与仓库 CI。不得运行格式化器重写旧基线来消除检查失败。

## 2. 脚本与本地命令

在仓库根目录运行：

```bash
node scripts/compose-flow-preview.mjs
node scripts/verify-flow-deployment.mjs
node scripts/test-flow-deployment.mjs
```

组合器使用临时目录构建并完整验证，成功后才替换带本项目生成标记的旧输出目录；不会删除未带标记的任意目录。旧基线的任一字节变化、额外路径、删文件、符号链接、硬链接、大小写冲突、非普通文件或路径穿越均不能通过。原样组合后再次验证新文件与源码完全一致，并检查 HTML/CSS 的本地链接和新 storage 命名空间。全部新 JavaScript 执行 `node --check`。

生产工作流必须在最终提交的干净 checkout 上运行：

```bash
node scripts/compose-flow-preview.mjs --source-sha "$SOURCE_SHA" --require-clean
node scripts/verify-flow-deployment.mjs --source-sha "$SOURCE_SHA" --require-clean --publisher
```

`SOURCE_SHA` 必须为当前 checkout 的完整 40 位 SHA；`--require-clean` 检查新版目录、scripts、deployment、工作流及模板不存在未提交修改。本地当前未提交实现会明确记录 `dirtySource: true`，不可冒称是已提交可发布版本。测试生成的 execution JSON 报告不属于发布源码污染。

`--publisher` 使用 Actions 的 `GITHUB_TOKEN` 只读查询 GitHub：校验最新 main 仍等于本次源 SHA；校验旧 V3 分支的 `.github/workflows/pages.yml` 与本仓库 `execution/workflows/pages-v3-validation.yml` **字节完全一致**；逐一检查旧分支 Pages 的 requested、waiting、pending、queued、in_progress 查询均返回空的 `workflow_runs` 数组。每个状态的第一页只要包含实际运行记录就阻断，并输出 id、status、head_branch；缺失或非数组响应也阻断。`total_count` 不作为运行记录证据。API 错误及权限不足会失败，不会默认为已退休。

2026-11-30 首次 main 自动 Pages run `46433813250` 在 publisher 检查处失败，未进入上传或部署。日志报告仍存在 in_progress 旧运行；后续只读的 repository-level 同分支、同状态查询返回 `total_count: 8` 与 `workflow_runs: []`，是汇总计数与实际记录不一致的旁证，并非原 workflow-level 请求响应的直接记录。因此本次最小修复以真实记录数组判断活跃运行，并保持全部五种状态、main 精确 SHA、V3 工作流原字节及旧文件保护条件。

发布后执行：

```bash
node scripts/verify-flow-deployment.mjs --source-sha "$SOURCE_SHA" --require-clean --url "$PAGE_URL"
```

这会以 6 路并发抓取全部发布文件，使用查询参数避开旧 CDN 缓存，逐文件比较 SHA-256。单文件最多重试 5 次，任何旧文件或新文件不匹配都会让步骤失败。该检查是事后观测，不会自动再次部署或回滚。

## 3. 两个发布入口的切换顺序

不能仅创建新分支或新目录就宣称旧站安全：GitHub Pages 部署的是完整 artifact，旧 V3 的原 publisher 仍可能把新目录整体移除。

1. 从旧 V3 分支当前精确 SHA 新建独立分支，只把 `execution/workflows/pages-v3-validation.yml` 的完整内容写入该分支 `.github/workflows/pages.yml`；保持所有旧静态源码原字节。PR 目标为 `design/website-vision-motion-concept-2026-10-27`。
2. V3 新工作流只有 `contents: read`，无 Pages / OIDC 写权限，无部署环境、上传或部署动作。它校验 **60 个固定 V3/orb 源码哈希及冻结 V2 原文**，逐一检查 JS 语法，并以固定 Web 1.1 源 `4b8456d8523e3ee2cb4647686c69c33eab7d7c69` 执行 `npm ci`、production audit 和 `npm run build:demo`。它没有变成空门禁。
3. V3 PR 验证通过后合并，等待新验证任务结束；排空两个旧 publisher 的排队、运行、待环境审批任务。不要重跑旧部署 run。新的自动守护还会检查旧 V3 活跃任务，但主控仍须在首次切换时检查历史 main 任务。
4. main 实施 PR 包含新版、冻结基线、脚本、上述模板和必要文档，并用 `execution/workflows/pages-main.yml` 替换 main `.github/workflows/pages.yml`。按现有保护分支规则通过 `Full quality gate` 后再合并，不能直写 main 或伪造 required check。
5. main 新 Pages 工作流成为唯一 publisher。它只接受 main 手动触发或本仓库 main CI 成功的触发；再次运行 production audit、`npm run ci`、四组真实 DOM 验证、索引验证、发布保护测试和 demo build。最终上传的是完整组合产物，并在上传前、部署前两次检查最新 main 与 V3 退休状态。
6. 部署成功后逐文件验证线上产物，再由主控检查旧入口、新入口、版本切换及关键浏览器流程。旧版“回去”链接由新版宿主提供；旧版唯一新增外壳入口直达新版索引。

后续 V3 内容更新必须形成新的评审：在 main 明确更新捕获基线、固定清单与契约常量，并同步 V3 验证模板；然后由 main 统一发布。仅向 V3 提交静态修改不会继续自动上线。不要通过恢复 V3 的 Pages 写权限绕开这一发布渠道。具备仓库写入/Actions 管理权限的人仍能主动重跑退休前的历史工作流或修改保护规则；源码守护不能撤回管理员权限。运营约定是禁止重跑退休前 Pages run，恢复发布必须走当前 main 组合。

## 4. 权限与 required check 复核

main 现有规则由主控只读确认：ruleset `24981097` 要求 `Full quality gate`，来源 app `15368`，strict 为 true，无 bypass。实施不修改该规则；现有 `.github/workflows/ci.yml` 的 `pull_request` main 触发、quality job 名称、原依赖和执行步骤均保留，同时新增 `document_flows` 依赖，使四组 DOM、索引、响应式审阅及发布保护测试成为合并门禁。因此正常 PR 仍生成原 required check；部署工作流没有在 PR 上申请发布或写仓库权限。

main 发布 job 的最小用途明确：`contents: read` 用于 checkout 和读取 refs/workflow；`actions: read` 用于确认旧运行已排空；`pages: write` 与 `id-token: write` 用于官方 Pages deploy；环境继续使用已有 `github-pages`，遵从其分支和审批规则。没有 `contents: write`、`pull-requests: write`、`checks: write`，不自动合并、不写状态代替真实测试。V3 验证只有 `contents: read`，不能部署。

远程 Git Data API 提交工作流变动，需要连接器本身具有仓库 Contents 写入和适用的 Workflows 写入权限；创建 PR 还需要 Pull requests 写入。工作流中的 `permissions` 声明不会授予连接器这些权限，也不能绕开主分支 ruleset。当前本组只做读和本地操作，尚未通过实际 workflow commit 验证连接器的 Workflows 写入能力。若远程 API 因该权限拒绝，主控应明确报告缺失权限并保留可提交的文件，不改分支保护、不伪造检查，也不改用未受保护的旧发布入口。Git blob 接口支持 base64，但本次不依赖未验证的大 ZIP 上传；基线采用普通文件树，已存在的相同 blob 可以复用。

官方接口依据：

- [GitHub Pages 自定义工作流与最小部署权限](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Git reference 更新及 Contents / Workflows 权限](https://docs.github.com/en/rest/git/refs#update-a-reference)
- [Workflow runs 状态筛选及 Actions read 权限](https://docs.github.com/en/rest/actions/workflow-runs#list-workflow-runs-for-a-workflow)

## 5. 实际验证与交接

`node execution/verify-c-flows.mjs`：37 组通过；包括独立口令、Memo 更新清空旧输入、按 origin/account/network 撤销、跨上下文失效、未知交易哈希保留、节点切换限制、语言回退、隐私同意和全部 C 条件状态。报告为 `execution/verification-C.json`。

`node scripts/test-flow-deployment.mjs`：20 组，其中正常组合、版本入口 DOM 与主 publisher 正向条件通过；负向覆盖伪造 inventory 后修改旧内容、删除旧文件、超出唯一脚本追加白名单、新内容与源码不符、越界新增文件、符号链接、硬链接、脏来源、错误源 SHA、无标记目录、坏本地引用、旧 storage 键、损坏基线、过时 main、仍可发布的 V3 工作流和旧活跃任务。既有 publisher 组同时验证非零陈旧汇总配空数组可通过、零汇总配实际记录在五种活跃状态均阻断、缺失或错误数组类型必失败，组数仍为 20。结果写 `execution/verification-deployment.json`。

上述 publisher API 分支通过本地受控响应验证；**没有宣称真实 GitHub 的 V3 publisher 已退休或新 main 已发布**。最终真实 `--publisher` 和 CDN 全文件验证应由实际发布 workflow 执行。main Pages 模板和 CI 均保留最终命令 `qa-root.mjs`、`qa-A.mjs`、`test-wallet-flows.mjs`、`verify-c-flows.mjs`，并执行索引、响应式审阅和发布保护测试。

已同步 `docs/development/build-and-release.md` 及中文镜像的 Demo Site 小节：先验证 demo build，再发布固定旧 artifact 与新目录的组合。不要以新鲜 demo build 覆盖已保护的旧 root 页面。`npm run check:docs` 已通过。
