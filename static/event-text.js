// Match the source wording, not event IDs. A revised RSS story can keep its GUID.
const eventEnglish = {
  titles: {
    'Codex 将在明天进行第五次额外重置，请各位做好准备': 'Codex plans a fifth holiday reset for tomorrow',
    'Codex 第四次重置落地': 'Codex completes its fourth holiday reset',
    'Antigravity 再重置 Gemini 配额：每周刷新时间不变，年底最后一波':
      'Antigravity resets Gemini again for year-end, keeping the weekly schedule',
    'Codex 第三次重置落地：覆盖所有订阅用户': 'Third Codex holiday reset reaches all subscribers',
    'Tibo 预告：明天还将再次重置 Codex，覆盖所有订阅用户':
      'Tibo announces another Codex reset for all subscribers tomorrow',
    'Tibo 回应网友：接下来几天每天直接重置一次 Codex 额度':
      'Tibo says Codex will reset automatically each day for the next few days',
    'Antigravity 圣诞重置：Gemini 配额已重置，每周刷新时间不变':
      'Antigravity resets Gemini for Christmas, keeping the weekly schedule',
    'Tibo 暗示或将重置 Codex 额度：直接重置还是发重置卡，尚不确定':
      'Tibo hints at a Codex reset, with no word on whether it will be automatic or banked',
    'MiniMax 假期福利：所有订阅用户再获 1 张重置卡':
      'MiniMax gives all subscribers an extra reset card for the holidays',
    'MiniMax 假期福利：所有订阅用户获 1 次额度重置':
      'MiniMax resets usage for all subscribers for the holidays',
    '提前庆祝圣诞假期，Tibo 宣布将重置 Codex 配额，请尽快将剩余配额用尽 (重置完成)':
      'Codex completes the early Christmas reset announced by Tibo',
    'MiniMax M Plan 下午 2 点重置额度，建议用户尽快用掉当前剩余额度 (重置完成)':
      'MiniMax completes the M Plan reset scheduled for 2 PM',
    'Grok Bot 每周额度限时翻倍': 'Grok Bot temporarily doubles weekly limits',
    'Antigravity 重置 Gemini 额度': 'Antigravity resets Gemini quota',
    'Antigravity 重置 Gemini 和 Argon 额度': 'Antigravity resets Gemini and Argon quotas',
    'Grok Bot 每周额度重置': 'Grok Bot weekly quota reset',
    'Grok Bot 额度重置': 'Grok Bot quota reset',
    'ZCode 发放周额度与 5 小时额度重置卡': 'ZCode issues reset cards for weekly and 5-hour limits',
    '阿里云 Token Plan 个人版恢复整月额度':
      'Alibaba Cloud restores the full monthly Token Plan Personal allowance',
    'Claude 重置 5 小时及每周用量': 'Claude resets 5-hour and weekly limits',
    'GLM Coding Plan 用量重置': 'GLM Coding Plan usage reset',
    '阿里云 Token Plan 发放一次性重置权益': 'Alibaba Cloud offers a one-time Token Plan reset',
    'MiniMax Code 闲时双倍额度': 'MiniMax Code doubles off-peak usage',
  },
  notes: {
    'Tibo 称将在明天再次重置，这也是 Codex 圣诞假期的第五次重置，依然是直接重置额度，没有重置卡。':
      'Tibo says the fifth Codex holiday reset will happen automatically tomorrow. No reset card will be issued.',
    'Tibo 预告的第四次假期直接重置已落地，兑现「太平洋时间 12 月 28 日 16:00 前」的承诺。仍为直接重置额度，不是重置卡。':
      'The fourth automatic holiday reset took effect by 4 PM Pacific on December 28, as Tibo promised. No reset card was issued.',
    'Varun Mohan 宣布再次重置所有 Antigravity 用户的 Gemini 配额，每周刷新时间不变；他称想借 Neon 和 Helium 给用户年底最后一波冲刺，并再次感谢用户的支持。':
      'Varun Mohan announced another Gemini reset for everyone on Antigravity to close out the year with Neon and Helium. The weekly reset date stays the same.',
    'Codex 第三次假期直接重置已于 12 月 28 日落地，本次覆盖所有订阅用户 (含 Plus)。这是假期系列的第三次直接重置，继 12 月 26 日与 27 日两次之后，不是重置卡。':
      'The December 28 automatic reset covered all subscribers, including Plus. It followed resets on December 26 and 27. No reset card was issued.',
    '继两次假期重置之后，Codex 还将进行一次直接重置，定于明天太平洋时间 16:00 前落地，本次覆盖所有订阅用户 (含 Plus)。':
      'After two holiday resets, Codex plans another automatic reset for all subscribers, including Plus, by 4 PM Pacific tomorrow.',
    '12 月 26 日 07:41 (UTC+8)，网友 kimmonismus 发帖表示：与其在 24 小时内再直接重置一次，不如发一张可以自己控制使用时间的预存重置 (重置卡) 更合理，但他还是会收下这次重置。':
      'On December 26 at 07:41 (UTC+8), kimmonismus welcomed the reset but said a card to use later would be more useful than another automatic reset within 24 hours.',
    'Varun Mohan 宣布重置 Antigravity 的 Gemini 配额，并称每周刷新时间不变，原定几天后刷新的额度仍会按时刷新。':
      'Varun Mohan confirmed the Gemini reset on Antigravity. Weekly resets due in the next few days will still happen on schedule.',
    '12 月 24 日 08:24 (UTC+8)，Tibo (@thsottiaux) 在转发 OpenAI Developers 关于 ChatGPT 与 Codex 声音生成能力升级的帖子时写道：现在可以为动画、游戏开发、播客和视频等生成声音…… (generating one for my reset button right now)。Things were weirdly silent before.':
      'On December 24 at 08:24 (UTC+8), Tibo (@thsottiaux) shared an OpenAI audio update and joked about making a sound for his reset button.',
    'MiniMax 团队 RonnyHe 宣布，所有 MiniMax 订阅用户再获 1 张可储存的重置卡，可留到需要时使用。':
      'RonnyHe announced that every MiniMax subscriber gets one more reset card to save for later.',
    'MiniMax 团队 RonnyHe 宣布，向所有 MiniMax 订阅用户发放 1 次用量重置。':
      'RonnyHe announced one usage reset for every MiniMax subscriber.',
    '符合条件的订阅用户自动享受双倍用量，包含 Claude Code。API 和额外积分不参与。':
      'Eligible subscribers automatically get double usage, including in Claude Code. API usage and extra credits are excluded.',
    'Tibo 刚刚发帖称将在 2026 年 12 月 20 日 08:00 前重置。此次重置为提前庆祝圣诞假期，当前距离重置落地还早，各位可以尽快使用 GPT-6.3 Astra 等模型，将剩余配额用尽。此次为额外重置，非重置卡，覆盖 ChatGPT Plus、Pro 等订阅用户。':
      'Tibo announced an automatic reset by 08:00 on December 20, 2026. Subscribers, including ChatGPT Plus and Pro users, could use their remaining quota on models such as GPT-6.3 Astra beforehand.',
    '据 MiniMax 团队 RonnyHe 发布的预告，MiniMax M Plan (原 MiniMax Coding Plan) 预计在今天下午 2 点重置额度。目前尚不清楚具体重置形式，不过订阅 MiniMax M Plan 的用户，可以尽快用掉当前剩余额度，以免造成浪费。':
      'RonnyHe announced a 2 PM reset for M Plan, formerly MiniMax Coding Plan. The announcement advised subscribers to use their remaining quota first and did not specify how the reset would work.',
    '仅限 MiniMax Code 内的 MiniMax 语言模型。订阅额度按 0.5 倍消耗，积分包除外，结束时间另行公告。':
      'MiniMax language models in MiniMax Code use half the usual subscription quota. Credit packs are excluded. The end date will be announced separately.',
  },
  scopes: {
    所有用户: 'All users',
    所有套餐: 'All plans',
    部分用户: 'Some users',
    所有订阅用户: 'All subscribers',
    未说明: 'Not specified',
    百炼个人版: 'Personal plan',
    '所有 Kimi Code 用户': 'All Kimi Code users',
    '已有的 Token Plan 个人版订阅': 'Existing Token Plan Personal subscribers',
    '2026 年 8 月 5 日前订阅 Token Plan 的用户': 'Token Plan subscribers who signed up before August 5, 2026',
    '所有 Grok Bot 用户': 'All Grok Bot users',
    '所有 Grok 和 Grok Bot 用户': 'All Grok and Grok Bot users',
    '所有 Grok Build 用户': 'All Grok Build users',
    '所有 Muse Code 订阅用户': 'All Muse Code subscribers',
    'Muse Code 用户': 'Muse Code users',
    '所有 GLM Coding Plan 用户': 'All GLM Coding Plan users',
    '所有 Coding Plan 用户': 'All Coding Plan users',
    '当前所有 GLM Coding Plan 订阅用户': 'All current GLM Coding Plan subscribers',
    'ZCode 付费用户及一个月内回归的用户': 'Paying ZCode users and users who return within a month',
    'ZCode 内的 GLM Coding Plan 用户': 'GLM Coding Plan users in ZCode',
    'M Plan、Token Plan': 'M Plan and Token Plan',
    subset: 'Some users',
    "everyone's accounts": 'All accounts',
    "everyone's paid accounts": 'All paid accounts',
    "everyone's Codex usage": 'All Codex users',
    'paid subscribers, more for longer tenure':
      'Paid subscribers, with more resets for long-time subscribers',
    'ALL paid plans': 'All paid plans',
  },
  containsChinese: /[\p{Script=Han}、，。！？：；（）]/u,
}

