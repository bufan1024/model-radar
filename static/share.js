// Only share the public dashboard, never the local preview URL or its query parameters.
function dashboardUrl(section = 'home') {
  const url = new URL('https://bufan1024.github.io/model-radar/')
  url.searchParams.set('lang', t('zh', 'en'))
  if (section !== 'home') url.hash = section
  return url.href
}

// Build the picture and the copyable message from the same snapshot. Never turn
// an announcement timestamp, a promotion or a relative hint into a reset time.
function shareModel(provider, activity) {
  const now = Date.now()
  if (provider === 'overview') return overviewModel(now)
  const { last, next } = resetPair(provider, now)
  const event = activity || next || last
  if (!event) return null
  const name = names[provider]
  const zone = zoneLabel()
  const isPlan = !!event.scheduledAt
  const preview = event.kind === 'preview'
  const currentPreview = preview && event.key === next?.key
  const exact = isPlan && Date.parse(event.scheduledAt) > now && !event.resolved
  const summary = !activity
  const rows = []
  const source = event.sources[0]
  const stampLabel =
    source.feed === 'rss'
      ? t('收录时间', 'Reported at')
      : dayOnly(event.at)
        ? t('公告日期', 'Announcement date')
        : t('消息时间', 'Announced at')
  const title = localizedTitle(event)
    .replace(/[，,]请各位做好准备[。！]?$/, '')
    .replace('将在明天进行', '预告将进行')
    .replace('明天还将', '还将')
    .replace(/ (for )?tomorrow$/, '')
  const time = (t) => stamp(t).replaceAll('-', '.')
  let label = stampLabel
  let value = event.at ? time(event.at) : ''
  let note = t(
    '公开消息时间仅供参考，实际到账以账户为准。',
    'Your account may update after the announcement.',
  )
  const add = (key, text) => {
    if (text) rows.push([key, text])
  }
  if (preview && (currentPreview || exact)) {
    label = t('下次重置', 'Next reset')
    value = exact ? time(event.scheduledAt) : t('时间待公布', 'Time to be confirmed')
    if (!exact && event.title.includes('明天')) {
      note = t(
        '原帖提到“明天”，未注明时区和具体重置时刻。',
        'The post says “tomorrow” without a time or time zone.',
      )
    } else
      note = exact
        ? t('按公开预告展示计划时间，实际到账以账户为准。', 'Scheduled time. Your account may update later.')
        : t('预告尚未给出具体重置时刻。', 'The announcement gives no exact reset time.')
    add(source.feed === 'rss' ? t('预告收录', 'Reported at') : t('预告发布', 'Announced at'), time(event.at))
    if (last)
      add(
        t('上次重置消息', 'Last reset report'),
        time(last.at) + (last.provisional ? t(' · 待核实', ' · Unverified') : ''),
      )
  } else if (event.daily) {
    const { start, end } = dailyWindow(event)
    label = t('每日优惠时段', 'Daily offer window')
    const overnight = format(start) !== format(end)
    value =
      clock(start) +
      ' – ' +
      (overnight ? t('次日 ', '') : '') +
      clock(end) +
      (overnight ? t('', ' next day') : '')
    add(t('适用套餐', 'Eligible plans'), localizedScope(event))
    add(t('参与方式', 'How to get it'), t('自动生效 · 无需领取', 'Applies automatically'))
    note = t(
      '仅限 MiniMax Code 内的订阅额度，结束时间另行公告。',
      'MiniMax Code subscription quotas only. No end date announced.',
    )
  } else {
    if (event.kind === 'reset') {
      label = summary
        ? t('上次重置消息', 'Latest reset report')
        : source.feed === 'rss'
          ? t('重置消息收录时间', 'Reset reported at')
          : t('重置消息时间', 'Reset announced at')
      if (summary)
        add(
          t('下次重置', 'Next reset'),
          data.sources.some((s) => s.error && [provider, 'schedules', 'rss'].includes(s.id))
            ? t('待同步', 'Awaiting sync')
            : t('暂无预告', 'No announcement'),
        )
    }
    if (preview)
      add(
        t('预告状态', 'Status'),
        event.resolved
          ? t('已完成', 'Completed')
          : isPlan
            ? t('原计划时间已过', 'Scheduled time has passed')
            : t('历史预告', 'Past announcement'),
      )
    if (event.end)
      add(
        t('截止时间', 'Deadline'),
        time(event.end) + (Date.parse(event.end) <= now ? t(' · 已结束', ' · Ended') : ''),
      )
    const scope = event.kind === 'reset' ? resetScope(event) : localizedScope(event)
    add(
      t('适用范围', 'Applies to'),
      scope && scope.length < (english ? 40 : 23) ? scope : t('详见原文', 'See source'),
    )
    if (rows.length < 2) add(t('消息来源', 'Source'), sourceName(source.feed))
    if (event.provisional)
      note = t(
        '第三方初步记录，尚待核实。实际到账以账户为准。',
        'Unverified third-party report. Check your account for updates.',
      )
    else if (dayOnly(event.at))
      note = t('来源仅提供日期，未公布具体时刻。', 'The source only gives a date, with no exact time.')
    else if (event.kind === 'card')
      note = t(
        '重置卡需要手动使用，发放时间不代表重置时间。',
        'Redeem the card manually to reset your quota.',
      )
    else if (event.kind === 'boost')
      note = t(
        '限时加量不代表已用额度清零，适用条件以公告为准。',
        'A boost may leave prior usage intact. Check eligibility at the source.',
      )
  }
  const checked = stamp(data.checked)
  const sources = [...new Set(event.sources.map((s) => sourceName(s.feed)))].join(' / ')
  const dashboard = dashboardUrl(view())
  if (rows.length > 2) rows.length = 2
  const text = [
    name + ' · ' + kinds[event.kind] + t('（', ' (') + zone + t('）', ')'),
    label + t('：', ' · ') + value,
    title,
    ...rows.map(([k, v]) => k + t('：', ' · ') + v),
    note,
    t('来源 ', 'Source · ') + sources + '  ' + source.url,
    brandName(english) + t(' · 更新于 ', ' · Updated ') + checked,
    dashboard,
  ].join('\n')
  return {
    provider,
    name,
    zone,
    type: kinds[event.kind],
    title,
    label,
    value,
    rows,
    note,
    checked,
    sources,
    url: source.url,
    dashboard,
    text,
  }
}

