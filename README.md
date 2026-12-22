# ChataiPro API 推广页

一个独立用户制作的单页推广站，用纯静态 HTML / CSS / 原生 JS 写成：**用 Qwen4 免费体验做低门槛引流，再把有需要的访客引向付费主推——Uncensored 取向的 DeepSeek V4 Flash，以及邮件联系站长充值。**

- 线上地址：<https://uppercrusteve.github.io/chataipro-api/>
- 源码仓库：<https://github.com/uppercrusteve/chataipro-api>（public）
- 站方页面：<https://api.chataipro.ccwu.cc/> ｜ 注册入口：<https://api.chataipro.ccwu.cc/register>
- 站长邮箱：<uppercrusteve@gmail.com>

> 本页是**独立用户推广页，不是 ChataiPro / Sub2API 的官方文档**，不代表站方。页面上的产品、资费、开通与数据规则，最终以站方说明、注册后站内说明及站长邮件回复为准。

## 页面主张（双钩子，必须始终分清）

| 项目 | 页面口径 |
| --- | --- |
| 低门槛引流 | **Qwen4 免费体验**——注册即可用 Qwen4 免费入口。免费的是这一引流入口，**站点并非整体免费**；免费范围与规则以注册后站内说明及邮件确认为准。页面不写具体额度、速率、上下文或期限。 |
| 付费主推 | **Uncensored 取向的 DeepSeek V4 Flash**，付费服务、需先注册。 |
| 充值方式 | **当前没有开通自助充值**，必须邮件联系站长 <uppercrusteve@gmail.com>；站点提供预填主题/正文的 mailto，请访客写明注册邮箱与想咨询的价格 / 额度 / 开通需求。 |
| 口径边界 | 「Uncensored 取向」是产品定位，不是对每一次输出的绝对保证；实际输出仍受上游模型与部署策略影响。 |

页面没有出现「全站免费 / 永久免费 / 无限免费 / DeepSeek 免费 / 白嫖 / 免费额度」这类表述；每一处「免费」都在 Qwen4 或免费边界语境中（`scripts/check-site.mjs` 会逐处检查并统计）。

## 信息核验记录（2026-12-22，Asia/Shanghai）

以下为制作当时用 HTTP 请求与无头 Chrome（Playwright-core + 本机 Chrome）实际观察到的事实：

1. **站方公开首页** `GET https://api.chataipro.ccwu.cc/` → HTTP 200。
   - 无头渲染后的标题为 `Home - Sub2API`（站方当前沿用 Sub2API 的页面模板与项目名）。
   - 可见文案包含「获取一个 API 密钥，即可调用所有已接入的 AI 模型，无需分别申请」「按量计费」「用多少付多少」「按实际使用量计费」等。
   - 页面当时展示的通用模型图标为 Claude / GPT / Gemini / Antigravity；**公开首页当时未直接展示 Qwen4 或 DeepSeek V4 Flash**。因此「Qwen4 免费引流」「Uncensored 取向 DeepSeek V4 Flash 付费主推」「联系邮箱」来自任务方提供的推广信息，本页如实标为推广信息/站方口径，不声称已在首页逐一核验。
2. **站方注册页** `GET https://api.chataipro.ccwu.cc/register` → HTTP 200，无头渲染标题 `创建账户 - Sub2API`。
   - 页面真实字段：邮箱、密码（至少 6 个字符提示）、确认密码、**优惠码（可选）**；提交按钮「创建账户」；已有账户可走 `/login`。
   - 站方 HTML 内联配置当时显示 `registration_enabled: true`、`promo_code_enabled: true`、`payment_enabled: false`、`purchase_subscription_enabled: false`，与「公开注册、优惠码可选、当前无自助充值」一致（仅作辅助证据）。
3. **页面上所有注册链接（7 个）** 均指向 `https://api.chataipro.ccwu.cc/register`，未指向 `/login`，外链均为新窗口并带 `noopener noreferrer`。
4. **邮件链接（14 个 mailto，其中 6 个带预填主题和正文）** 收件人均为 `uppercrusteve@gmail.com`；预填正文要求填写注册邮箱、价格、额度、开通需求。
5. **未核验 / 不承诺**：实际对话输出风格、具体可用模型清单与时段、Qwen4 免费范围/额度/速率/期限、付费模型价格与额度、支付方式与到账时效、API 协议兼容细节、上下文长度、速度、稳定性、uptime、隐私与数据留存、邮件回复时效。页面不编造这些数字或承诺。

