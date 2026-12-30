// Model dates are calendar dates from the source, never inferred from catalog changes.
const modelUpdates = (() => {
  const root = document.getElementById('model-updates')
  const query = document.getElementById('model-query')
  const lab = document.getElementById('model-lab')
  const labs = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    google: 'Google',
    xai: 'xAI',
    meta: 'Meta',
    deepseek: 'DeepSeek',
    moonshotai: 'Moonshot AI',
    minimax: 'MiniMax',
    alibaba: 'Alibaba',
    zhipuai: 'Z.ai',
    mistral: 'Mistral AI',
    'bytedance-seed': 'ByteDance Seed',
    tencent: 'Tencent',
    inclusionai: 'inclusionAI',
    nvidia: 'NVIDIA',
    xiaomi: 'Xiaomi',
    stepfun: 'StepFun',
    thinkingmachines: 'Thinking Machines',
    openbmb: 'OpenBMB',
    ibm: 'IBM',
    meituan: 'Meituan',
    sensenova: 'SenseNova',
    'prime-intellect': 'Prime Intellect',
    'aleph-alpha': 'Aleph Alpha',
    lightonai: 'LightOn',
    'swiss-ai': 'Swiss AI',
    'pipecat-ai': 'Pipecat AI',
  }
  const existing = {
    anthropic: 'claude',
    moonshotai: 'kimi',
    alibaba: 'qwen',
    xai: 'grok',
    zhipuai: 'glm',
    meta: 'musecode',
    minimax: 'minimax',
  }
  const files = {
    openai: 'svg',
    google: 'png',
    deepseek: 'ico',
    mistral: 'png',
    inclusionai: 'ico',
    tencent: 'svg',
    'bytedance-seed': 'ico',
    nvidia: 'ico',
    xiaomi: 'ico',
    stepfun: 'svg',
  }
  const labName = (id) =>
    Object.hasOwn(labs, id) ? labs[id] : id.replace(/(^|-)\w/g, (s) => s.toUpperCase()).replaceAll('-', ' ')
  function labIcon(id) {
    if (Object.hasOwn(existing, id)) return logoPath(existing[id])
    return Object.hasOwn(files, id) ? `./icons/labs/${id}.${files[id]}` : ''
  }
  function mark(id) {
    const src = labIcon(id)
    if (src) return `<img class="logo" alt="" src="${src}">`
    return `<span class="lab-initial" aria-hidden="true">${esc(id[0].toUpperCase())}</span>`
  }
  const modes = (list) =>
    list
      .map(
        (m) =>
          ({
            text: t('文本', 'Text'),
            image: t('图像', 'Image'),
            video: t('视频', 'Video'),
            audio: t('音频', 'Audio'),
            pdf: 'PDF',
          })[m] || m,
      )
      .join(' · ') || '—'
  const totalTokens = (n) => (n > 0 ? n.toLocaleString('en-US') + ' tokens' : '—')
  function compact(n) {
    if (!n) return '—'
    const base = n % 1024 === 0 ? 1024 : 1000
    if (n >= base ** 2) return +(n / base ** 2).toFixed(1) + 'M'
    return n >= base ? Math.round(n / base) + 'K' : String(n)
  }

  let tab = 'release',
    day = '',
    today,
    page = 1,
    rows = []
  const daysAway = (date) => (Date.parse(date) - Date.parse(today)) / 86400000
  const shortDate = (date) => date.replaceAll('-', '/')
  const relative = (date) => {
    const n = daysAway(date)
    if (!n) return t('今天', 'Today')
    if (n === 1) return t('明天', 'Tomorrow')
    if (n === -1) return t('昨天', 'Yesterday')
    return n > 0 ? t(n + ' 天后', 'In ' + n + ' days') : t(-n + ' 天前', -n + ' days ago')
  }

  function timeline(upcoming) {
    const track = $('#shutdown-track')
    const groups = new Map()
    for (const event of upcoming) {
      if (!groups.has(event.date)) groups.set(event.date, [])
      groups.get(event.date).push(event)
    }
    track.hidden = !groups.size
    const dates = [...groups].slice(0, 4)
    track.style.setProperty('--dates', dates.length)
    track.innerHTML = `<div class="track-title">${icon('calendar')}${t('近期下线日程', 'Upcoming API retirements')}</div>
      <div class="track-dates">${dates
        .map(([date, items]) => {
          const first = items[0]
          return `<button data-deadline="${date}" aria-pressed="${day === date}">
          <span class="track-date"><time datetime="${date}">${shortDate(date)}</time> <small>${relative(date)}</small></span>
          <span class="track-line"></span>
          <span class="track-model">${mark(first.lab)}<b>${esc(first.name)}</b>${items.length > 1 ? `<small>+${items.length - 1}</small>` : ''}</span>
        </button>`
        })
        .join('')}</div>`
  }

  function replacement(m) {
    if (!m.replacement) return t('未指定', 'Not specified')
    if (english) return m.replacement
    return m.replacement
      .replaceAll(' or ', ' 或 ')
      .replace('No one-to-one replacement', '暂无一对一替代')
      .replace('The most capable cyber model available to you.', '当前账户可用的最强网络安全模型')
      .replace(' in the Responses API', '（使用 Responses API）')
  }

  function modelRow(m, index) {
    const release = tab === 'release'
    const secondary = release ? labName(m.lab) : m.platform
    const shareLabel = esc(t('分享 ', 'Share ') + m.name)
    return `<button class="model-row" data-model="${index}" aria-haspopup="dialog">
      <span class="model-name">${mark(m.lab)}<span><strong>${esc(m.name)}</strong>
        <small>${esc(secondary)}${m.openWeights ? `<em>${t('开放权重', 'Open weights')}</em>` : ''}</small></span></span>
      <span class="model-date"><time datetime="${m.date}">${shortDate(m.date)}</time><small>${relative(m.date)}</small></span>
      ${
        release
          ? `<span class="model-inputs">${esc(modes(m.inputs))}</span>
        <span class="model-context" title="${esc(totalTokens(m.context))}">${compact(m.context)}</span>`
          : `<span class="replacement">${esc(replacement(m))}</span>`
      }
    </button>
    <button class="model-share" data-model-share="${index}" aria-label="${shareLabel}" title="${shareLabel}" aria-haspopup="dialog">
      ${icon('share')}<span>${t('分享', 'Share')}</span>
    </button>`
  }

  function renderRows(findMatch = false) {
    const catalog = data.models
    const normalize = (value) =>
      String(value || '')
        .toLowerCase()
        .replace(/[\s._-]/g, '')
    const term = normalize(query.value)
    const exact = (m) => normalize(m.id) === term || normalize(m.name) === term
    const match = (m) =>
      (!lab.value || lab.value === m.lab) &&
      (!term ||
        [m.id, m.name, labName(m.lab), m.platform, m.text, ...(m.ids || []), ...(m.names || [])].some((v) =>
          normalize(v).includes(term),
        ))
    const newest = (a, b) => b.date.localeCompare(a.date)
    const sets = {
      release: catalog.releases.filter(match).sort(newest),
      price: data.events.filter((e) => priceUpdates.isPrice(e) && match(e)).sort(priceUpdates.order),
      upcoming: catalog.retirements.filter((m) => m.date >= today && match(m)).sort((a, b) => newest(b, a)),
      retired: catalog.retirements.filter((m) => m.date < today && match(m)).sort(newest),
    }
    if (day && !sets.upcoming.some((m) => m.date === day)) day = ''
    timeline(tab === 'price' ? [] : sets.upcoming)
    const modelTabs = ['release', 'upcoming', 'retired']
    if (findMatch && tab !== 'price' && term && !sets[tab].some(exact)) {
      tab = modelTabs.find((key) => sets[key].some(exact)) || tab
    }
    if (findMatch && tab !== 'price' && !sets[tab].length)
      tab = modelTabs.find((key) => sets[key].length) || tab
    const labels = {
      release: t('新发布', 'Releases'),
      price: t('价格动态', 'Pricing'),
      upcoming: t('即将下线', 'Retiring soon'),
      retired: t('已下线', 'Retired'),
    }
    $('#model-tabs').innerHTML = Object.entries(labels)
      .map(
        ([key, label]) =>
          `<button data-model-tab="${key}" aria-pressed="${key === tab}">${label}<small>${sets[key].length}</small></button>`,
      )
      .join('')
    const list = $('#model-list')
    const release = tab === 'release'
    const items = day ? sets.upcoming.filter((m) => m.date === day) : sets[tab]
    // Keep a precise ID ahead of similarly named models, without reshuffling the date track.
    if (term) items.sort((a, b) => Number(exact(b)) - Number(exact(a)))
    const pages = Math.max(1, Math.ceil(items.length / limit))
    page = Math.min(page, pages)
    const start = (page - 1) * limit
    rows = items.slice(start, start + limit)
    const tracked = catalog.sources.find((s) => s.id === 'catalog_prices')?.tracked
    const official = catalog.sources.filter((s) => s.id.endsWith('_notices') || s.id === 'vertex_prices')
    const note =
      tab === 'price'
        ? (tracked
            ? t(`监测 ${tracked} 个 API 型号的标价 · `, `Monitoring ${tracked} API model IDs · `)
            : '') +
          `<a href="#sources">${t(`${official.length} 个官方公告源`, `${official.length} official sources`)}</a>` +
          `<a class="rate-link" href="#compare">${t('对比当前价格', 'Compare current prices')}</a>`
        : release
          ? t(
              '近 180 天 · 按首次公开日期排列，来源为 Models.dev。',
              'Last 180 days · First public release dates from Models.dev.',
            )
          : (tab === 'retired' ? t('近 180 天 · ', 'Last 180 days · ') : '') +
            t(
              '按各 API 公布的下线日期排列，快照和别名按 ID 分列。',
              'API shutdown dates. Snapshots and aliases are listed by ID.',
            )
    const heading = `<div class="model-note">${day ? `<button data-clear-date>${day} ${icon('x')}</button>` : ''}${note}</div>`
    if (!rows.length) {
      list.innerHTML =
        heading +
        `<div class="message">${t('没有符合条件的记录', 'No matching records')}
        <button class="control" data-model-reset>${t('重置筛选', 'Reset filters')}</button></div>`
      return
    }
    const body =
      tab === 'price'
        ? `<div class="price-list">${rows.map(priceUpdates.card).join('')}</div>`
        : `<div class="model-table ${tab}">
      <div class="model-row model-keys">
        <span>${release ? t('模型 / 厂商', 'Model / developer') : t('模型 ID / 平台', 'Model ID / platform')}</span>
        <span>${release ? t('发布日期', 'Released') : t('下线日期', 'Shutdown date')}</span>
        ${
          release
            ? `<span class="model-inputs">${t('支持输入', 'Input types')}</span><span class="model-context">${t('上下文窗口', 'Context window')}</span>`
            : `<span class="replacement">${t('推荐替代', 'Suggested replacement')}</span>`
        }
      </div><span class="model-keys share-label">${t('分享', 'Share')}</span>
      ${rows.map(modelRow).join('')}</div>`
    list.innerHTML =
      heading +
      body +
      `
      <div class="pagebar"><span>${start + 1}–${start + rows.length} / ${items.length}</span><div>
        <button class="icon" data-model-page="-1" aria-label="${t('上一页', 'Previous page')}" ${page === 1 ? 'disabled' : ''}>${icon('back')}</button>
        ${page} / ${pages}
        <button class="icon" data-model-page="1" aria-label="${t('下一页', 'Next page')}" ${page === pages ? 'disabled' : ''}>${icon('next')}</button>
      </div></div>`
  }

  function render() {
    const catalog = data.models
    if ((location.hash === '#prices') !== (tab === 'price')) {
      tab = location.hash === '#prices' ? 'price' : 'release'
      page = 1
      day = ''
    }
    if (!catalog) {
      $('#model-list').innerHTML =
        `<div class="message">${t('模型数据暂不可用', 'Model data unavailable')}</div>`
      return
    }
    today = format(Date.now())
    const labs = [
      ...new Set(
        [
          ...catalog.releases,
          ...catalog.retirements,
          ...(catalog.prices || []),
          ...(catalog.notices || []),
        ].map((m) => m.lab),
      ),
    ].sort((a, b) => labName(a).localeCompare(labName(b)))
    const current = lab.value
    lab.innerHTML =
      `<option value="">${t('全部厂商', 'All developers')}</option>` +
      labs.map((id) => `<option value="${esc(id)}">${esc(labName(id))}</option>`).join('')
    if (labs.includes(current)) lab.value = current
    renderRows()
  }

  // The dialog and the export use one snapshot, even if the feed refreshes.
  function describe(m) {
    const release = tab === 'release'
    const status = release
      ? t('新发布', 'Released')
      : tab === 'upcoming'
        ? t('计划下线', 'Scheduled retirement')
        : t('已下线', 'Retired')
    const fields = [[release ? t('发布日期', 'Release date') : t('下线日期', 'Shutdown date'), m.date]]
    const refs = []
    if (release) {
      fields.push(
        [t('支持输入', 'Input'), modes(m.inputs)],
        [t('支持输出', 'Output'), modes(m.outputs)],
        [t('上下文窗口', 'Context window'), totalTokens(m.context)],
        [t('最大输出', 'Max output'), totalTokens(m.maxOutput)],
      )
      const features = [
        m.reasoning && t('推理', 'Reasoning'),
        m.tools && t('工具调用', 'Tool use'),
        m.openWeights && t('开放权重', 'Open weights'),
      ].filter(Boolean)
      if (features.length) fields.push([t('特性', 'Features'), features.join(' · ')])
      if (m.url) refs.push([t('模型资料', 'Model reference'), m.url])
      refs.push(['Models.dev', 'https://github.com/anomalyco/models.dev/blob/dev/models/' + m.id + '.toml'])
    } else {
      fields.push([t('推荐替代', 'Suggested replacement'), replacement(m)])
      if (m.lab === 'openai' && m.id.includes('tts') && m.replacement.startsWith('gpt-realtime')) {
        fields.push([
          t('迁移提示', 'Migration'),
          t(
            '替代模型需使用 Realtime API，无法直接沿用 /v1/audio/speech。',
            'Use the Realtime API for this replacement. It does not support /v1/audio/speech.',
          ),
        ])
      }
      refs.push([t('查看官方下线公告', 'Official retirement notice'), m.url])
    }
    const source = data.models.sources.find((s) => (release ? s.id === 'releases' : s.name === m.platform))
    return {
      model: m,
      phase: tab,
      name: m.name,
      issuer: m.platform || labName(m.lab),
      idLabel: release ? t('目录 ID', 'Catalog ID') : 'API ID',
      status,
      fields,
      refs,
      checked: format(source?.updated || data.checked),
      note: release
        ? t(
            '日期来自 Models.dev，各平台上线时间可能不同。',
            'Release date from Models.dev. Availability varies by platform.',
          )
        : t(
            '仅限上述 API。停用与迁移以官方公告为准。',
            'Applies to this API only. See the official notice for timing and migration requirements.',
          ),
    }
  }

  function share(info, emblem) {
    const { model: m, phase, issuer, status, idLabel, fields, refs, note, checked } = info
    const release = phase === 'release'
    const dashboard = dashboardUrl('models')
    const text = [
      issuer + ' · ' + status,
      ...(release ? [m.name] : []),
      [idLabel, m.id].join(' · '),
      ...fields.map(([label, value]) => label + ' · ' + value),
      note,
      ...refs.map(([label, url]) => label + '  ' + url),
      brandName(english) + t(' · 更新于 ', ' · Updated ') + checked,
      dashboard,
    ].join('\n')
    const fileKey = m.id.replace(/[^a-z0-9._-]+/gi, '-')
    return showShareCard({
      ...info,
      dashboard,
      text,
      emblem,
      url: refs[0][1],
      sources: m.url ? new URL(m.url).hostname : 'Models.dev',
      scanLabel: release
        ? t('扫码查看模型资料', 'Scan for model details')
        : t('扫码查看官方公告', 'Scan for the official notice'),
      heading: release ? t('分享模型发布', 'Share release') : t('分享模型下线', 'Share retirement'),
      filename: phase + '-' + fileKey + '-' + m.date,
    })
  }

  // A snapshot may share its shutdown date with its base ID. Keep the full
  // dated ID whenever the base isn't explicitly listed in the same batch.
  function batchTitle(ids) {
    const names = [...ids].filter((id) => {
      const base = id.replace(/-\d{4}-?\d{2}-?\d{2}$/, '')
      return base === id || !ids.has(base)
    })
    let title = names[0]
    for (const name of names.slice(1)) {
      const next = title + ' / ' + name
      if (next.length > 37) return title + ' …'
      title = next
    }
    return title
  }

  function shareOverview() {
    // Always summarize the full dataset, independent of the active tab or filters.
    const { releases, retirements, sources } = data.models
    const now = Date.now()
    const end = format(now)
    const start = new Date(Date.parse(end) - 29 * 86400000).toISOString().slice(0, 10)
    const recent = releases
      .filter((m) => m.date >= start && m.date <= end)
      .sort((a, b) => b.date.localeCompare(a.date))
    const batches = new Map()
    for (const m of retirements) {
      if (m.date < end) continue
      const key = m.date + '/' + m.platform
      if (!batches.has(key))
        batches.set(key, { date: m.date, platform: m.platform, lab: m.lab, ids: new Set() })
      batches.get(key).ids.add(m.id)
    }
    const latest = recent.slice(0, 6).map((m) => ({
      lab: m.lab,
      date: m.date,
      name: m.name,
      subtitle: labName(m.lab),
    }))
    const upcoming = [...batches.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4)
      .map(({ date, platform, lab, ids }) => ({
        lab,
        date,
        name: batchTitle(ids),
        subtitle: platform + ' · ' + t(ids.size + ' 个 ID', ids.size + (ids.size === 1 ? ' ID' : ' IDs')),
      }))
    const sections = [
      {
        title: t('近期发布', 'Recent releases'),
        summary:
          recent.length > latest.length
            ? t(
                `近 30 天共 ${recent.length} 款 · 最新 ${latest.length} 款`,
                `Last 30 days · Latest ${latest.length} of ${recent.length}`,
              )
            : t('近 30 天', 'Last 30 days'),
        rows: latest,
        empty: t('近 30 天暂无发布记录', 'No releases recorded in the last 30 days.'),
      },
      {
        title: t('即将下线', 'Upcoming retirements'),
        summary:
          batches.size > upcoming.length
            ? t(
                `最近 ${upcoming.length} 批 · 共 ${batches.size} 批`,
                `Next ${upcoming.length} of ${batches.size} batches`,
              )
            : t('按平台和日期分组', 'By platform and date'),
        rows: upcoming,
        empty: t('暂无已确定的下线日程', 'No confirmed retirement dates.'),
      },
    ]
    const name = t('模型动态速览', 'Model roundup')
    const checked = format(data.checked)
    const note =
      sources.some((s) => s.error) || now - Date.parse(data.checked) > 3 * data.interval * 1000
        ? t('部分数据可能过期，请查看最新来源。', 'Updates may be delayed. Check the sources.')
        : t('下线按平台和日期合并，ID 数含快照和别名。', 'ID counts include snapshots and aliases.')
    const dashboard = dashboardUrl('models')
    const text = [
      brandName(english) + ' · ' + name + ' · ' + checked,
      ...sections.flatMap(({ title, summary, rows, empty }) => [
        '',
        title + ' · ' + summary,
        ...(rows.length ? rows.map((row) => `${row.date}  ${row.name} (${row.subtitle})`) : [empty]),
      ]),
      '',
      note,
      dashboard,
    ].join('\n')
    const icons = new Map([...latest, ...upcoming].map(({ lab }) => [lab, labIcon(lab)]))
    return showShareCard({
      provider: 'model-overview',
      name,
      sections,
      icons,
      checked,
      note,
      text,
      dashboard,
      filename: 'model-overview-' + checked,
      heading: t('分享模型动态总览', 'Share model overview'),
    })
  }

  function detail(m) {
    const info = describe(m)
    const { fields, refs, status, issuer, idLabel, note } = info
    const links = refs
      .map(([label, url]) => link(url, `<span class="source-link">${label} ${icon('arrow')}</span>`))
      .join('')
    $('#detail').ariaLabel = t('模型详情', 'Model details')
    $('#detailBody').innerHTML =
      `<div class="product">${mark(m.lab)}${esc(issuer)}<span class="tag">${status}</span></div>
      ${info.phase === 'release' ? `<h2 class="model-heading">${esc(m.name)}</h2>` : ''}
      <div class="model-code"><span>${idLabel}</span>
        <code>${esc(m.id)}</code><button class="icon" data-copy-id aria-label="${t('复制标识', 'Copy ID')}">${icon('copy')}</button></div>
      <span class="model-copy-result" role="status"></span>
      <dl>${fields.map(([key, value]) => `<div><dt>${key}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      <div class="links">${links}</div>
      <p class="hint">${note}</p>
      <button class="share-entry" aria-haspopup="dialog">${icon('share')}${t('分享这条动态', 'Share this update')}</button>`
    $('#detailBody .share-entry').onclick = () => share(info, $('#detailBody .product img'))
    $('#detailBody [data-copy-id]').onclick = async () => {
      const hint = $('#detailBody .model-copy-result')
      try {
        await navigator.clipboard.writeText(m.id)
        hint.textContent = t('已复制', 'Copied')
      } catch {
        window.getSelection().selectAllChildren(hint.previousElementSibling.querySelector('code'))
        hint.textContent = t('已选中，请手动复制', 'Selected. Copy the ID manually.')
      }
    }
    $('#detail').showModal()
  }

  function sources() {
    const feeds = data.models?.sources || []
    if (!feeds.length) return ''
    return `<h2 class="feed-heading">${t('模型动态', 'Model updates')}</h2>
      <p class="info">${t('按来源提供的日期展示，不随时区换日。近 180 天的模型发布来自社区目录，API 下线只收录官方明确的日期。', 'Dates follow the source across time zones. Releases cover the last 180 days. API retirements require a specific date from the provider.')}</p>
      <div class="sourcelist">${feeds
        .map(
          (s) => `<div class="source-row">
        <div class="symbol">${s.id === 'releases' ? icon('calendar') : s.id.endsWith('_prices') ? icon('price') : mark(s.id === 'gemini_retirements' ? 'google' : s.id === 'bigmodel_notices' ? 'zhipuai' : s.id.split('_')[0])}</div>
        <div class="source-info"><h3>${link(s.url, esc(s.name) + (s.id.endsWith('_notices') ? t(' · 价格公告', ' · Pricing notices') : '') + icon('arrow'))}</h3>
        <p>${
          s.id.endsWith('_notices')
            ? s.count || s.error
              ? t(
                  '近 180 天的官方调价、限时优惠及已公布的后续安排。',
                  'Official price changes and offers from the past 180 days and upcoming schedules.',
                )
              : t(
                  '近期未识别到符合条件的调价或优惠公告。',
                  'No matching recent pricing notices or offers found.',
                )
            : s.id === 'vertex_prices'
              ? t(
                  'Google Cloud 全球标准档优惠结束及恢复后的价格，按公告日期展示。',
                  'Google Cloud global standard rates before and after a scheduled promotion.',
                )
              : s.id === 'catalog_prices'
                ? t(
                    `追踪 ${s.tracked} 个 API 型号的文本基础价，标注首次发现变动的时间。`,
                    `Compares base text rates for ${s.tracked} API model IDs and records when a change was first observed.`,
                  )
                : s.id === 'releases'
                  ? t(
                      '模型首次公开发布日、输入类型、上下文窗口。',
                      'First release dates, input types and context windows.',
                    )
                  : t(
                      '近 180 天及未来的 API 下线日期、模型 ID 与推荐替代。',
                      'Past 180 days and upcoming API shutdowns, model IDs and replacements.',
                    )
        }</p></div>
        <span>${itemCount(s.count)}</span><div class="source-time"><b class="${s.error ? 'bad' : ''}">${s.error ? t('同步失败', 'Sync failed') : t('同步正常', 'Up to date')}</b>
        <span>${s.updated ? t('上次成功 ', 'Last sync ') + stamp(s.updated) : t('暂无缓存', 'No cached data')}</span></div></div>`,
        )
        .join('')}</div>
      <p class="info">${link('./vendor/models.dev-LICENSE.txt', 'Models.dev · MIT')} · ${link('./icons/labs/NOTICE.txt', t('厂商图标来源', 'Developer icons'))}</p>`
  }

  function filter() {
    page = 1
    day = ''
    if (data.models) renderRows(true)
  }
  query.oninput = lab.onchange = filter
  root.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button || !data.models) return
    const d = button.dataset
    if (d.priceDetail !== undefined) return priceUpdates.detail(rows[Number(d.priceDetail)])
    if (d.priceShare !== undefined) return priceUpdates.share(rows[Number(d.priceShare)])
    if (d.modelShare !== undefined) {
      return share(describe(rows[Number(d.modelShare)]), button.previousElementSibling.querySelector('img'))
    }
    if (d.model !== undefined) return detail(rows[Number(d.model)])
    if (d.modelPage) {
      page += Number(d.modelPage)
      renderRows()
      $('.model-bar').scrollIntoView({ block: 'start' })
      return
    }
    if (d.deadline) {
      day = day === d.deadline ? '' : d.deadline
      tab = 'upcoming'
    } else if (d.modelTab) {
      if (d.modelTab !== tab && (tab === 'price' || d.modelTab === 'price')) {
        location.hash = d.modelTab === 'price' ? 'prices' : 'models'
      }
      tab = d.modelTab
      day = ''
    } else if ('clearDate' in d) day = ''
    else if ('modelReset' in d) {
      if (tab !== 'price') tab = 'release'
      query.value = lab.value = day = ''
    } else return
    page = 1
    render()
  })
  return {
    labName,
    mark,
    render,
    sources,
    shareOverview,
    checkDate: () => {
      if (today !== format(Date.now())) render()
    },
  }
})()
