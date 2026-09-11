# dsh-plugin-academic-writing 路线图（Roadmap）

> 基线：**v0.1.0**（已发布 npm / 已挂 vertical-toolkits profile）
> 范围：接下来 5 个版本 **v0.2.0 → v0.6.0**
> 规划原则：每个 minor 版本交付 1–2 个可独立验证的新动作；保持纯逻辑模块可单测、无副作用；文件类能力一律走 `ctx.fs` 并做工作区 containment 校验。

## 版本总览

| 版本 | 主题 | 关键交付 |
|---|---|---|
| v0.2.0 | 参考文献管理 | `references` 参考文献列表生成（多条目合并排序）+ `latex` LaTeX 片段模板 |
| v0.3.0 | 结构体检 | `structure` 大纲/标题/字数一致性检查 + `glossary` 术语缩写表生成 |
| v0.4.0 | 表达风险 | `paraphrase` 改写建议与重复短语检测 + `citation_check` 引用完整性双向核对 |
| v0.5.0 | 投稿适配 | `journal` 期刊格式适配模板 + 中英双语写作模板 |
| v0.6.0 | 协作与扩展 | `review` 同行评审工作流 + 自定义引用样式扩展 |

## v0.2.0（下一个版本）— 参考文献管理

### 新增动作
- `references`：输入多条 citation（或引用上文 `citation` 的输出），生成规范参考文献列表：
  - 按 GB/T 7714 / APA 7 / MLA 9 排序与去重（同条目合并）
  - 输出 Markdown 列表（可含 DOI/URL）
- `latex`：LaTeX 模板片段生成：
  - 三线表（booktabs）、公式环境、代码块、`thebibliography` / `biblatex` 参考文献环境
  - 输入列/行/表头 → 输出可编译片段

### 实现位置
- `lib/academic.js`：新增 `buildReferenceList` / `latexTable` 等纯函数（零 DSH import）
- `lib/index.js`：注册 2 个新 action 到 `academic_writing` 工具

### 验收标准
- [ ] `node --check lib/academic.js lib/index.js` 通过
- [ ] 新增单测 ≥ 6 个（排序去重、三种样式、表头转义、公式片段、边界输入）
- [ ] 原有 6 个 action 单测全绿
- [ ] README（en/zh）更新工具表与示例
- [ ] vertical-toolkits profile dump-config 包含新配置

## v0.3.0 ✅ 已完成 — 结构体检

- `structure`：对照大纲检查正文标题层级（H1–H3）、段落字数预算、章节完整度；输出差异清单
- `glossary`：从正文提取术语/缩写（含首现定义），生成术语表（英中对照可配）

## v0.4.0 — 表达风险

- `paraphrase`：检测与用户提供的"参考文本"重复的短语（n-gram），给出改写建议（同义替换/语序调整）
- `citation_check`：正文引用标记 ↔ 文末参考文献列表双向核对（漏引/多余/编号错位）

## v0.5.0 — 投稿适配

- `journal`：常见期刊/学位论文格式模板（字号、标题、摘要、参考文献样式预设），一键生成格式检查清单
- 中英双语写作模板：标题/摘要/关键词的中英对照骨架

## v0.6.0 — 协作与扩展

- `review`：同行评审工作流——评语模板（强度/问题/建议）、修订记录写入工作区文件、版本对比
- 自定义引用样式扩展：用户可提供样式规则（YAML）生成定制参考文献

## 发布节奏

每个版本完成后走完整 dsh-factory 流程：本地验证 → npm publish → GitHub topic → awesome PR（仓库需 ≥1 天且 ≥10 commits，不足则 24h 后空提交重跑 CI）。
