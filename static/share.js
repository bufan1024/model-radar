// Build the picture and the copyable message from the same snapshot. Never turn
// an announcement timestamp, a promotion or a relative hint into a reset time.
function shareModel(provider, activity) {
  const now = Date.now()
  if (provider === 'overview') return overviewModel(now)
  const { last, next } = resetPair(provider, now)
  const event = activity || next || last
  if (!event) return null
  const name = names[provider]
  const zone = $('#zone').selectedOptions[0].text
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
  if (rows.length > 2) rows.length = 2
  const text = [
    name + ' · ' + kinds[event.kind] + t('（', ' (') + zone + t('）', ')'),
    label + t('：', ' · ') + value,
    title,
    ...rows.map(([k, v]) => k + t('：', ' · ') + v),
    note,
    t('来源 ', 'Source · ') + sources + '  ' + source.url,
    t('重置了没 · 更新于 ', 'Reset Radar · Updated ') + checked,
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
    text,
  }
}

function overviewModel(now) {
  const zone = $('#zone').selectedOptions[0].text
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
  const note = t(
    '仅统计公开的额外重置消息，实际到账以账户为准。',
    'Public extra resets only. Your account may update later.',
  )
  const text = [
    t('重置了没 · ', 'Reset Radar · ') + name + t('（', ' (') + zone + t('）', ')'),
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
  ].join('\n')
  return { provider: 'overview', name, zone, checked, rows, text, note }
}

function drawOverview(m, label, block) {
  const light = '#f5f8fb',
    muted = '#b1bbca',
    green = '#ceff61'
  label(m.name, 33, 120, 36, light, 680)
  label(t('供应商', 'Provider'), 36, 170, 14, muted)
  label(t('上次重置消息', 'Last reset report'), 200, 170, 14, muted)
  label(t('下次重置', 'Next reset'), 504, 170, 14, muted, 500, 150, 'right')
  const step = 407 / m.rows.length
  m.rows.forEach((row, i) => {
    const y = 183 + step * i
    block(36, y, 468, 1, '#2b3340')
    label(row.name, 36, y + (row.scope ? 19 : 28), 17, light, 650, 153)
    if (row.scope) label(row.scope, 36, y + 36, 11.5, muted, 500, 153)
    label(row.at, 200, y + (row.pending ? 19 : 28), 15, light, 500, 153)
    if (row.pending) label(t('待核实', 'Unverified'), 200, y + 36, 11.5, muted)
    label(row.status, 504, y + 28, 14, row.announced ? green : muted, 520, 141, 'right')
  })
  block(36, 590, 468, 1, '#2b3340')
  label(m.note, 36, 615, 14, muted)
  label(t('更新于 ', 'Updated ') + m.checked, 36, 646, 12, muted)
  label('SI Resets · ResetNow · NASA', 504, 646, 12, muted, 500, 255, 'right')
}

function sourceCode(ctx, url) {
  const qr = qrcodegen.QrCode.encodeText(url, qrcodegen.QrCode.Ecc.MEDIUM)
  const step = Math.floor(204 / (qr.size + 8))
  if (step < 1) throw new Error(t('链接过长', 'The source link is too long for a QR code.'))
  const side = (qr.size + 8) * step
  ctx.save()
  ctx.resetTransform()
  const left = 72,
    top = 1046 + Math.floor((204 - side) / 2)
  ctx.fillStyle = '#fff'
  ctx.fillRect(left, top, side, side)
  ctx.fillStyle = '#05070a'
  for (let y = 0; y < qr.size; y++)
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) ctx.fillRect(left + (x + 4) * step, top + (y + 4) * step, step, step)
    }
  ctx.restore()
}

// Layout in 540 × 675 units and draw at 2× for sharing on a phone.
async function makeShareImage(m) {
  const canvas = $('#share-image')
  const g = canvas.getContext('2d')
  const mark = $('.brand img')
  await Promise.all([document.fonts.ready, mark.decode()])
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
  const base = m.provider === 'overview' ? 162 : 237
  const fade = g.createLinearGradient(0, base - 87, 0, base)
  fade.addColorStop(0, '#090c1100')
  fade.addColorStop(1, '#090c11')
  block(0, base - 87, 540, 237, fade)
  g.restore()
  g.drawImage(mark, 32, 28, 31, 31)
  label(t('重置了没', 'Reset Radar'), 71, 51, 21, white, 700)
  label(m.zone, 504, 50, 15, gray, 500, 185, 'right')
  if (m.provider === 'overview') {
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
    sourceCode(g, m.url)
    label(t('扫码查看来源', 'Scan to view the source'), 157, 546, 17, white, 620)
    label(m.sources, 157, 574, 15, gray, 500, 346)
    caption(m.note, 157, 602, 13.5, gray, 500, 346)
    label(t('更新于 ', 'Updated ') + m.checked, 36, 648, 12.5, gray)
    label(t('地球影像  NASA', 'Earth imagery · NASA'), 504, 648, 12.5, gray, 500, 150, 'right')
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(t('导出失败', 'Export failed')))),
      'image/png',
    ),
  )
}

async function openShareCard(provider, activity) {
  const m = shareModel(provider, activity)
  if (!m) return
  const dialog = $('#share-dialog'),
    image = $('#share-image'),
    save = $('#save-image')
  const result = $('#share-result'),
    send = $('#send-image'),
    fallback = $('#share-text')
  $('#share-heading').textContent = english
    ? 'Share ' + (provider === 'overview' ? 'overview' : m.name)
    : m.name + ' · 分享卡片'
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
      t('重置了没-', 'Reset-Radar-') + provider + '-' + format(Date.now()) + '.png',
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
    const native = navigator.canShare?.({ files: [file] })
    if (native || (navigator.clipboard?.write && window.ClipboardItem)) {
      send.hidden = false
      send.innerHTML = native
        ? icon('share') + t('分享图片', 'Share image')
        : icon('picture') + t('复制图片', 'Copy image')
      send.onclick = async () => {
        try {
          if (native)
            await navigator.share({ title: t('重置了没', 'Reset Radar') + ' · ' + m.name, files: [file] })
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
