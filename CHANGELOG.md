# Changelog / 更新记录

本文件记录版本内容；应用版本来自 `package.json`。公开源码、标签与部署应以各自实际提交及验收记录为准。

This file records version changes. The application version comes from `package.json`; use actual commits and validation records for repository, tag and deployment identity.

## 1.1.2

- 工作台站务信息移入「数据与设置」中的关于面板。首页展开页脚时与演示按钮分开，公开说明页保留中英文入口。 / Find site information under About in Data & settings. The expanded home footer stays clear of the demo button. Both public guides keep their links.

## 1.1.1

- 访客设置整合灯光、环境动效、分享和反馈，声音独立开关。说明页在设置中切换语言，页脚直达相应语言的版权、服务条款、隐私政策、退款政策和联系页。 / Visitor settings group lighting, motion, sharing and feedback. Sound has its own switch. The guides offer a language switch and direct links to copyright, terms of service, privacy, refund and contact pages in each language.
- 让首页与中英文使用说明指向同一款应用和发布者骨汤造物所，补充发条市集入口。保留本机档案、隐私与抓取设置。 / Connect the app and both guides to Brothforge and Stall & Sprocket. Local records, privacy controls and crawler preferences are unchanged.

## 1.1.0

- 亮版与暗版可分别设置自选强调色，并提供快速选色；动作、选中态和光门细节随之变化，状态标签、品牌标志及加载页保持固定语义。 / Set separate custom accents for light and dark themes, with quick choices; action states and portal details follow the accent while status labels, branding and loading retain their semantics.
- 更新现役 AI 整理模板至 V1.5，并在指南和「设置 → 使用 AI 协作」提供原文下载与 JSON 导入入口。 / Update the current AI organization template to V1.5, with original-byte downloads and JSON import entry points in the guide and Settings.
- 完善工作区与指南界面；浅色工作区礼物提示改为浅底深字，并更新离线缓存身份。 / Refine the workspace and guide; use a light gift tooltip in the light workspace and refresh the offline cache identity.
- 业务数据结构不变，已有正式档案无需迁移。 / No business-data schema change or archive migration.

## 1.0.2

- 训练室随天堂/地狱主题使用当前首页的天使/堕天使，切换即时生效。 / Training artwork now follows the current homepage angel/fallen angel when switching themes.
- 移除运行样式及离线预缓存对已淘汰统一插画的引用；原始素材保留在历史版本中。 / Remove the retired unified illustration from runtime styles and offline precaching; historical releases retain their original assets.
- 新增即时切换及真实离线图片解码回归，并将训练室回归加入CI。 / Cover live theme changes and offline image decoding, and include the training regression in CI.

## 1.0.1

- 英文搜索摘要精简为140字符，记录Google/Bing验证、站点地图及单页索引请求的真实回执。 / Shorten the English search description and record accepted ownership, sitemap and indexing requests.
- 首页输出 Google/Bing 公开所有权验证标签，支持严格校验的可选百度标签；不添加统计脚本或业务数据上传。 / Publish Google/Bing ownership tags, with strictly validated optional Baidu support; no analytics or business-data upload.
- 上线后复核搜索/AI检索可访问性，保留训练爬虫限制。百度提交按维护者选择暂缓实名认证。 / Recheck search/AI retrieval access and retain training restrictions; Baidu submission is deferred at the maintainer's choice.
- 按版本分支部署验收后合并main；首发v1.0.0保留。 / Verify the deployed version branch before merging main; preserve v1.0.0.

## 1.0.0

### 功能 / Features