## 设计与交互

- **视觉方向**：极光深墨（#05090d）+ 冰青（#8ff3e6，语义上给 Qwen4 免费引流）+ 暖橙（#ff8a52，语义上给付费主推与主行动）+ 象牙票据（付费说明）。液态玻璃镜片、环形字、斜切跑马灯与收据式账单卡片，避免普通 SaaS 模板感。
- **页面结构**：固定玻璃导航 → Hero（Qwen4 免费体验胶囊 + 付费边界切换板 + 液态镜片）→ 象牙跑马灯 → `01` Qwen4 冰青玻璃卡 → `02` 付费主推 DeepSeek V4 Flash 巨型字排版 → `03` 三步开通（先注册，付费再写信）→ `04` 象牙「付费说明」收据卡 → `05` FAQ（8 问，Q1 即回答「Qwen4 免费，那 DeepSeek 也免费吗？」）→ 最终 CTA → 页脚来源与声明。
- **原生交互**：指针驱动的镜片视差与按钮光斑、复制邮箱（Clipboard API + 旧式回退，`role="status"` 反馈）、跑马灯暂停/继续、手风琴 FAQ（原生 `details/summary` + 互斥展开）、平滑锚点、滚动进场。全部可渐进降级。
- **可访问性**：语义地标与标题层级、跳转链接、全部可操作元素可见焦点环、关键控件 ≥44px、`prefers-reduced-motion` 下关闭动画/视差/滚动动画并把跑马灯改为可换行的静态文字、`prefers-contrast: more` 与 `forced-colors` 适配、无 JS 时内容全部可见且 FAQ 原生可切换。
- **隐私**：无统计脚本、无 Cookie、无外部字体或第三方资源请求（CSP 仅允许同源脚本/样式/图片与 `data:` 背景噪点）。仅当访客点击时前往站方页面或唤起邮件客户端。

## 本地预览与 QA

```powershell
# 任意静态服务器即可，例如：
python -m http.server 4173
# 打开 http://127.0.0.1:4173/
```

```powershell
# 静态文案/链接/CSP/资源守卫（无依赖）
node scripts/check-site.mjs

# 真实 Chrome QA（需要 playwright-core 与本机 Chrome；可设 PLAYWRIGHT_CORE / CHROME_PATH）
node scripts/qa.mjs
node scripts/qa.mjs --url https://uppercrusteve.github.io/chataipro-api/

# 重新生成 og.png 与 PNG 图标（可选）
node scripts/build-assets.mjs
```

QA 结果写入 `qa/last-local.json` / `qa/last-live.json`，截图在 `qa/shots/`。本地最近一次全量结果与线上核验结果见 [REPORT.md](REPORT.md)。

## 目录

```
index.html                  页面（静态、无构建）
assets/css/style.css        设计系统、响应式、reduced-motion、强制颜色
assets/js/main.js           原生交互（渐进增强）
assets/img/                 favicon / PNG 图标 / og.png（1200×630 原创设计卡）
assets/robots.txt           允许收录
scripts/check-site.mjs      文案、链接、资源守卫
scripts/qa.mjs              Playwright 真实浏览器 QA（本地与线上）
scripts/og-card.html        og.png 的设计源文件
scripts/build-assets.mjs    将 og-card 与 favicon 渲染为 PNG
qa/                         QA 结果 JSON 与截图
.github/workflows/pages.yml 仅 main 分支触发，最小权限（contents:read, pages:write, id-token:write）
README.md / LAUNCH_KIT.md / REPORT.md / LICENSE
```

## 部署

推送到 `main` 后由 GitHub Actions「Deploy GitHub Pages」执行：`check-site.mjs` 文案守卫 → 仅将 `index.html`、`assets/`、`robots.txt`、`.nojekyll` 打包为 Pages artifact → `actions/deploy-pages` 部署。仓库 Settings → Pages 的 Source 为 **GitHub Actions**。本地 `qa/`、文档与脚本不进入部署包。

## 许可与声明

- 原创页面代码、样式、脚本、原创图形与 QA 工具采用 [MIT License](LICENSE)。
- ChataiPro、Sub2API、Qwen、DeepSeek 等名称与相关权益归各自权利人所有；本仓库不是官方仓库。
- 联系与更正：<uppercrusteve@gmail.com>（站长邮箱；本页内容问题也可在仓库 Issue 提出）。