function localizedTitle(e) {
  const title = e.title
  if (!english || !eventEnglish.containsChinese.test(title)) return title
  if (Object.hasOwn(eventEnglish.titles, title)) return eventEnglish.titles[title]

  const product = names[e.provider] || e.provider
  if (title === product + ' 额度重置') return product + ' quota reset'
  if (title === product + ' 部分重置') return product + ' partial reset'
  if (title === product + ' 部分用户额度重置') return product + ' resets usage for some users'
  if (title === product + ' 发放可手动使用的重置卡') return product + ' issues reset cards to use later'
  if (title === product + ' 赠送额外积分') return product + ' offers bonus credits'
  if (title === product + ' 额外重置预告') return product + ' announces an extra reset'

  const boost = title.match(/^(.+) 限时享受最高 (\d+) 倍用量$/)
  if (boost && boost[1] === product)
    return product + ' offers up to ' + boost[2] + '× usage for a limited time'
  const zcode = title.match(/^ZCode 的 GLM Coding Plan 限时享 (\d+(?:\.\d+)?) 倍额度$/)
  if (zcode) return 'ZCode offers ' + zcode[1] + '× GLM Coding Plan quota for a limited time'
  const kimi = title.match(/^Kimi 为订阅用户恢复月额度的 (\d+%)$/)
  if (kimi) return 'Kimi restores ' + kimi[1] + ' of subscribers’ monthly quota'
  const expiry = title.match(/^已到期：(.+) (\d{4}-\d{2}-\d{2}) 发放的预存重置$/)
  if (expiry && expiry[1] === product) return product + ' reset card issued on ' + expiry[2] + ' has expired'

  return product + ' · ' + kinds[e.kind] + ' — see the original post'
}