function overviewModel(now) {
  const zone = zoneLabel()
  const checked = stamp(data.checked)
  const rows = orderedPairs(now).map(({ name, provider, last, next }) => {
    const stale = data.sources.some((s) => s.error && [provider, 'schedules', 'rss'].includes(s.id))
    const status = next?.scheduledAt
      ? stamp(next.scheduledAt)
      : next
        ? t('已预告，时间待定', 'Announced · Time TBD')
        : stale
          ? t('待同步', 'Awaiting sync')
          : t('暂无预告', 'No announcement')
    return {
      name,
      at: last ? stamp(last.at) : t('暂无记录', 'No record'),
      scope: resetScope(last),
      pending: last?.provisional,
      status,
      announced: !!next,
    }
  })
  const name = t('额度重置速览', 'Quota reset overview')
  const dashboard = dashboardUrl()
  const note = t(
    '仅统计公开的额外重置消息，实际到账以账户为准。',
    'Public extra resets only. Your account may update later.',
  )
  const text = [
    brandName(english) + ' · ' + name + t('（', ' (') + zone + t('）', ')'),
    ...rows.map(
      (r) =>
        r.name +
        (r.scope ? t('（', ' (') + r.scope + t('）', ')') : '') +
        t(' · 上次消息 ', ' · Last report ') +
        r.at +
        (r.pending ? t('（待核实）', ' (unverified)') : '') +
        t(' · 下次 ', ' · Next reset · ') +
        r.status,
    ),
    note,
    t('更新于 ', 'Updated ') + checked,
    dashboard,
  ].join('\n')
  return { provider: 'overview', name, zone, checked, rows, text, note, dashboard }
}

