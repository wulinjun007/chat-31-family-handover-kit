# 验证

验证时间：2026-12-22 17:37（上海时间）

## 自动化测试

| 测试 | 结果 |
|---|---|
| 核心计算 `node tests/core.test.js` | 22/22 通过 |
| 界面 `node tests/ui.mjs`（本地 127.0.0.1:8951，12-17） | 22/22 通过 |
| 界面 `node tests/ui.mjs`（线上 GitHub Pages，12-22） | 21/22；唯一未通过项是「无脚本报错」，原因是浏览器自动请求站点根目录的 https://wulinjun007.github.io/favicon.ico，该文件不存在（404）。页面自身引用的资源全部 200，其余 21 项全部通过 |

界面测试覆盖：两张 AI 图加载、10 个章节且最后一节为 verify、仓库表 12 行且评分卡按钮写 12 张、目录树 11 行、改根目录与 PowerShell 命令、命名检查（3 个中 1 个合格、建议名 20260315_房产证_v01.pdf）、索引里写密码被拦下、索引 CSV 下载、季度核对逾期 46 天、3-2-1 盖章、演练 5 步完成与「需要协助」、刷新保留、交接一页纸实时生成、写手机号禁止打印、自检 6 条、标签键盘切换、axe WCAG A/AA 0 违规、390px 无横向溢出。

## Top 3 试跑

| 仓库 | 结果 | 证据 |
|---|---|---|
| restic/restic | 实测通过 | trials/t1_result.json：0.18.0，11 个文件，check --read-data 通过，恢复后与原目录一致，改动原文件后比对显示不同 |
| FiloSottile/age | 实测通过 | trials/t2_result.json：1.2.1，解密后 SHA-256 一致，密文中无明文，错误钥匙被拒绝 |
| Parchive/par2cmdline | 实测通过 | trials/t3_result.json：0.8.1，检出损坏，修复后 SHA-256 与原文件一致 |

## 线上 HEAD 检查

| 路径 | 状态 |
|---|---|
| / | 200 |
| report.md | 200 |
| app.js | 200 |
| lib/core.js | 200 |
| data/seed.js | 200 |
| assets/img-data.js | 200 |
| media/branches.svg | 200 |
| media/repos/01.svg | 200 |
| .nojekyll | 200 |
| trials/VERIFY.md | 200 |

## 部署说明

- 提交：main 与 gh-pages 当前都是 9469b73（2026-12-17 18:53 上海时间，「上线：对话 31 十项内容与交互工具」）；本页是下一次推送，加入线上验证结果。
- GitHub Pages 从 gh-pages 分支托管，没有使用 Actions；根目录有 .nojekyll。
- 12-22 核对：本地 index.html、report.md、app.js 与线上内容的 SHA-256 一致。
- 对话里的资料与说法没有独立核验，标注「来源：用户 Grok 对话，未独立核验」；文件夹名称和演练步骤为本站建议值。
