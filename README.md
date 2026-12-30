<h1 align="center">模型雷达 · Model Radar</h1>

<p align="center"><strong>简体中文</strong> · <a href="README.en.md">English</a></p>

<p align="center">对比 9 款 AI 产品的额度重置时间，追踪限时加量、模型发布、API 下线与调价日程。</p>

<p align="center">
  <a href="https://bufan1024.github.io/model-radar/?lang=zh"><strong>打开看板</strong></a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=zh#models">模型动态</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=zh#compare">价格对比</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=zh#prices">价格动态</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=zh#calendar">活动日历</a> ·
  <a href="https://bufan1024.github.io/model-radar/?lang=zh#sources">数据来源</a> ·
  <a href="https://github.com/bufan1024/model-radar/actions/workflows/pages.yml">同步记录</a>
</p>

[![模型雷达首页，左侧对比九款产品的重置时间，右侧展示活动倒计时和近 30 天动态](docs/images/dashboard.png)](https://bufan1024.github.io/model-radar/?lang=zh)

**上图中，Codex 下次什么时候重置？** 左侧「已预告」表示已有重置计划，具体时间还没公布。右侧倒计时显示 Business 重置卡的剩余有效期。截图仅作示例，最新状态请看[线上看板](https://bufan1024.github.io/model-radar/?lang=zh)。

## 查看重置记录与预告

- **查历史**　点击产品名，查看该产品的重置记录。首页将有预告的产品排在前面，再按上次重置时间从近到远排列。
- **核对来源**　点击时间或预告，查看原始消息和适用范围。看板只追踪公开消息，不读取个人账户。实际到账时间以账户为准。
- **看倒计时**　活动会自动轮播。鼠标悬停在某项活动上即可切换并暂停，移开后继续轮播。点击活动可查看详情。

支持 Codex、Claude、Antigravity、MiniMax、Grok、Kimi、Muse Code、Qwen 和 GLM。

看板默认跟随设备的本地时区。右上角可以固定为北京时间、太平洋时间或 UTC，浏览器会记住你的选择。选回「本地」即可重新跟随系统。活动时间按活动当天的夏令时规则换算。

首次直接打开看板时，网站会按浏览器的语言偏好顺序选择中文或英文。如果两者都不在列表中，默认显示英文。手动切换后，下次直接访问会沿用你的选择。从这份 README 打开的链接会显示中文，不影响已保存的偏好。

## 查看新模型与 API 下线日程

[![模型动态，顶部按日期列出近期下线日程，下方按发布时间展示模型](docs/images/models.jpg)](https://bufan1024.github.io/model-radar/?lang=zh#models)

在[模型动态](https://bufan1024.github.io/model-radar/?lang=zh#models)里输入模型名称或 ID，也可以直接点日程上的日期，查看当天受影响的版本。点击一行可查看详情、复制标识或打开原文。

- **分享总览**　把近 30 天最新的 6 款模型和接下来 4 批 API 下线日程放在一张卡片上。总览不受搜索和筛选影响，下线按平台与日期合并。扫码可查看完整列表和迁移建议。
- **分享单条**　点击模型行右侧的分享图标，或在详情里选择「分享这条动态」，即可复制文案或保存图片。发布卡标出发布日期和模型能力，下线卡标出 API、下线日期和公告推荐的替代方案。扫码可以查看对应的模型资料或官方公告。

- **新发布**　采用 [Models.dev](https://github.com/anomalyco/models.dev) 社区目录中的首次公开日期，展示近 180 天有完整日期的记录。不同平台的可用时间可能不同。详情中的目录 ID 用来查资料，调用时请核对平台的 API ID。
- **即将下线 / 已下线**　读取 [OpenAI API](https://developers.openai.com/api/docs/deprecations)、[Anthropic API](https://platform.claude.com/docs/en/about-claude/model-deprecations) 和 [Gemini API](https://aistudio.google.com/docs/deprecations) 的公开文档，展示明确的下线计划及近 180 天的下线记录。只给出最早可能日期的预告不计入日程。快照和别名按 ID 单列，推荐替代以原文为准。

模型动态单独统计，日期沿用来源的日历日期。发布及下线均不计入额度重置次数。参见[目录许可](static/vendor/models.dev-LICENSE.txt)和[厂商图标来源](static/icons/labs/NOTICE.txt)。

## 对比模型价格与追踪调价

[价格对比](https://bufan1024.github.io/model-radar/?lang=zh#compare)展示 9 家 API 平台的文本基础价，单位为美元 / 百万 tokens。搜索模型名或 API ID，勾选不同平台的型号后点击「对比已选」。点击表头可按输入、输出或缓存读取单价排序，点开型号可查上下文分档、下线计划和标价来源。「—」表示缺少数据。平台优惠、返还和实际账单可能与目录标价不同。

[价格动态](https://bufan1024.github.io/model-radar/?lang=zh#prices)同时展示官方调价与限时优惠公告、目录标价变化。可以按厂商筛选、搜索公告原文，或打开详情查看来源和分享卡片。官方公告保留原文摘录，目录价按每百万 tokens 计价，两者独立更新。

**自动跟踪的官方来源**

| 来源 | 抓取范围 |
| --- | --- |
| [OpenAI](https://developers.openai.com/api/docs/changelog)、[Anthropic](https://platform.claude.com/docs/en/release-notes/overview)、[DeepSeek](https://api-docs.deepseek.com/updates)、[xAI](https://docs.grok.com/developers/release-notes) | API 更新日志中明确调价或有期限的优惠。 |
| [Mistral](https://docs.mistral.ai/resources/release-notes) | 先筛选 API 相关的价格或优惠标题，再核对公告正文。 |
| [Kimi](https://platform.kimi.ai/docs/platform-changelog)、[MiniMax](https://platform.minimax.io/docs/release-notes/models) | Kimi 平台月报、MiniMax 模型日志和[价格页](https://platform.minimax.io/docs/pricing/overview)关联的官方文章。 |
| [Z.ai 国际站](https://docs.z.ai/release-notes/new-released)、[智谱国内站](https://docs.bigmodel.cn/cn/update/new-releases) | 两地的更新日志分别抓取，保留计费地区。 |
| [Google Cloud](https://cloud.google.com/model-garden/pricing?hl=en) | Vertex AI 全球标准档有明确起止日期的价格表。 |

[公告解析](official_notices.py)随定时任务运行。日历优先标记调价生效日和优惠起止日，缺少日程时标记公告日。只有月份的公告仅在价格动态里展示。新增公告只有明确时刻和时区才触发倒计时。页面改版、措辞变化、仅登录可见或仅在社交媒体发布的消息可能漏收。可在[数据来源](https://bufan1024.github.io/model-radar/?lang=zh#sources)核对每个来源的同步状态和条数。

- [Google Cloud 价目表](https://cloud.google.com/model-garden/pricing?hl=en)列出 Gemini 3.8 Flash 和 3.7 Flash 的全球标准档价格。半价活动通过返还符合条件净消费的 50% 兑现，**2027 年 1 月 1 日**恢复标准价。官方未注明具体时刻，首页倒计时按**北京时间 16:00（UTC 08:00）估算**，随显示时区换算。两款模型在日历里合并为一条活动。
- 每次同步都会重新读取 [Models.dev 公开目录](https://models.dev/api.json)。已接入平台新增符合条件的文本型号时，自动收录首份报价。以后同平台、同 API ID、同一模型且上下文分档不变时，基础价变化自动生成一条动态。仅长上下文档发生变化时会更新详情。发现时间可能晚于实际生效时间。
- 普通新型号无需手动登记。新增计费平台需在 [catalog_prices.py](catalog_prices.py) 接入。
- 调价历史保留 180 天。来源异常时保留上次成功的数据并提示。首次抓取 Google 价格失败时使用[已核验的价目快照](data/vertex-prices.json)。清理 Actions 缓存后，目录标价会重新建立基线。

## 按日期回看，生成分享卡片

<p align="center">
  <a href="https://bufan1024.github.io/model-radar/?lang=zh#calendar"><img src="docs/images/calendar.png" width="49%" alt="活动日历按消息日期展示产品图标，支持搜索和筛选"></a>
  <a href="docs/images/share-card.png"><img src="docs/images/share-card.png" width="49%" alt="MiniMax 闲时双倍额度分享卡片，包含优惠时段、适用套餐和来源二维码"></a>
</p>

- **活动日历**　点击有产品图标的日期，查看当天的消息。也可以从首页「近 30 天动态」的柱状图直接跳到某一天。日历按消息日期归档，不含每日循环活动。
- **分享卡片**　点击「分享总览」、产品行的「分享」或详情里的「分享这条动态」，即可复制文案或保存 1080 × 1350 的 PNG。文案附有当前语言的看板链接。扫码可以从总览图回到看板，从单条卡片查看原始来源。

## 本地运行

需要 Python 3.9 或更高版本、系统时区数据库和 `curl`。无需 API 密钥，也无需安装第三方 Python 包。

```sh
git clone https://github.com/bufan1024/model-radar.git
cd model-radar
python3 server.py
```

打开 [http://127.0.0.1:8765/?lang=zh](http://127.0.0.1:8765/?lang=zh)。如需更换端口，使用 `python3 server.py 8766`。按 `Ctrl+C` 停止服务。

| 命令 | 用途 |
| --- | --- |
| `python3 -m unittest -v` | 运行离线测试 |
| `python3 build_site.py` | 抓取公开数据，在 `.cache/site/` 生成可独立托管的静态网站 |

## 数据与更新

[线上数据 JSON](https://bufan1024.github.io/model-radar/api/events.json) · [定时器](.github/workflows/timer.yml) · [发布工作流](.github/workflows/pages.yml) · [抓取与合并逻辑](feeds.py)

| 版本 | 自动更新 | 点击刷新 |
| --- | --- | --- |
| 在线版 | 云端约每 10 分钟抓取一次，页面在前台时每分钟检查新版本 | 检查 GitHub Pages 是否已发布新数据。没有新版本时，「上次同步」时间保持不变 |
| 本地版 | 服务每 10 分钟抓取一次，结果保存在 `.cache/events.json` | 请求重新抓取，两次同步至少间隔 90 秒 |

单个来源失败时，看板会标明异常并尽量保留该来源上次成功的数据。全部抓取失败或没有可用动态时，在线版保留上次发布的网站。超过 30 分钟未同步时，页面会提示延迟。

<details>
<summary><strong>数据从哪里来？哪些消息计入重置？</strong></summary>

- [GPT Resets](https://gpt-resets.com/)、[Claude Code Resets](https://claude-reset.com/)、[Gemini Resets](https://gemini-resets.com/)、[Kimi Resets](https://kimi-resets.com/)、[Qwen Resets](https://qwen-resets.com/)、[GLM Resets](https://glm-resets.com/)、[Grok Resets](https://grok.si-resets.com/) 和 [Muse Code Resets](https://musecode-resets.com/) 提供各产品最近 100 条候选记录。[SI Resets](https://si-resets.com/) 提供已排期的重置预告。这些来源的数据采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可，看板对其做了筛选、归类、摘要和时区换算。
- [ResetNow RSS](https://resetnow.ai/feed.xml) 补充近期消息和预告。抓取器按 GUID 更新，保留近 180 天已收录的消息。MiniMax 闲时活动另行核对[官方文档](https://platform.minimax.cn/docs/m-plan/off-peak-offer.md)。抓取过程不调用 X API。
- 重置表只统计直接重置。赠送、重置卡和限时加量会出现在动态里。没有具体时刻的 RSS 预告通过筛选后，最多展示 36 小时。仅提供日期的公告不补时分，切换时区也不会改变日期。
- 同一产品、同一类型、时间相差不超过 6 小时的 API 和 RSS 消息，按时间接近程度一对一合并。仍可能出现重复或误合并。动态总数还包含预告和到期提醒，不能用来计算重置次数。

</details>

<details>
<summary><strong>定时更新如何运行？在哪里查看记录？</strong></summary>

1. [定时器](https://github.com/bufan1024/model-radar/actions/workflows/timer.yml) 在 GitHub 环境中等待 10 分钟。**Waiting** 是正常状态，等待期间不占用运行器。计时结束后，它先安排下一轮，再启动本轮发布。抓取或发布失败不会打断下一轮计时。
2. [发布记录](https://github.com/bufan1024/model-radar/actions/workflows/pages.yml) 中的 **Timed feed update** 由定时器触发。排队、抓取和部署需要时间，实际间隔会有浮动。推送到 `main` 或手动运行发布工作流也会更新网站。
3. [数据来源](https://bufan1024.github.io/model-radar/?lang=zh#sources) 显示各来源上次成功的时间。如果 Actions 缓存被清理，RSS 历史会从上游仍提供的消息重新积累。

**维护者配置**　在公开仓库启用 GitHub Pages 的 GitHub Actions 发布方式。创建 `reset-radar-timer` 环境，允许 `main` 分支，设置 **Wait timer** 为 10 分钟。将仓库的 Actions 变量 `RESET_RADAR_TIMER` 设为 `enabled`，在定时器工作流点击 **Run workflow** 启动一次。计时不足 600 秒会停止，防止误配置造成连续触发。

定时器只允许一个实例运行。如果安排下一轮的请求失败，本轮也会跳过发布。可在 Actions 里重新启动定时器。另有每小时一次的 [GitHub 原生定时任务](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)尝试自动恢复，但平台可能延迟或跳过执行。

要暂停自动更新，禁用定时器工作流并取消正在等待的那一轮。要恢复，重新启用并运行一次定时器。

</details>

## 素材与致谢

[产品图标](static/icons/NOTICE.txt) · [NASA 地球影像与原创星空背景](static/earth/NOTICE.txt) · [Archivo 与 IBM Plex Mono 字体](static/fonts/) · [Nayuki 二维码生成库](static/vendor/qrcodegen.js)