function drawOverview(m, label, block) {
  const light = '#f5f8fb',
    muted = '#b1bbca',
    green = '#ceff61'
  label(m.name, 33, 120, 36, light, 680)
  label(t('供应商', 'Provider'), 36, 170, 14, muted)
  label(t('上次重置消息', 'Last reset report'), 200, 170, 14, muted)
  label(t('下次重置', 'Next reset'), 504, 170, 14, muted, 500, 150, 'right')
  const step = 373 / m.rows.length
  m.rows.forEach((row, i) => {
    const y = 183 + step * i
    block(36, y, 468, 1, '#2b3340')
    label(row.name, 36, y + (row.scope ? 17 : 26), 17, light, 650, 153)
    if (row.scope) label(row.scope, 36, y + 33, 11.5, muted, 500, 153)
    label(row.at, 200, y + (row.pending ? 17 : 26), 15, light, 500, 153)
    if (row.pending) label(t('待核实', 'Unverified'), 200, y + 33, 11.5, muted)
    label(row.status, 504, y + 26, 14, row.announced ? green : muted, 520, 141, 'right')
  })
}

function sourceCode(ctx, url, topEdge = 1046, size = 204) {
  const qr = qrcodegen.QrCode.encodeText(url, qrcodegen.QrCode.Ecc.MEDIUM)
  const step = Math.floor(size / (qr.size + 8))
  if (step < 1) throw new Error(t('链接过长', 'The source link is too long for a QR code.'))
  const side = (qr.size + 8) * step
  ctx.save()
  ctx.resetTransform()
  const left = 72,
    top = topEdge + Math.floor((size - side) / 2)
  ctx.fillStyle = '#fff'
  ctx.fillRect(left, top, side, side)
  ctx.fillStyle = '#05070a'
  for (let y = 0; y < qr.size; y++)
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) ctx.fillRect(left + (x + 4) * step, top + (y + 4) * step, step, step)
    }
  ctx.restore()
}

async function drawModelOverview(m, g, label, block) {
  const logos = new Map()
  await Promise.all(
    [...m.icons].map(async ([lab, src]) => {
      if (!src) return
      const image = new Image()
      image.src = src
      try {
        await image.decode()
        logos.set(lab, image)
      } catch {
        // A missing logo gets the same initial as the dashboard.
      }
    }),
  )
  const muted = '#aeb9ca'
  const green = '#ceff61'
  const amber = '#ffc175'
  const line = '#2b3340'
  const mono = 'Plex,monospace'
  const date = (s) => s.replaceAll('-', '.')
  function emblem(lab, center) {
    const logo = logos.get(lab)
    if (logo) g.drawImage(logo, 36, center - 10, 20, 20)
    else {
      block(36, center - 10, 20, 20, '#1b283b')
      label(lab[0].toUpperCase(), 46, center + 5, 13, '#c1d0e4', 600, 18, 'center')
    }
  }
  label(t('更新于 ', 'Updated ') + date(m.checked), 504, 50, 14, muted, 500, 235, 'right')
  label(m.name, 34, 107, 34, '#f5f8fb', 680, 394)
  m.sections.forEach(({ title, summary, rows, empty }, i) => {
    const accent = i ? amber : green
    const y = i ? 367 : 148
    const top = y + 12
    const height = i ? 176 : 180
    g.fillStyle = accent
    g.beginPath()
    g.arc(41, y - 6, 4.5, 0, 2 * Math.PI)
    g.fill()
    label(title, 55, y, 18, accent, 630, 229)
    label(summary, 504, y, 14, muted, 500, 213, 'right')
    block(36, top, 468, 1, line)
    if (!rows.length) label(empty, 36, top + height / 2, 16, muted)
    const step = Math.min(i ? 58 : 42, height / rows.length)
    rows.forEach(({ lab, name, subtitle, date: day }, index) => {
      const center = top + height / 2 + (index - (rows.length - 1) / 2) * step
      emblem(lab, center)
      if (i) {
        label(name, 66, center - 2, 16, '#f5f8fb', 600, 319)
        label(subtitle, 66, center + 14, 12.5, muted, 500, 319)
      } else {
        label(name, 66, center + 6, 16.5, '#f5f8fb', 600, 225)
        label(subtitle, 385, center + 5, 13, muted, 500, 86, 'right')
      }
      label(date(day), 504, center + 5, 15, accent, 500, 108, 'right', mono)
    })
  })
}

