# REPORT · ChataiPro API 推广页交付与上线报告

- **交付/核验时间**：2026-12-22（Asia/Shanghai）
- **线上地址**：<https://uppercrusteve.github.io/chataipro-api/>（HTTPS，HTTP 200）
- **源码仓库**：<https://github.com/uppercrusteve/chataipro-api>（public，`main`）
- **站点上线 commit**：`d146f6d975bae6038d92c961e8a5cc70932343e0`（`d146f6d`，站点代码、资产、脚本、Pages workflow、LICENSE）
- **Pages CI（上线）**：run [`51027666933`](https://github.com/uppercrusteve/chataipro-api/actions/runs/51027666933)，`attempt 2 = completed / success`，部署 job success，环境 `github-pages`
- **文档 / QA 摘要追加 commit**：位于 `d146f6d` 之后的 `docs: add README, launch kit, QA evidence and report` 提交；只新增 README / LAUNCH_KIT / REPORT / QA 摘要与关键截图、更新 QA/检查脚本，**不修改 index.html 与 assets**，部署产物 `_site` 与上线 commit 相同（线上各资源 SHA-256 与本地一致，见下）。最终 HEAD 以仓库 `git log -1` 为准。

## 1. 需求落地对照

| 要求 | 落地（可核验） |
| --- | --- |
| Qwen4 免费引流（更新需求） | Hero 首屏玻璃胶囊 `Qwen4 免费体验 / 注册即可用 Qwen4 免费入口`（可点击到注册页）；独立冰青玻璃卡（#qwen4）大字 `Qwen4 免费体验` + 按钮「注册账号，体验 Qwen4」；标题/og 图/跑马灯/最终 CTA/FAQ 均同步。 |
| 免费边界与非全站免费 | 多处明示「免费的是 Qwen4 引流入口，站点并非整体免费」「Qwen4 的免费范围与规则，以注册后站内说明及邮件确认为准」；FAQ Q1/Q2/Q3/Q7 再答；未写额度/速率/上下文/期限；未出现「全站免费 / 永久免费 / 无限免费 / 免费额度 / 白嫖 / 注册即送 / 0 元」。 |
| FAQ 关键问答 | Q1（默认展开）原文：「Qwen4 免费，那 DeepSeek 也免费吗？」→「不是。免费的是 Qwen4 引流入口，注册后可以先体验；主打 Uncensored 取向的 DeepSeek V4 Flash 是付费服务，当前没有开通自助充值，需要邮件联系站长 uppercrusteve@gmail.com 咨询并办理充值。…」 |
| 付费非免费、付费主推 | Hero 切换板：`免费引流 Qwen4 免费体验` vs `付费主推 Uncensored 取向的 DeepSeek V4 Flash · 付费服务，无自助充值`；象牙票据区（#pricing）大标题「免费有边界，付费说在前」+ 收据卡；付费主推 DeepSeek V4 Flash 巨型字排版（#model）。 |
| 需先注册 & 真实注册入口 | 7 个注册链接全部 `href="https://api.chataipro.ccwu.cc/register"`，`target="_blank"` + `rel="noopener noreferrer"`；没有指向 `/login` 的「注册」按钮。 |
| 无自助充值、必须邮件 | 全站反复写明「当前没有开通自助充值 / 当前无自助充值」「充值需邮件联系站长」；14 个 `mailto:` 全部收件人 `uppercrusteve@gmail.com`，其中 6 个带预填主题与正文（要求写注册邮箱、价格、额度、开通需求）。邮箱在 Hero、步骤 02、最终 CTA 均显著展示，3 个复制按钮。 |
| 不编造价格/性能/隐私/认证 | 不列任何价格、速率、uptime、用户数、评价、上下文/参数、协议兼容细节、官方认证、隐私承诺；只引用站方首页当时可见口径「一个 API 密钥可调用已接入模型」「按量计费（以沟通为准）」。FAQ/页脚明确标注来源与「以站长邮件回复为准」。 |
| Uncensored 克制表述 | 多处小字：「Uncensored 取向」为主打定位，不构成对单次输出的绝对保证，实际输出受上游模型与部署策略影响。 |
| 设计 | 极光深墨 + 冰青（Qwen4 免费）+ 暖橙（付费主推/主行动）+ 象牙票据；液态玻璃镜片随指针视差、环形轨道字、斜切象牙跑马灯（可暂停）、巨型字排版、收据式付费说明（虚线撕口/条码/付费章）、FAQ 手风琴、最终 CTA。非普通 SaaS 模板。 |
| 响应式与可访问性 | 320–1440 实测 5 档无横向溢出；96 组关键文本/交互对比度检查全部达标（最低 4.57）；跳转链接、`focus-visible`、≥44px 关键控件、`prefers-reduced-motion`、`prefers-contrast: more`、`forced-colors`、无 JS 可读；`details/summary` 原生语义；唯一 h1；CSP；无第三方请求。 |
| 交付物 | `index.html`、`assets/css/style.css`、`assets/js/main.js`、`assets/img/*`（favicon.svg/ico、PNG 图标、og.png 1200×630 原创设计卡）、`README.md`、`LICENSE`（MIT，覆盖原创页面代码）、`LAUNCH_KIT.md`、`REPORT.md`、`scripts/*`、`.github/workflows/pages.yml`、`qa/*`。 |

## 2. 真实浏览器 QA（Playwright-core + 本机 Chrome，headless）

同一套 `scripts/qa.mjs` 对本地静态服务与**线上 URL** 各跑一次，结果均为 **PASS · 0 failures**（`qa/last-local.json`、`qa/last-live.json`；线上完成时间 2026-12-22T10:09:18Z）。

| 视口 | scrollWidth / clientWidth | 页面高度 | 越界元素 | 文本横向裁切 | 纵向裁切 | 非预期重叠 | <44px 关键控件 | 进场后隐藏项 | console error | 失败请求 | 第三方请求 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1440×900 | 1440 / 1440 | 8288px | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1024×768 | 1024 / 1024 | 7601px | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 768×1024 | 768 / 768 | 9540px | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 390×844（触屏） | 390 / 390 | 10829px | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 320×568（触屏） | 320 / 320 | 11750px | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

本地与线上结果一致；`qa/last-live.json` 中以上 5 档同样全部为 0 问题。

**交互与可访问性实测（1440 桌面 + 390 触屏）**

- **复制邮箱 ×3**：点击/轻触后按钮 `data-state="copied"`、组内 `role="status"` 文本「邮箱已复制」、剪贴板实际读回 `uppercrusteve@gmail.com`；2.4s 后按钮文字复位为「复制」。390 触屏轻触同样成功。旧式 `execCommand` 回退仅在 Clipboard API 不可用或失败时触发，失败会显示「复制失败，请手动选择邮箱地址」。
- **跑马灯暂停/继续**：`animation-play-state` `running → paused → running`；按钮 `aria-pressed` 同步 `false → true → false`，`aria-label` 同步「暂停要点滚动 ↔ 继续要点滚动」。
- **液态镜片视差**：指针在镜片左上 `--px/-0.320`、右下 `--px/0.448`，`.lens-rig` transform 矩阵随位置变化；移出后 `--px=0, --py=0`、矩阵复原；Hero 聚光 `--sx=66.20%` 同步更新。
- **FAQ**：初始 `[true,false×7]`；点击 Q2 后仅 Q2 展开；键盘 Enter 在 Q3 后仅 Q3 展开；焦点环 `solid 2px rgb(255,224,138)`。390 轻触 Q2 可展开。
- **锚点**：点击导航「付费说明」→ hash `#pricing`、`scrollY=4355`、目标顶部距视口顶 92px（固定头 76px，留 16px 呼吸）。
- **prefers-reduced-motion**：`.lens-orbit/.lens-float/.lens__blob/.bubble/.ticker__track` 的 `animation-name: none`；跑马灯 `transform: none`、暂停按钮隐藏、第二组 `aria-hidden` 副本隐藏、文案换行居中静态展示；镜片 `transform: none` 且移动鼠标仍为 none；所有 `[data-reveal]` 与 Hero 元素 opacity 1；`scroll-behavior: auto`；无溢出。
- **无 JS**：无 `js` 类，`[data-reveal]` 全部可见（0 隐藏），页面高度 8288px，FAQ 初始展开答案可见，原生 `details` 点击可切换，7 个注册链接仍在；无 console/请求错误。
- **对比度**：96 组关键文本/交互配色全部通过；最低 4.57（ticker 星形装饰），其余正文均 ≥4.5、大标题 ≥3。无外部字体请求。
- **实际加载字体（CDP `CSS.getPlatformFontsForNode`）**：中文 `Microsoft YaHei UI`、衬线强调 `Noto Serif SC`、拉丁展示 `Bahnschrift`、票据邮箱 `Cascadia Mono`、符号 `Segoe UI Symbol`（✦ 回退）；均为本机字体，`isCustomFont=false`。字体栈已配 PingFang SC / HarmonyOS Sans SC / Songti SC / STSong / SimSun / DIN Alternate 等跨平台回退。

**静态文案 / 链接守卫（`scripts/check-site.mjs`，本地与 CI 均通过）**

- 可见正文 5551 字符；必需事实 24 项全部命中；唯一 h1；8 个 FAQ；3 个复制按钮。
- 「免费」在可见正文出现 70 次，**全部**处于 Qwen4 或免费边界语境（自动逐处审计）；禁用/易误导表述列表 0 命中；CSP 存在；外部资源 0；本地资源全部存在。
- 注册链接 7 个（均 `/register`）；`mailto:` 14 个（预填咨询 6 个，收件人均为 `uppercrusteve@gmail.com`，主题含「注册邮箱」，正文含「注册邮箱 / 价格 / 额度 / 开通」）；全文仅此一个邮箱地址。
- `LAUNCH_KIT.md`：`scripts/check-launch-kit.mjs` 检查 13 个文案块全部通过（X 280/280、266/280 加权长度；每个正文块同时含 Qwen4 免费钩子、付费 DeepSeek V4 Flash、注册链接、邮件充值邮箱、免费边界说明、无禁用语）。

## 3. 线上可用性与注册链接核验

`GET https://uppercrusteve.github.io/chataipro-api/` 及静态资源全部 **HTTP 200**，并与本地文件 SHA-256 一致：

| 资源 | HTTP | Content-Type | 字节 | SHA-256 = 本地 |
| --- | --- | --- | --- | --- |
| `/`（index.html） | 200 | text/html; charset=utf-8 | 50586 | 是 |
| `/assets/css/style.css` | 200 | text/css; charset=utf-8 | 69344 | 是 |
| `/assets/js/main.js` | 200 | application/javascript; charset=utf-8 | 6919 | 是 |
| `/assets/img/og.png` | 200 | image/png | 910158 | 是 |
| `/assets/img/favicon.svg`、`favicon-32.png`、`apple-touch-icon.png`、`favicon.ico` | 200 | 对应类型 | 553 / 1337 / 6878 / 4768 | 是 |
| `/assets/robots.txt` | 200 | text/plain; charset=utf-8 | 23 | 是 |

> `LICENSE` / `README.md` 不进入 Pages 部署包（GitHub 仓库内可见），因此站点根下 `/LICENSE`、`/README.md` 404 属预期。

**站方页面复测（无头 Chrome，2026-12-22）**

- `https://api.chataipro.ccwu.cc/` → 200，标题 `Home - Sub2API`，可见「获取一个 API 密钥，即可调用所有已接入的 AI 模型，无需分别申请。」「按量计费」「用多少付多少」等。
- `https://api.chataipro.ccwu.cc/register` → 200，标题 `创建账户 - Sub2API`，输入框占位符依次为「请输入邮箱」「创建一个安全的密码」「再次输入新密码」「输入优惠码（可选）」，按钮「创建账户」，文字含「已有账户？登录」。
- 说明：公开首页当时未直接显示 Qwen4 或 DeepSeek V4 Flash；这两项与邮箱来自推广需求，README 与页面脚注已如实说明。

## 4. 截图证据（真实无头 Chrome 渲染，未修图）

目录：`E:\codingspace\promotions\chataipro-api\qa\shots\`（仓库保留关键集，其余按 lead 要求清理以控制仓库体积）。

- 桌面：`live-1440-hero.png`（1440×900）、`live-1440-full.png`（1440×8288 全页）、`live-1440-qwen.png`（Qwen4 免费卡）、`live-1440-pricing.png`（付费说明收据）、`local-1440-model.png`、`local-1440-start.png`、`local-1440-faq.png`、`local-1440-faq-open-q3.png`、`local-1440-final.png`、`local-1440-footer.png`
- 移动：`live-390-hero.png`（390×844）、`live-390-full.png`（390×10829）、`live-390-qwen.png`、`local-390-pricing.png`；`live-320-hero.png`（320×568）、`live-320-full.png`（320×11750）、`local-320-qwen.png`、`local-320-pricing.png`
- 其他档位 / 模式：`local-1024-hero.png`、`local-768-hero.png`、`local-768-qwen.png`、`local-1280-reduced-motion-full.png`、`local-1440-nojs-full.png`
- og 分享图：`assets/img/og.png`（1200×630，原创设计卡，含 Qwen4 免费体验钩子、付费主推、邮件、免费边界小字；布局检查无重叠、无溢出）。

## 5. Pages CI 记录

- 触发：push `main`（`d146f6d`）→ workflow「Deploy GitHub Pages」。
- 首次 run `51027666933` attempt 1：`Guard copy and links`、`Stage static site` 成功；`Configure Pages` 失败（`Get Pages site failed … Not Found`）——原因是 workflow 启动早于通过 API 启用 Pages（`POST /repos/uppercrusteve/chataipro-api/pages {"build_type":"workflow"}`）。
- 启用 Pages（Source: GitHub Actions）后对同一 run 执行 `rerun-failed-jobs` → **attempt 2 全绿**（build + deploy，环境 github-pages）；线上 URL 随即 200。
- 文档/QA 追加提交后，workflow 再次触发并成功（见 GitHub Actions 最新 run；部署产物不变）。
- workflow 权限仅 `contents: read`、`pages: write`、`id-token: write`；仅 `main` push 与 `workflow_dispatch`；`concurrency: pages`；部署包含 `index.html`、`assets/`、`robots.txt`、`sitemap.xml`、IndexNow 密钥验证文件与 `.nojekyll`。

## 6. 未验证项与残余风险

1. **Qwen4 免费 / 付费主推定位来源**：来自站长推广需求；站方公开首页当时未列 Qwen4、DeepSeek V4 Flash。模型实际可用性、是否长期提供、实际输出是否符合「Uncensored 取向」期待均未实测；页面已明确「定位非保证」「以站内说明及站长回复为准」。
2. **Qwen4 免费边界未明**：额度、速率、期限、可用条件均未获站方数字确认；页面统一写「以注册后站内说明及邮件确认为准」，没有承诺具体数值。
3. **未真实注册 / 未发测试邮件 / 未充值**：无法确认邮箱收件可达性、回复时效、资费、支付方式、到账时间与真实开通流程；页面所有价格相关问题均引导邮件确认，`mailto` 由真实 Chrome 验证链接格式与参数，但未实际发送邮件。
4. **站方白牌状态**：站方页面标题仍为 Sub2API，公开首页模型图标为 Claude/GPT/Gemini/Antigravity；若站方改版或调整注册页字段/优惠码规则，页面标注日期为 2026-12-22，需以站方最新说明为准。
5. **浏览器覆盖**：仅用 Windows 本机 Chrome headless（Playwright-core）实测 1440/1024/768/390/320、reduced-motion、no-JS；未在 Safari/Firefox/真机 iOS/Android 上跑。字体依赖系统回退（Windows 上为雅黑/Bahnschrift/Noto Serif SC/Cascadia Mono），其他系统可能字宽略有差异。剪贴板在权限被拒时走旧式回退并给出失败提示；`mailto` 最终行为取决于访客本机邮件客户端。
6. **托管侧日志**：页面自身无统计、无 Cookie、无第三方请求；GitHub Pages 托管方的基础访问日志不在页面控制内，页面未作隐私承诺。
7. **首次 CI 失败**：已通过启用 Pages 后 rerun 解决，线上目前 200；记录保留在此，不掩盖。

## 7. 结论

**DONE / PASS**：首页已真实上线于 <https://uppercrusteve.github.io/chataipro-api/>，7 个注册链接指向真实 `/register`、邮箱 `uppercrusteve@gmail.com` 与充值咨询 `mailto` 可核验；Qwen4 免费引流与付费 Uncensored 取向 DeepSeek V4 Flash（无自助充值、邮件联系）区分清晰；本地与线上 Playwright QA 均为 0 failures。

## 8. Lead 追加：主页入口、搜索与索引（18:23–19:04）

- 个人主页 `uppercrusteve/uppercrusteve` 首屏在 hero 下新增推广块（commit `0ee18e2`）：**Qwen4 免费体验**为钩子，同时写明**不是全站免费**、付费主推 Uncensored 取向 DeepSeek V4 Flash、无自助充值、必须邮件 `uppercrusteve@gmail.com`；包含注册、邮件咨询和推广页三个入口。已读取远端 raw README 验证上线。
- 推广页追加 SEO：canonical 已有；新增 JSON-LD `WebPage/Service/Offer/RegisterAction`（CSP 用 `sha256-HalHPHLOdu5kVf2/kdgCl23ZvF239kO5lYDkk5WnAPc=` 放行，Playwright 复测 0 console error、390px 无溢出）；新增 `robots.txt`、`sitemap.xml`、IndexNow 验证文件。修复 Pages 产物未复制这些根文件的问题并部署（commit `0c19ffa`，Pages run success），线上三者均 HTTP 200 且 robots 正确声明 sitemap。
- IndexNow 已向 `api.indexnow.org/indexnow`（HTTP 202 Accepted）和 `www.bing.com/indexnow`（HTTP 200）提交 `https://uppercrusteve.github.io/chataipro-api/`；这是收录通知，不保证收录排名或流量。
- 仓库补充 topics：`ai-api,ai-tools,api-gateway,deepseek,deepseek-v4-flash,qwen4,uncensored-ai,chataipro`；homepage 为推广页；当前 public，0★/0F（新站，尚无自然增长）。
- 口径仍未改变：Qwen4 免费范围、DeepSeek V4 Flash 实际可用性与资费未注册实测；推广文案全部保留“以站内说明/站长邮件为准”，不承诺结果。
