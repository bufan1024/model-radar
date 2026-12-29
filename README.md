# 重置了没（Reset Radar）

[打开在线看板](https://bufan1024.github.io/reset-radar/) · [查看同步记录](https://github.com/bufan1024/reset-radar/actions/workflows/pages.yml)

中英文看板，汇总 Codex、Claude、Antigravity、MiniMax 等九家产品公开的临时额度重置、赠送和翻倍活动。可以对比上次重置和下次预告，在日历里查看活动，或把总览和单个产品的重置时间生成分享卡片。看板不读取个人账户的剩余额度。

## 在线更新

[GitHub Actions](.github/workflows/pages.yml) 计划每 10 分钟抓取一次。推送到 `main` 或手动运行工作流也会触发发布。GitHub Pages 只提供静态文件，页面每分钟检查已发布的 [JSON](https://bufan1024.github.io/reset-radar/api/events.json)。点击刷新会立即检查新版本。

抓取器从 Actions 缓存恢复各来源的上次成功结果和 RSS 历史。缓存被清理后，历史从上游当时仍提供的记录重新积累。单个来源失败时显示错误并沿用其缓存，全部失败或没有可用动态时保留上次发布的站点。超过 30 分钟未同步，页面会提示延迟。

[GitHub 定时任务](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) 在高峰期可能延迟或跳过。公开仓库连续 60 天无活动时，GitHub 会停用定时任务，可在 Actions 里选择此工作流并点击 **Enable workflow** 恢复。

## 本地运行

在这个目录执行 `python3 server.py`，打开 [本地看板](http://127.0.0.1:8765/)。依赖 Python 3.9+、系统时区库和 curl。按 Ctrl+C 停止，端口可通过 `python3 server.py 8766` 指定。

运行离线测试可执行 `python3 -m unittest -v`。

## 数据来源与展示规则

- 本地版仅监听本机，每 10 分钟同步。手动刷新最短间隔 90 秒。上次成功结果保存在 `.cache/events.json`，来源异常时会标记缓存。
- 从 [GPT Resets](https://gpt-resets.com/)、[Claude Code Resets](https://claude-reset.com/)、[Gemini Resets](https://gemini-resets.com/)、[Kimi Resets](https://kimi-resets.com/)、[Qwen Resets](https://qwen-resets.com/)、[GLM Resets](https://glm-resets.com/)、[Grok Resets](https://grok.si-resets.com/) 和 [Muse Code Resets](https://musecode-resets.com/) 的公开 JSON 中读取每家最近 100 条候选记录，筛选公布的活动、做中文归类和时区换算。数据许可为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
- [ResetNow RSS](https://resetnow.ai/feed.xml) 补充各产品的近期消息和重置预告，按 GUID 更新，保留本机收录的近 180 天消息。MiniMax 闲时时段还会核对[官方文档检索](https://platform.minimax.cn/docs/.well-known/search?q=闲时时段)。不需要密钥，不请求 X，原帖链接仅在点击后打开。
- 首页比较九家产品的上次直接重置消息和下次预告。明确的未来计划来自 [SI Resets](https://si-resets.com/)（CC BY 4.0），仅接收已排期的直接重置。未给出具体时间的 RSS 预告若符合筛选条件，会在发布后最多 36 小时内显示“时间待公布”。礼品、重置卡和翻倍活动不计入重置表。
- 消息日期不等于实际到账日期。只有日期的原始公告不会被补上时分或跨时区换日。对同产品、同类、相差 6 小时以内的 API 和 RSS 记录按时间相近程度一对一合并，可能误合并或漏掉消息。活动总数包含预告和到期提醒，不能作为重置次数。

## 素材来源

仓库内附[产品图标来源](static/icons/NOTICE.txt)、[地球与星空素材说明](static/earth/NOTICE.txt)、[字体许可](static/fonts/)和[二维码生成库许可](static/vendor/qrcodegen.js)。