function drawOverviewFooter(m, g, label, block) {
  const models = m.provider === 'model-overview'
  const muted = '#aeb9ca'
  block(36, 556, 468, 1, '#2b3340')
  sourceCode(g, m.dashboard, 1132, 178)
  label(
    models
      ? t('扫码查看完整列表与迁移建议', 'Scan for all models and migration notes')
      : t('扫码查看最新额度动态', 'Scan for the latest quota updates'),
    139,
    m.reminder ? 582 : 590,
    16.5,
    '#f5f8fb',
    600,
    365,
  )
  if (m.reminder) label(m.reminder, 139, 605, 13.5, '#ffc175', 550, 365)
  label(m.note, 139, m.reminder ? 625 : 616, m.reminder ? 12.5 : 14, muted, 500, 365)
  const credit = models
    ? 'Models.dev  ·  ' + t('厂商公告', 'API notices') + '  ·  NASA'
    : t('更新于 ', 'Updated ') + m.checked + '  ·  SI Resets · ResetNow · NASA'
  label(credit, 139, 642, 12.5, muted, 500, 365)
}

// Release and retirement dates are date-only. Lay out the source month in UTC
// so the highlighted day stays put when the visitor changes time zones.
function drawModelDate(g, date, accent, label) {
  const [year, month, day] = date.split('-').map(Number)
  const start = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const row = Math.ceil((start + days) / 7)
  const top = 290 - ((row - 1) * 17) / 2
  for (let d = 1; d <= days; d++) {
    const i = start + d - 1
    const x = 361 + (i % 7) * 22
    const y = top + Math.floor(i / 7) * 17
    if (d === day) {
      g.beginPath()
      g.arc(x, y, 9, 0, 2 * Math.PI)
      g.fillStyle = accent
      g.fill()
    }
    label(String(d), x, y + 4, 11, d === day ? '#090c11' : '#9ca8b8', 550, 20, 'center', 'Plex,monospace')
  }
}

// Resize short names, then break longer identifiers at a balanced separator.
function drawShareHeadline(g, label, font, text, y, maxSize, minSize, weight) {
  g.font = `${weight} ${maxSize}px ${font}`
  const width = (s) => g.measureText(s).width
  let lines = [text]
  if (width(text) * minSize > 468 * maxSize) {
    let widest = width(text)
    for (const split of text.matchAll(/[-_ /]/g)) {
      const left = text.slice(0, split.index + 1).trimEnd()
      const right = text.slice(split.index + 1).trimStart()
      const span = Math.max(width(left), width(right))
      if (left && right && span < widest) {
        lines = [left, right]
        widest = span
      }
    }
  }
  const size = Math.min(maxSize, lines.length === 2 ? minSize : (maxSize * 468) / width(text))
  lines.forEach((line, i) => {
    const baseline = y + size * (0.34 + (i - (lines.length - 1) / 2) * 1.15)
    label(line, 36, baseline, size, '#f5f8fb', weight)
  })
}

