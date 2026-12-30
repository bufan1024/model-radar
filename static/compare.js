// Directory prices and announced offers may refer to different billing platforms.
const priceCompare = (() => {
  const root = document.getElementById('rate-catalog')
  const query = document.getElementById('rate-query')
  const platform = document.getElementById('rate-platform')
  const selected = new Set()
  const changes = new Map()
  const fields = ['input', 'output', 'cache']
  const key = (m) => m.provider + '/' + m.id
  const compact = (value) => (value % 1000 === 0 ? value / 1000 + 'K' : value.toLocaleString('en-US'))
  const amount = (n) => (n == null ? '—' : priceUpdates.amount(n))
  let sort = 'input',
    direction = 1,
    comparing = false,
    rows = []

  function status(m) {
    if (m.retireDate) return t(esc(m.retireDate) + ' 下线', 'Ends ' + esc(m.retireDate))
    if (m.status === 'deprecated') return t('已弃用', 'Deprecated')
    if (m.status === 'beta') return 'Beta'
    return ''
  }

  function order(a, b) {
    const names = a.name.localeCompare(b.name, 'en', { numeric: true }) || key(a).localeCompare(key(b))
    if (sort === 'name') return names * direction
    // Unknown cache prices always go last, in either direction.
    if (a[sort] == null || b[sort] == null) return Number(a[sort] == null) - Number(b[sort] == null) || names
    return (a[sort] - b[sort]) * direction || names
  }

  function row(m, i, maxima) {
    const tier = m.tiers[0]
    const change = changes.get(m.lab + '/' + m.id)
    const offer =
      (change?.change === 'promo_end' || change?.ends || change?.effective) &&
      change.date >= format(Date.now())
        ? change
        : null
    const label = t('选择对比 ', 'Compare ') + m.platform + ' / ' + m.id
    return `<tr data-rate="${i}">
      <td class="rate-check"><label><input type="checkbox" aria-label="${esc(label)}" ${selected.has(key(m)) ? 'checked' : ''}></label></td>
      <th scope="row">
        <button class="rate-name" aria-haspopup="dialog">${modelUpdates.mark(m.lab)}
          <span><strong>${esc(m.name)}</strong>
          ${tier ? `<small class="rate-tier">≤ ${compact(tier.size)}</small>` : ''}
          <span class="rate-meta"><code>${esc(m.id)}</code><span>${esc(m.platform)}</span>
          ${status(m) ? `<small>${status(m)}</small>` : ''}
          ${offer ? `<small>${esc(offer.platform)} · ${priceUpdates.kind(offer)} ${esc(offer.date)}</small>` : ''}</span></span>
        </button>
      </th>
      <td class="rate-platform">${esc(m.platform)}</td>
      ${fields
        .map(
          (k) => `<td class="rate-value ${sort === k ? 'ordered' : ''}">${amount(m[k])}
        ${maxima && m[k] != null ? `<i aria-hidden="true" style="--width:${(100 * m[k]) / maxima[k]}%"></i>` : ''}</td>`,
        )
        .join('')}
    </tr>`
  }

  function updateSelection() {
    $('#rate-catalog .inputs').hidden = comparing
    $('#rate-selection').hidden = !selected.size
    $('#rate-selected').textContent = t(`已选 ${selected.size} 个型号`, `${selected.size} selected`)
    $('#rate-toggle').textContent = comparing
      ? t('返回列表', 'Back to list')
      : t('对比已选', 'Compare selected')
  }

  function renderRows() {
    const rates = data.models?.rates || []
    const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    rows = rates
      .filter((m) => {
        if (comparing) return selected.has(key(m))
        if (platform.value && platform.value !== m.provider) return false
        const text = [m.name, m.id, m.platform, modelUpdates.labName(m.lab)].join(' ').toLowerCase()
        return terms.every((word) => text.includes(word))
      })
      .sort(order)
    for (const button of $$('[data-rate-sort]')) {
      const active = button.dataset.rateSort === sort
      button.parentNode.setAttribute(
        'aria-sort',
        active ? (direction > 0 ? 'ascending' : 'descending') : 'none',
      )
    }
    $('#rate-count').textContent = comparing
      ? t(`已选 ${rows.length} 个型号`, `${rows.length} selected`)
      : t(`${rows.length} 个型号`, `${rows.length} ${rows.length === 1 ? 'model' : 'models'}`)
    $('#rate-empty').hidden = !!rows.length
    if (!rows.length) {
      $('#rate-empty').innerHTML = rates.length
        ? t('没有符合条件的型号', 'No matching models') +
          `<button data-rate-reset>${t('重置筛选', 'Reset filters')}</button>`
        : t('暂未获取到目录价格，请稍后刷新。', 'Prices unavailable. Try refreshing later.')
    }
    const maxima =
      comparing && rows.length > 1
        ? Object.fromEntries(fields.map((k) => [k, Math.max(...rows.map((m) => m[k] || 0))]))
        : null
    $('#rate-rows').innerHTML = rows.map((m, i) => row(m, i, maxima)).join('')
    $('#rate-note').textContent = maxima
      ? t(
          '每列按已选型号的最高价绘制，条越短价格越低。',
          'Bars show each price relative to the highest in its column. Shorter means cheaper.',
        )
      : t(
          '数据来自 Models.dev，按文本基础档标价对比。「—」表示未收录。点开型号查看分档和来源。',
          'Base text rates from Models.dev. A dash means unavailable. Select a model name for tiers and sources.',
        )
    updateSelection()
  }

  function render() {
    const rates = data.models?.rates || []
    changes.clear()
    // A promotion for the same model may be billed on a different platform.
    // Link the next or most recent change by model ID without substituting its rates.
    for (const e of data.events.filter(priceUpdates.isPrice).sort(priceUpdates.order)) {
      for (const id of e.ids) {
        const model = e.lab + '/' + id
        if (!changes.has(model)) changes.set(model, e)
      }
    }
    const platforms = new Map(rates.map((m) => [m.provider, m.platform]))
    const saved = platform.value
    platform.innerHTML =
      `<option value="">${t('全部平台', 'All platforms')}</option>` +
      [...platforms]
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(([id, name]) => `<option value="${esc(id)}">${esc(name)}</option>`)
        .join('')
    if (platforms.has(saved)) platform.value = saved
    const available = new Set(rates.map(key))
    for (const id of selected) if (!available.has(id)) selected.delete(id)
    if (!selected.size) comparing = false
    renderRows()
  }

  function detail(m) {
    const related = changes.get(m.lab + '/' + m.id)
    const cached = related && data.models.sources.find((s) => s.id === related.feed)?.error
    const bands = [m, ...m.tiers].map((rate, i) => {
      const low = i ? '> ' + compact(rate.size) : ''
      const high = m.tiers[i] ? '≤ ' + compact(m.tiers[i].size) : ''
      return `<tr><th>${[low, high].filter(Boolean).join(' ') || t('基础价', 'Base')}</th>${fields.map((k) => `<td>${amount(rate[k])}</td>`).join('')}</tr>`
    })
    const updated = data.models.sources.find((s) => s.id === 'catalog_prices')?.updated
    $('#detail').ariaLabel = t('模型价格详情', 'Model pricing details')
    $('#detailBody').innerHTML = `<div class="product">${modelUpdates.mark(m.lab)}${esc(m.platform)}</div>
      <h2 class="model-heading">${esc(m.name)}</h2>
      <div class="price-ids"><code>${esc(m.id)}</code>${status(m) ? `<span class="rate-up">${status(m)}</span>` : ''}</div>
      <dl><div><dt>${t('计价单位', 'Unit')}</dt><dd>${t('美元 / 百万文本 tokens', 'USD / 1M text tokens')}</dd></div>
        ${updated ? `<div><dt>${t('目录同步', 'Catalog sync')}</dt><dd>${esc(stamp(updated))} ${esc(zoneLabel())}</dd></div>` : ''}</dl>
      <table class="price-rates rate-bands"><thead><tr><th>${t('上下文', 'Context')}</th><th>${t('输入', 'Input')}</th><th>${t('输出', 'Output')}</th><th>${t('缓存读取', 'Cache read')}</th></tr></thead>
      <tbody>${bands.join('')}</tbody></table>
      <p class="hint">${t('目录标价可能滞后，未计入专属折扣或返还。实际价格以计费平台为准。', 'Catalog rates may lag and exclude special discounts and credits. Check your platform for final prices.')}</p>
      <div class="links">${link(m.url, `<span class="source-link">Models.dev · ${t('查看原始标价', 'View catalog entry')} ${icon('arrow')}</span>`)}
      ${related ? `<button class="source-link rate-link" data-related-rate>${icon('price')}${esc(related.platform)} · ${priceUpdates.kind(related)} · ${esc(related.date)} ${cached ? t('（缓存）', '(cached)') : ''}</button>` : ''}</div>`
    if (related) $('[data-related-rate]').onclick = () => priceUpdates.detail(related)
    $('#detail').showModal()
  }

  query.oninput = platform.onchange = () => {
    comparing = false
    renderRows()
  }
  root.onchange = (e) => {
    if (e.target.type !== 'checkbox') return
    const m = rows[e.target.closest('tr').dataset.rate]
    if (e.target.checked) selected.add(key(m))
    else selected.delete(key(m))
    if (comparing) {
      if (!selected.size) comparing = false
      renderRows()
    } else updateSelection()
  }
  root.onclick = (e) => {
    const sortBy = e.target.closest('[data-rate-sort]')?.dataset.rateSort
    if (sortBy) {
      direction = sort === sortBy ? -direction : 1
      sort = sortBy
      renderRows()
      if ($('.rate-table').getBoundingClientRect().top < 0) $('.rate-table').scrollIntoView()
    } else if (e.target.closest('[data-rate-reset]')) {
      query.value = platform.value = ''
      renderRows()
      query.focus()
    } else if (e.target.id === 'rate-clear' || e.target.id === 'rate-toggle') {
      if (e.target.id === 'rate-clear') selected.clear()
      comparing = !!selected.size && !comparing
      renderRows()
      window.scrollTo(0, 0)
    } else {
      const tr = e.target.closest('[data-rate]')
      if (tr && !e.target.closest('.rate-check')) detail(rows[tr.dataset.rate])
    }
  }
  return { render }
})()
