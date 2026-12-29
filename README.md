# 重置了没（Reset Radar）

一个在本地运行的中英文看板，汇总 Codex、Claude、Antigravity、MiniMax 等九家产品公开的临时额度重置、赠送和翻倍活动。可以对比上次重置和下次预告，在日历里查看活动，或把总览和单个产品的重置时间生成分享卡片。看板不读取个人账户的剩余额度。

## 本地运行

在这个目录执行 `python3 server.py`，打开 [本地看板](http://127.0.0.1:8765/)。依赖 Python 3.9+、系统时区库和 curl。按 Ctrl+C 停止，端口可通过 `python3 server.py 8766` 指定。

运行离线测试可执行 `python3 -m unittest -v`。

## 数据来源与展示规则

- 仅监听本机，每 10 分钟同步。手动刷新最短间隔 90 秒。上次成功结果保存在 `.cache/events.json`，来源异常时会标记缓存。
- 从 [GPT Resets](https://gpt-resets.com/)、[Claude Code Resets](https://claude-reset.com/)、[Gemini Resets](https://gemini-resets.com/)、[Kimi Resets](https://kimi-resets.com/)、[Qwen Resets](https://qwen-resets.com/)、[GLM Resets](https://glm-resets.com/)、[Grok Resets](https://grok.si-resets.com/) 和 [Muse Code Resets](https://musecode-resets.com/) 的公开 JSON 中读取每家最近 100 条候选记录，筛选公布的活动、做中文归类和时区换算。数据许可为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
- [ResetNow RSS](https://resetnow.ai/feed.xml) 补充各产品的近期消息和重置预告，按 GUID 更新，保留本机收录的近 180 天消息。MiniMax 闲时时段还会核对[官方文档检索](https://platform.minimax.cn/docs/.well-known/search?q=闲时时段)。不需要密钥，不请求 X，原帖链接仅在点击后打开。
- 首页比较九家产品的上次直接重置消息和下次预告。明确的未来计划来自 [SI Resets](https://si-resets.com/)（CC BY 4.0），仅接收已排期的直接重置。未给出具体时间的 RSS 预告若符合筛选条件，会在发布后最多 36 小时内显示“时间待公布”。礼品、重置卡和翻倍活动不计入重置表。
- 消息日期不等于实际到账日期。只有日期的原始公告不会被补上时分或跨时区换日。对同产品、同类、相差 6 小时以内的 API 和 RSS 记录按时间相近程度一对一合并，可能误合并或漏掉消息。活动总数包含预告和到期提醒，不能作为重置次数。

## 素材来源

仓库内附[产品图标来源](static/icons/NOTICE.txt)、[地球与星空素材说明](static/earth/NOTICE.txt)、[字体许可](static/fonts/)和[二维码生成库许可](static/vendor/qrcodegen.js)。