function drawModelCard(m, g, label, block, caption, font) {
  const release = m.phase === 'release'
  const accent = { release: '#ceff61', upcoming: '#ffc175', retired: '#ffa194' }[m.phase]
  const muted = '#adb6c4'
  const rule = '#313946'
  const mono = 'Plex,monospace'
  const [[dateLabel, date], ...facts] = m.fields

  g.font = `600 15px ${font}`
  const statusWidth = g.measureText(m.status).width
  label(m.status, 504, 50, 15, accent, 600, 212, 'right')
  g.beginPath()
  g.arc(492 - statusWidth, 45, 4, 0, 2 * Math.PI)
  g.fillStyle = accent
  g.fill()
  if (m.emblem) g.drawImage(m.emblem, 36, 88, 24, 24)
  label(m.issuer, m.emblem ? 69 : 36, 106, 18, '#e2e8f1', 580, 425)
  drawShareHeadline(
    g,
    label,
    font,
    release ? m.name : m.model.id,
    release ? 154 : 167,
    45,
    release ? 25 : 31,
    680,
  )
  if (release) label(m.idLabel + '  ' + m.model.id, 36, 204, 14, '#c0ccde', 500, 468, 'left', mono)
  block(36, 226, 468, 1, rule)
  label(dateLabel, 36, 267, 16, muted)
  label(date.replaceAll('-', '.'), 33, 317, 43, accent, 500, 302, 'left', mono)
  drawModelDate(g, date, accent, label)
  block(36, 351, 468, 1, rule)

  if (release) {
    const rows = facts.filter(([, value]) => value !== '—')
    const step = Math.min(48, 150 / rows.length)
    const start = 432 - (step * (rows.length - 1)) / 2
    rows.forEach(([key, value], i) => {
      label(key, 36, start + i * step, 15, muted, 500, 123)
      label(value, 504, start + i * step, 16, '#f5f8fb', 540, 336, 'right')
    })
  } else {
    label(t('公告推荐替代', 'Suggested replacement'), 36, 387, 16, muted)
    drawShareHeadline(g, label, font, facts[0][1], facts[1] ? 420 : 439, 29, 21, 600)
    if (facts[1]) caption(facts[1][1], 36, 474, 14, '#ffe2be', 500, 468)
  }
  block(36, 501, 468, 1, rule)
}

function drawPriceCard(m, g, label, block, font) {
  const { direction, platform, timing, when, unit, rows } = m.price
  const muted = '#b2bece'
  const mono = 'Plex,monospace'
  const colors = { up: '#ffab88', down: '#ceff61', mixed: '#ffc175' }
  const accent = colors[direction]

  // Keep the event type and the time zone separate from the model name.
  g.save()
  g.translate(36, 92)
  if (direction === 'down') g.scale(1, -1)
  g.strokeStyle = accent
  g.lineCap = g.lineJoin = 'round'
  g.lineWidth = 2.4
  g.beginPath()
  g.moveTo(1, 6)
  g.lineTo(9, -2)
  g.lineTo(14, 3)
  g.lineTo(24, -7)
  if (direction !== 'mixed') {
    g.lineTo(16, -7)
    g.moveTo(24, -7)
    g.lineTo(24, 1)
  }
  g.stroke()
  g.restore()
  label(m.type, 71, 98, 18, accent, 650, 430)
  drawShareHeadline(g, label, font, m.name, 146, 40, 26, 690)
  label(platform, 36, 204, 16, '#e2e8f1', 550, 301)
  label(unit, 504, 204, 15, muted, 500, 155, 'right')
  block(36, 221, 468, 1, '#313946')
  label(timing, 36, 258, 16, muted, 500, 138)
  label(when, 504, 264, 32, accent, 500, 320, 'right', mono)

  if (m.price.excerpt) {
    // Preserve the issuer's wording. The full excerpt stays in the copyable text.
    block(36, 287, 468, 1, '#313946')
    g.font = `500 18px ${font}`
    const lines = ['']
    for (const part of m.price.excerpt.match(/[a-zA-Z0-9$%_.-]+|./gu)) {
      const line = lines.length - 1
      if (lines[line] && g.measureText(lines[line] + part).width > 466) lines.push(part.trimStart())
      else lines[line] += part
    }
    if (lines.length > 7) lines[6] = lines[6].trimEnd().slice(0, -1) + '…'
    lines.slice(0, 7).forEach((line, i) => label(line, 36, 321 + i * 26, 18, '#e3eaf4'))
    block(36, 501, 468, 1, '#313946')
    return
  }

  label(t('计费项', 'Usage'), 36, 304, 14, muted)
  label(t('调整前', 'Before'), 237, 304, 14, muted, 500, 94, 'right')
  label(t('调整后', 'After'), 386, 304, 14, muted, 500, 108, 'right')
  label(t('变动', 'Change'), 504, 304, 14, muted, 500, 99, 'right')
  const step = 183 / rows.length
  rows.forEach(({ label: item, before, after, delta }, i) => {
    const top = 318 + step * i
    const y = top + step / 2
    const color = /^[−-]/.test(delta)
      ? colors.down
      : /^\+/.test(delta)
        ? colors.up
        : before === after
          ? muted
          : accent
    block(36, top, 468, 1, '#2b3340')
    label(item, 36, y + 6, 17, '#f5f8fb', 550, 106)
    label(before, 237, y + 6, 19, muted, 500, 91, 'right', mono)
    label('→', 257, y + 6, 19, muted, 500, 23, 'center')
    label(after, 386, y + 8, rows.length === 2 ? 29 : 26, '#f5f8fb', 500, 113, 'right', mono)
    label(delta, 504, y + 6, 18, color, 500, 106, 'right', mono)
  })
  block(36, 501, 468, 1, '#313946')
}