function localizedNote(e) {
  const note = e.note
  if (!english || !note || !eventEnglish.containsChinese.test(note)) return note
  if (Object.hasOwn(eventEnglish.notes, note)) return eventEnglish.notes[note]
  const expiry = note.match(
    /^(.+) (\d{4}-\d{2}-\d{2}) 发放的预存重置已于 (\d{4}-\d{2}-\d{2}) 到期；未使用即失效，通常不会补发。$/,
  )
  if (expiry && expiry[1] === names[e.provider])
    return (
      'The reset card issued on ' +
      expiry[2] +
      ' expired on ' +
      expiry[3] +
      '. Unused cards are rarely reissued.'
    )
  return 'See the original post for details.'
}

// The comparison table uses a short label. Details retain the complete eligibility text.
function resetScope(e) {
  if (!e) return ''
  if (e.scopeLabel) {
    if (!english) return e.scopeLabel
    const restored = e.scopeLabel.match(/^恢复 (\d+%)$/)
    if (restored) return restored[1] + ' restored'
    if (!eventEnglish.containsChinese.test(e.scopeLabel)) return e.scopeLabel
    return eventEnglish.scopes[e.scopeLabel] || ''
  }
  if (e.provider === 'claude' && e.scope === 'Claude Max plans') return t('仅 Max 套餐', 'Max only')
  if (e.provider === 'antigravity' && e.title.includes('Gemini'))
    return e.title.includes('Argon')
      ? t('Gemini、Argon', 'Gemini and Argon')
      : t('Gemini 额度', 'Gemini quota')
  if (e.title.includes('所有订阅用户')) return t('订阅用户', 'Subscribers')
  if (e.provisional && e.scope === '所有用户') return t('范围待确认', 'Unconfirmed')
  if (['所有用户', '所有套餐', '部分用户'].includes(e.scope)) return t(e.scope, eventEnglish.scopes[e.scope])
  return e.title.includes('部分用户') ? t('部分用户', 'Some users') : ''
}

function localizedScope(e) {
  if (e.kind === 'reset' && resetScope(e) === t('范围待确认', 'Unconfirmed'))
    return t(
      '来源标为所有用户，公告原文未明确范围',
      'The source lists all users, but the original post does not specify who qualifies.',
    )
  if (e.scope === 'Pro, Max, Ultra, Team and seat-based Enterprise')
    return t(
      '符合条件的 Pro、Max、Ultra、Team 和按席位计费的 Enterprise 用户',
      'Eligible Pro, Max, Ultra, Team and seat-based Enterprise users',
    )
  if (!english || !e.scope) return e.scope
  if (Object.hasOwn(eventEnglish.scopes, e.scope)) return eventEnglish.scopes[e.scope]
  if (eventEnglish.containsChinese.test(e.scope)) return 'See the original post for eligibility.'
  return e.scope[0].toUpperCase() + e.scope.slice(1)
}
