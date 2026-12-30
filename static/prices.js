// One announced offer can cover several IDs. Keep different platforms, rates
// and effective dates separate; never turn an observed change into a schedule.
const priceUpdates = (() => {
  const isPrice = (e) => e.kind === 'price'
  const isNotice = (e) => e.change === 'notice'
  const moments = (e) =>
    [
      [e.starts, t('优惠开始', 'Offer starts')],
      [e.effective, t('调价生效', 'New rates')],
      [e.ends, t('优惠结束', 'Offer ends')],
    ].filter(([value]) => value)
  function nextReminder(e, now) {
    if (e.estimatedAt) return { at: Date.parse(e.estimatedAt), action: kind(e) }
    if (!isNotice(e)) return
    // Date-only notices belong on the calendar, not the countdown clock.
    return moments(e)
      .filter(([value]) => !dayOnly(value))
      .map(([value, action]) => ({ at: Date.parse(value), action }))
      .filter(({ at }) => at > now)
      .sort((a, b) => a.at - b.at)[0]
  }
  function calendarEntries(e) {
    if (!isNotice(e)) return [e]
    const dates = moments(e)
    if (!dates.length) return [e]
    return dates.map(([at]) => ({ ...e, at }))
  }
  const order = (a, b) => {
    const today = format(Date.now())
    const future = (m) => {
      if (m.observedAt || (isNotice(m) && !moments(m).length)) return false
      return dayOnly(m.at) ? m.at >= today : Date.parse(m.at) > Date.now()
    }
    if (future(a) !== future(b)) return future(a) ? -1 : 1
    return (future(a) ? 1 : -1) * (Date.parse(a.at || a.date) - Date.parse(b.at || b.date))
  }
  const events = (prices, notices = []) => {
    const groups = new Map()
    for (const m of prices || []) {
      const at = m.estimatedAt || m.observedAt || m.date
      const key = JSON.stringify([
        m.feed,
        m.platform,
        m.lab,
        at,
        m.before,
        m.after,
        m.observedAt ? m.id : null,
      ])
      if (!groups.has(key))
        groups.set(key, {
          ...m,
          at,
          kind: 'price',
          provider: 'api-' + m.lab,
          key: m.platform + '/' + m.id + '/' + at,
          ids: [],
          names: [],
          sources: [{ feed: m.feed, url: m.url }],
        })
      const e = groups.get(key)
      e.ids.push(m.id)
      e.names.push(m.name)
    }
    const announcements = notices.map((m) => {
      const at = m.ends || m.effective || m.starts || (dayOnly(m.date) ? m.date : null)
      return {
        ...m,
        at,
        published: m.date,
        date: at?.slice(0, 10) || m.date,
        change: 'notice',
        kind: 'price',
        provider: 'api-' + m.lab,
        name: m.title,
        names: [m.title],
        key: [m.feed, m.url, m.date, m.title].join('/'),
        sources: [{ feed: m.feed, url: m.url }],
      }
    })
    return [...groups.values(), ...announcements]
  }

  function name(e) {
    if (e.names.length === 2 && e.names.every((n) => /^Gemini [\d.]+ Flash$/.test(n))) {
      return 'Gemini ' + e.names.map((n) => n.split(' ')[1]).join(' / ') + ' Flash'
    }
    return e.names.join(' / ')
  }

  const amount = (n) =>
    '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 9 })
  const keys = (e) => ['input', 'output', 'cache'].filter((k) => e.before[k] != null && e.after[k] != null)
  const halfPrice = (e) => e.before.input * 2 === e.after.input && e.before.output * 2 === e.after.output
  function kind(e) {
    if (isNotice(e)) {
      if (e.promo) return t('限时优惠公告', 'Offer notice')
      if (/scheduled increase.*will not occur/i.test(e.text)) return t('取消涨价', 'Increase cancelled')
      if (/lowered the price of .*cache reads/i.test(e.text)) return t('缓存读取降价', 'Cache read price cut')
      if (/served by .+ at a lower per-image price/i.test(e.text))
        return t('迁移后降价', 'Lower migration rate')
      if (/peak\/off-peak pricing/i.test(e.text)) return t('峰谷定价', 'Peak and off-peak rates')
      if (/prices have been reduced|costs? \d+% less/i.test(e.text)) return t('官方降价', 'Price cut')
      return t('官方调价', 'Pricing notice')
    }
    if (e.change === 'promo_end') {
      return halfPrice(e) ? t('半价结束', '50% offer ends') : t('优惠结束', 'Offer ends')
    }
    const deltas = keys(e).map((k) => e.after[k] - e.before[k])
    if (deltas.every((n) => n >= 0)) return t('价格上调', 'Price increase')
    if (deltas.every((n) => n <= 0)) return t('价格下调', 'Price cut')
    return t('价格调整', 'Price change')
  }

  function noticeTiming(e) {
    return moments(e).find(([at]) => at === e.at)?.[1] || t('公告日期', 'Announced')
  }

  function describe(e) {
    const source = data.models.sources.find((s) => s.id === e.feed)
    const checked = stamp(source?.updated || data.checked)
    if (isNotice(e)) {
      const timing = noticeTiming(e)
      const dates = moments(e).filter(([at]) => at !== e.at)
      if (e.at && e.published !== e.at) dates.unshift([e.published, t('公告日期', 'Announced')])
      return {
        price: {
          timing,
          when: e.at ? stamp(e.at) : e.published,
          platform: e.platform,
          unit: t('官方公告', 'Official notice'),
          direction: 'mixed',
          excerpt: e.text,
        },
        name: name(e),
        type: kind(e),
        source,
        checked,
        dates: dates.map(([value, label]) => [label, value.length === 7 ? value : stamp(value)]),
        zone: moments(e).some(([value]) => !dayOnly(value)) ? zoneLabel() : '',
        note: t('摘自官方公告，适用条件请查看原文。', 'Official excerpt. See the source for terms.'),
      }
    }
    const labels = {
      input: t('输入', 'Input'),
      output: t('输出', 'Output'),
      cache: t('缓存读取', 'Cache read'),
    }
    const rows = keys(e).map((k) => {
      const pct = (e.after[k] / e.before[k] - 1) * 100
      return {
        label: labels[k],
        before: amount(e.before[k]),
        after: amount(e.after[k]),
        delta: (pct > 0 ? '+' : '') + Number(pct.toFixed(2)) + '%',
      }
    })
    const direction = rows.every((r) => !r.delta.startsWith('-'))
      ? 'up'
      : rows.every((r) => !r.delta.startsWith('+'))
        ? 'down'
        : 'mixed'
    const timing = e.estimatedAt
      ? t('预计生效', 'Est. effective')
      : e.observedAt
        ? t('发现时间', 'Observed')
        : t('生效日期', 'Effective date')
    const platform =
      e.platform +
      (e.feed === 'vertex_prices'
        ? t(' · 标准 · 全球', ' · Standard · Global')
        : t(' · 基础价', ' · Base rate'))
    const when = stamp(e.at)
    const zone = dayOnly(e.at) ? '' : zoneLabel()
    const unit = t('美元 / 百万 tokens', 'USD / 1M tokens')
    const note = e.estimatedAt
      ? t(
          '优惠按返还抵扣折算。官方仅公布日期，时刻为估算。',
          'Rates reflect credits. Only the date is official. The time is estimated.',
        )
      : e.observedAt
        ? t(
            '目录记录的变化，发现时间不代表实际生效时间。',
            'Catalog change. Observation time may differ from the effective time.',
          )
        : t('具体生效时刻以厂商公告为准。', 'See the provider for the exact time.')
    const terms =
      e.feed !== 'vertex_prices'
        ? t(
            '仅比较相同平台和计费条件下的文本基础价。',
            'Compares base text rates on the same platform and pricing tier.',
          )
        : halfPrice(e)
          ? t(
              '优惠期内返还符合条件净消费的 50%，表中为优惠后的等效价和恢复后的标准价。',
              'Promotional prices reflect 50% credits on eligible net spend, followed by standard rates.',
            )
          : t('按官方公布的优惠价和标准价对比。', 'Compares published introductory and standard rates.')
    const type = e.change === 'promo_end' ? kind(e) + t(' · 恢复标准价', ' · Standard rates resume') : kind(e)
    return {
      price: { rows, direction, timing, when, platform, unit },
      name: name(e),
      type,
      zone,
      note,
      terms,
      source,
      checked,
    }
  }

  function share(e) {
    const info = describe(e)
    const { price, zone, type, source, checked, note, terms } = info
    const dashboard = dashboardUrl('prices')
    const text = [
      e.names.join(' / ') + ' · ' + type,
      price.platform + ' · ' + price.unit,
      [price.timing, price.when, zone].filter(Boolean).join(' · '),
      ...(price.excerpt
        ? [...info.dates.map(([label, value]) => label + ' ' + value), price.excerpt]
        : [...price.rows.map((r) => `${r.label}  ${r.before} → ${r.after} (${r.delta})`), terms]),
      note,
      t('来源 ', 'Source · ') + e.url,
      brandName(english) + t(' · 更新于 ', ' · Updated ') + checked,
      dashboard,
    ].join('\n')
    return showShareCard({
      ...info,
      text,
      dashboard,
      url: dashboard,
      sources: source?.name || e.platform,
      heading: t('分享价格动态', 'Share price update'),
      filename: 'price-' + (e.ids.join('-') || e.lab).replace(/[^A-Za-z0-9.-]/g, '-') + '-' + e.date,
      scanLabel: t('扫码查看调价详情', 'Scan for pricing details'),
    })
  }

  function grid(info) {
    if (info.price.excerpt) return `<blockquote class="notice-copy">${esc(info.price.excerpt)}</blockquote>`
    const { rows } = info.price
    return `<table class="price-rates"><thead><tr>
      <th>${t('计费项', 'Usage')}</th><th>${t('调整前', 'Before')}</th><th>${t('调整后', 'After')}</th><th>${t('变动', 'Change')}</th>
      </tr></thead><tbody>${rows
        .map(
          (r) => `<tr><th>${r.label}</th><td>${r.before}</td><td>${r.after}</td>
        <td class="${r.delta.startsWith('+') ? 'rate-up' : r.delta.startsWith('-') ? 'rate-down' : ''}">${r.delta}</td></tr>`,
        )
        .join('')}
      </tbody></table>`
  }

  function detail(e) {
    const info = describe(e)
    const { price, zone, type, source, note, terms } = info
    $('#detail').ariaLabel = t('价格调整详情', 'Price change details')
    $('#detailBody').innerHTML = `<div class="product">${modelUpdates.mark(e.lab)}${esc(e.platform)}
          <span class="tag price">${type}</span></div>
      <h2 class="model-heading">${esc(info.name)}</h2>
      <div class="price-ids">${e.ids.map((id) => `<code>${esc(id)}</code>`).join('')}</div>
      <dl>${e.estimatedAt ? `<div><dt>${t('官方生效日', 'Official date')}</dt><dd>${e.date}</dd></div>` : ''}
        <div><dt>${price.timing}</dt><dd>${esc(price.when)} ${esc(zone)}</dd></div>
        ${
          isNotice(e)
            ? info.dates
                .map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`)
                .join('')
            : `<div><dt>${t('计价口径', 'Pricing')}</dt><dd>${esc(price.platform)} · ${price.unit}</dd></div>`
        }</dl>
      ${grid(info)}
      <p class="hint">${terms || ''} ${e.estimatedAt ? t('官方未公布具体时刻，提醒按北京时间 16:00 估算。', 'The exact time is unconfirmed. The reminder assumes 16:00 Beijing time.') : note}</p>
      <div class="links">${link(e.url, `<span class="source-link">${esc(source?.name || e.platform)} ${icon('arrow')}</span>`)}
        ${location.hash === '#prices' ? '' : `<a class="source-link" data-price-link href="#prices">${t('全部价格动态', 'All price updates')} ${icon('price')}</a>`}
        ${e.at ? `<button class="source-link" data-price-calendar>${t('在日历中查看', 'View in calendar')} ${icon('calendar')}</button>` : ''}</div>
      <button class="share-entry">${icon('share')}${t('分享价格动态', 'Share price update')}</button>`
    $('#detailBody .share-entry').onclick = () => share(e)
    const priceLink = $('#detailBody [data-price-link]')
    if (priceLink) priceLink.onclick = () => $('#detail').close()
    if (e.at)
      $('#detailBody [data-price-calendar]').onclick = () => {
        $('#detail').close()
        openDay(format(e.at), 'price')
      }
    $('#detail').showModal()
  }

  function card(e, index) {
    const info = describe(e)
    const { price, type, zone } = info
    return `<article class="price-card${isNotice(e) ? ' official-notice' : ''}">
      <div class="price-intro">
        <div class="price-meta">${modelUpdates.mark(e.lab)} ${esc(price.platform)} <b class="rate-${price.direction}">${type}</b></div>
        <h2>${esc(info.name)}</h2>
        <div class="price-when">${price.timing} <time datetime="${esc(e.at || e.date)}">${esc(price.when)}</time> ${esc(zone)}</div>
        <div class="price-actions">
          <button data-price-detail="${index}" aria-haspopup="dialog">${t('查看详情', 'Details')}</button>
          <button data-price-share="${index}" aria-haspopup="dialog">${icon('share')}${t('分享', 'Share')}</button>
        </div>
      </div>
      <div class="price-compare">${grid(info)}
        ${isNotice(e) ? `<p>${link(e.url, t('官方公告原文', 'Official announcement') + icon('arrow'))}</p>` : `<p>${price.unit} · ${info.note}</p>`}
      </div>
    </article>`
  }

  function row(e) {
    const stampLabel = isNotice(e)
      ? noticeTiming(e)
      : e.estimatedAt
        ? t('预计', 'Est.')
        : e.observedAt
          ? t('发现', 'Observed')
          : t('生效', 'Effective')
    return `<button class="record" data-event="${e.index}" aria-haspopup="dialog">
      <time title="${esc(stamp(e.at))}">${clock(e.at)}</time>
      <span class="node" aria-hidden="true"></span>
      <span class="entry"><span class="headline">${esc(name(e))} · ${kind(e)}</span>
        <span class="metadata">${modelUpdates.mark(e.lab)} ${esc(e.platform)} ${badge('price')}
          <span>${stampLabel}</span>
        </span>
      </span>
    </button>`
  }

  function reminder() {
    const now = Date.now()
    const first = data.events
      .filter(isPrice)
      .map((e) => ({ e, ...nextReminder(e, now) }))
      .filter(({ at }) => at > now)
      .sort((a, b) => a.at - b.at)[0]
    if (!first) return ''
    return (
      name(first.e) +
      ' · ' +
      first.action +
      ' · ' +
      (first.e.estimatedAt ? t('预计 ', 'Est. ') : '') +
      format(first.at)
    )
  }

  return {
    events,
    name,
    kind,
    detail,
    share,
    card,
    row,
    isPrice,
    order,
    reminder,
    amount,
    nextReminder,
    calendarEntries,
  }
})()