// Layout in 540 × 675 units and draw at 2× for sharing on a phone.
async function makeShareImage(m) {
  const canvas = $('#share-image')
  const g = canvas.getContext('2d')
  const mark = $('.brand img')
  await Promise.all([document.fonts.ready, mark.decode()])
  if (m.price || m.model || m.provider === 'model-overview') {
    await document.fonts.load('500 14px Plex')
    if (m.emblem)
      await m.emblem.decode().catch(() => {
        m.emblem = null
      })
  }
  g.setTransform(2, 0, 0, 2, 0, 0)
  const white = '#f5f8fb',
    gray = '#adb6c4',
    lime = '#ceff61'
  const font = 'Archivo,"PingFang SC","Microsoft YaHei",sans-serif'
  function label(s, x, y, size, color = white, weight = 500, width = 468, align = 'left', family = font) {
    g.fillStyle = color
    g.font = `${weight} ${size}px ${family}`
    g.textAlign = align
    g.fillText(s, x, y, width)
  }
  // Use the space above and below the baseline for longer English copy.
  function caption(text, x, y, size, color, weight, width) {
    g.font = `${weight} ${size}px ${font}`
    if (english && g.measureText(text).width > width) {
      const words = text.split(' ')
      let split = 1
      while (split < words.length && g.measureText(words.slice(0, split + 1).join(' ')).width <= width)
        split++
      if (split < words.length) {
        label(words.slice(0, split).join(' '), x, y - 8, size, color, weight, width)
        label(words.slice(split).join(' '), x, y + size * 1.2 - 8, size, color, weight, width)
        return
      }
    }
    label(text, x, y, size, color, weight, width)
  }
  function block(x, y, w, h, color) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  block(0, 0, 540, 675, '#090c11')
  g.save()
  g.beginPath()
  g.rect(0, 0, 540, 237)
  g.clip()
  g.drawImage($('#space'), 0, 0, 732, 239)
  if ($('#earth').classList.contains('ready')) g.drawImage($('#earth'), 136, 47, 548, 263)
  const shade = g.createLinearGradient(m.name.length > 8 ? 210 : 90, 0, m.name.length > 8 ? 440 : 360, 0)
  shade.addColorStop(0, '#090c11')
  shade.addColorStop(1, '#090c1100')
  block(0, 0, 540, 237, shade)
  const base = m.provider === 'overview' || m.provider === 'model-overview' ? 162 : 237
  const fade = g.createLinearGradient(0, base - 87, 0, base)
  fade.addColorStop(0, '#090c1100')
  fade.addColorStop(1, '#090c11')
  block(0, base - 87, 540, 237, fade)
  g.restore()
  g.drawImage(mark, 32, 28, 31, 31)
  label(brandName(english), 71, 51, 21, white, 700)
  if (m.zone) label(m.zone, 504, 50, 15, gray, 500, 185, 'right')
  if (m.price) {
    drawPriceCard(m, g, label, block, font)
  } else if (m.model) {
    drawModelCard(m, g, label, block, caption, font)
  } else if (m.provider === 'model-overview') {
    await drawModelOverview(m, g, label, block)
  } else if (m.provider === 'overview') {
    drawOverview(m, label, block)
  } else {
    label(m.name, 33, 149, 54, white, 700, 355)
    label(m.type, 36, 185, 19, white, 550)
    block(36, 226, 468, 1, '#313946')
    label(m.label, 36, 262, 16, gray)
    label(m.value, 33, 319, 42, lime, 630, 474)
    caption(m.title, 36, 355, 17, white, 540, 468)
    for (const [i, [key, value]] of m.rows.entries()) {
      block(36, 382 + 53 * i, 468, 1, '#2a313d')
      label(key, 36, 415 + 53 * i, 15, gray, 500, 125)
      label(value, 504, 415 + 53 * i, 17, white, 540, 335, 'right')
    }
    block(36, 488, 468, 1, '#2a313d')
  }
  if (m.url) {
    sourceCode(g, m.url)
    label(m.scanLabel || t('扫码查看来源', 'Scan to view the source'), 157, 546, 17, white, 620, 346)
    label(m.sources, 157, 574, 15, gray, 500, 346)
    caption(m.note, 157, 602, 13.5, gray, 500, 346)
    label(t('更新于 ', 'Updated ') + m.checked, 36, 648, 12.5, gray)
    label(t('地球影像  NASA', 'Earth imagery · NASA'), 504, 648, 12.5, gray, 500, 150, 'right')
  } else {
    drawOverviewFooter(m, g, label, block)
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(t('导出失败', 'Export failed')))),
      'image/png',
    ),
  )
}