- 本地优先的岗位准备、知识库、介绍稿和内容卡片、训练、面试档案、成长分析和决策工作区。 / A local-first workspace for jobs, knowledge, scripts/cards, practice, interviews, analysis and decisions.
- 企业、公务员与事业单位的关联数据、差异化字段和透明规则分。 / Linked enterprise/public-recruitment data, type-specific fields and transparent rule scores.
- 外部 AI 协议与整理模板、结构化导入预览、冲突保留、完整备份及空间独立垃圾箱。 / External-AI protocol/templates, structured import previews, preserved conflicts, full backups and space-specific trash.
- 双主题分层场景，首次默认天堂并保留用户保存的应用主题，加载页固定暗底＋绿色；用户指定天使／堕天使素材、离线资源和默认关闭的同钟双曲 BGM。 / Layered dual-theme scenes default to Heaven on first use, retain saved preferences and use a consistently dark/green loading screen; supplied angel/fallen-angel assets, offline resources and synchronized BGM that starts muted.

### 修复与规范 / Fixes and quality work

- 对不可信导入内容进行上下文转义，保持原 ID 和引用，防止 HTML/脚本注入。 / Escape untrusted imported content while retaining IDs and references to prevent HTML/script injection.
- 完成训练的异步保存持有空间任务锁，编辑器校验归属；完成时刻冻结，保存排队不增加训练时长。 / Hold a workspace lease across training completion, reject stale editors and freeze completion time before storage waits.
- 删除公开音频中的私人元数据，保持压缩音频与解码内容；历史资料和机器操作工件保留本地。 / Remove private audio metadata without changing encoded/decoded audio; retain maintenance history locally.
- 统一键盘焦点、弹窗、表单反馈、触控尺寸、对比度和响应式行为；自动检查不宣称完整无障碍认证。 / Standardize keyboard focus, dialogs, form feedback, target sizing, contrast and responsive behavior without claiming complete accessibility certification.

- 设备存储与安装操作同排对齐、垃圾箱独占下一行；移除决策卡片的决定状态展示，保留编辑与数据。 / Align storage/install controls in one row, place trash on its own row, and remove the decision-status display while preserving editing and data.
- 识别并展示明确的月薪月数后缀（如 `25k~50k×13个月`）；JD 填写不会覆盖已保存或手动修改的薪资月数。 / Parse and display explicit pay-month multipliers such as `25k~50k×13个月`; JD detection preserves saved or manually edited pay-month values.

- 品牌 logo 固定白色轮廓＋绿色通行高亮，加载进度条保持绿色，不随天堂/地狱主题改色。 / Keep the logo's white outline and green passage highlight, with a green loading progress bar in both themes.

### 开源交付 / Source delivery

- MIT 代码许可、独立素材条款、第三方字体说明和固定开发依赖。 / MIT code, independent asset terms, third-party font notices and locked development dependencies.
- 独立站点／源码白名单构建、隐私特征防回归、可复跑浏览器入口。 / Separate allowlisted runtime/source builds, private-data signature regression checks and a reproducible browser-test entry point.
- 完整中英 README、虚构示例、问题模板和发布材料。 / Complete bilingual README, fictional examples, issue forms and release materials.
- 正式站点为 `nextround.apps.brothforge.com`；HTTPS、93个运行资源及关键链路已验证，公开源码位于 [33smeowtastic/NextRound](https://github.com/33smeowtastic/NextRound)。 / The production domain is `nextround.apps.brothforge.com`; HTTPS, 93 runtime resources and core flows have been verified, and the public repository is [33smeowtastic/NextRound](https://github.com/33smeowtastic/NextRound).

### 兼容与已知限制 / Compatibility and limitations

- 本地状态 `schemaVersion: 1`；统一导入支持 `next-round-unified-1.0`、`1.1`、`1.2`，现模板使用 `1.2` 与 V4 来源版本 `4.0.1`。 / State schema 1; unified import 1.0/1.1/1.2, with template 1.2 and V4 source version 4.0.1.
- 没有内置模型、账号、云同步或独立 SRS。真实设备及生产来源的未验边界见 [README](README.md)。 / No built-in model, accounts, cloud sync or independent SRS. Real-device/production verification boundaries are listed in the README.

执行结果以本次实际检查记录为准，不在本文件沿用旧测试计数。 / Use the current execution record rather than historic test counts.