function openShareCard(provider, activity) {
  return showShareCard(shareModel(provider, activity))
}

async function showShareCard(m) {
  if (!m) return
  if (m.provider === 'overview' || m.provider === 'model-overview') {
    m.reminder = priceUpdates.reminder()
    if (m.reminder)
      m.text = m.text.replace(m.dashboard, m.reminder + '\n' + dashboardUrl('prices') + '\n' + m.dashboard)
  }
  const dialog = $('#share-dialog'),
    image = $('#share-image'),
    save = $('#save-image')
  const result = $('#share-result'),
    send = $('#send-image'),
    fallback = $('#share-text')
  $('#share-heading').textContent =
    m.heading ||
    (english ? 'Share ' + (m.provider === 'overview' ? 'overview' : m.name) : m.name + ' · 分享卡片')
  result.textContent = ''
  fallback.hidden = image.hidden = save.hidden = send.hidden = true
  const message = (msg) => {
    result.textContent = msg
  }
  $('#copy-text').onclick = async () => {
    try {
      await navigator.clipboard.writeText(m.text)
      message(t('文案已复制', 'Text copied'))
    } catch {
      fallback.value = m.text
      fallback.hidden = false
      fallback.select()
      message(t('请复制选中的文字', 'Copy the selected text.'))
    }
  }
  try {
    const blob = await makeShareImage(m)
    const file = new File(
      [blob],
      brandName(english).replaceAll(' ', '-') +
        '-' +
        (m.filename || m.provider + '-' + format(Date.now())) +
        '.png',
      {
        type: blob.type,
      },
    )
    const url = URL.createObjectURL(blob)
    save.href = url
    save.download = file.name
    image.setAttribute('aria-label', m.text)
    image.hidden = save.hidden = false
    dialog.onclose = () => {
      URL.revokeObjectURL(url)
      save.removeAttribute('href')
    }
    const payload = { title: brandName(english) + ' · ' + m.name, files: [file] }
    const native = navigator.canShare?.(payload)
    if (native && navigator.canShare({ ...payload, url: m.dashboard })) payload.url = m.dashboard
    if (native || (navigator.clipboard?.write && window.ClipboardItem)) {
      send.hidden = false
      send.innerHTML = native
        ? icon('share') + t('分享图片', 'Share image')
        : icon('picture') + t('复制图片', 'Copy image')
      send.onclick = async () => {
        try {
          if (native) await navigator.share(payload)
          else {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
            message(t('图片已复制', 'Image copied'))
          }
        } catch (error) {
          if (error.name !== 'AbortError')
            message(t('可先保存图片，再从相册分享。', 'Save the image and share it from your photo library.'))
        }
      }
    }
  } catch (error) {
    message(t('无法生成图片，可先复制文案。', 'Could not create the image. You can still copy the text.'))
    console.error(error)
  }
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
