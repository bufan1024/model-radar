const $ = (sel) => document.querySelector(sel)
const $$ = (sel) => [...document.querySelectorAll(sel)]
let english = preferredLanguage() === 'en'
const t = (zh, en) => (english ? en : zh)

// A design review URL never changes the default mark or stores a preference.
const previewLogo = new URLSearchParams(location.search).get('logo')
if (/^[a-f]$/.test(previewLogo)) {
  const src = './logos/' + previewLogo + '.svg'
  $('.brand img').src = src
  $('link[rel="icon"]').href = src
  $('.brand').href = './logos.html'
  const back = document.createElement('a')
  back.className = 'variant-return'
  back.href = './logos.html'
  $('.tools').prepend(back)
}
let names = {}
let kinds
const paths = {
  share: 'M12 3v12m-5-7 5-5 5 5M5 12H3v9h18v-9h-2',
  copy: 'M8 8h13v13H8zM4 16H3V3h13v1',
  save: 'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',
  picture: 'M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
  history: 'M3 11a9 9 0 1 1 1.5 6M3 5v6h6m3-4v5l3 2',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.25',
  timer: 'M5 12.5a8.5 8.5 0 1 0 8.5-8.5H13m.5 4v5l3 2M3 5h5M1 9h5M2 13h2',
  calendar:
    'M3 6Q3 4 5 4h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2ZM3 9h18M8 2v4m8-4v4M8 13h1m3 0h1m3 0h1M8 17h1m3 0h1',
  refresh: 'M20 11a8 8 0 0 0-14-5L3 9m0-6v6h6m-5 4a8 8 0 0 0 14 5l3-3m0 6v-6h-6',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20',
  down: 'm6 9 6 6 6-6',
  next: 'm9 6 6 6-6 6',
  back: 'm15 6-6 6 6 6',
  x: 'm6 6 12 12M18 6 6 18',
  arrow: 'M6 18 18 6M6 6h12v12',
  desc: 'M12 4v16m-6-6 6 6 6-6',
  asc: 'M12 20V4m-6 6 6-6 6 6',
  filter: 'M3 5h18M6 12h12m-9 7h6',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  clock: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6.5V12l3.8 2.2',
  preview: 'M3 10v4a2 2 0 0 0 2 2h4l10 4V4L9 8H5a2 2 0 0 0-2 2Zm6-2v8m-3 0 1 5h3l-1-5m13-6v4',
  card: 'M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4ZM15 6v2m0 3v2m0 3v2',
  price: 'M3 17l6-6 4 4 8-9m-7 0h7v7',
  boost: 'm13 2-10 12h8l-1 8 11-13h-9Z',
  gift: 'M2 8h20v4H2zM4 12v9h16v-9M12 21V8C1 8 8-4 12 8c4-12 11 0 0 0',
  rss: 'M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9M6 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
}
paths.reset = paths.refresh
paths.expiry = paths.clock
const icon = (k) =>
  `<svg class="ico ${k === 'down' || k === 'filter' ? k : ''}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const esc = (value) =>
  String(value ?? '').replace(
    /[<>&"']/g,
    (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[ch],
  )
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
const iconFormats = { claude: 'svg', glm: 'svg', grok: 'svg', musecode: 'ico' }
const logoPath = (id) => `./icons/official/${id}.${iconFormats[id] || 'png'}`
const logo = (id) =>
  id.startsWith('api-')
    ? modelUpdates.mark(id.slice(4))
    : `<img class="logo ${id}" src="${logoPath(id)}" alt="">`
const badge = (kind) =>
  `<span class="tag ${kind === 'card' ? 'ticket' : kind}">${icon(kind)}${kinds[kind]}</span>`
const options = (all, labels) =>
  `<option value="">${all}</option>` +
  Object.entries(labels)
    .map(([id, n]) => `<option value="${id}">${n}</option>`)
    .join('')
$$('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)))
const zoneSelect = $('#zone')
let displayZone

function zoneName(zone, style) {
  return new Intl.DateTimeFormat(english ? 'en' : 'zh-CN', { timeZone: zone, timeZoneName: style })
    .formatToParts()
    .find((part) => part.type === 'timeZoneName').value
}

// Use the device's current offset in the menu, but format each event with its zone ID.
function syncZone() {
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const offset = zoneName(local, 'shortOffset').replace('GMT', 'UTC')
  $('#local-zone').textContent = t('本地', 'Local') + ' · ' + offset
  $('#local-zone').title = local
  zoneSelect.value = localStorage.getItem('zone') || 'auto'
  if (!zoneSelect.value) zoneSelect.value = 'auto'
  const next = zoneSelect.value === 'auto' ? local : zoneSelect.value
  zoneSelect.title = next
  if (displayZone === next) return
  const previous = displayZone
  displayZone = next
  positionPlanet(displayZone)
  if (previous) {
    if (month === format(Date.now(), 'day', previous).slice(0, 7)) month = null
    refilter()
  }
}

function zoneLabel() {
  const preset = [...zoneSelect.options].find((option) => option.value === displayZone)
  return preset?.text || zoneName(displayZone, 'longGeneric')
}

// Capture the original text once so switching languages never affects the icons.
const labels = []
for (const [attr, property] of Object.entries({
  'data-en': 'textContent',
  'data-label-en': 'ariaLabel',
  'data-title-en': 'title',
  'data-placeholder-en': 'placeholder',
})) {
  for (const el of $$(`[${attr}]`)) labels.push({ el, property, zh: el[property], en: el.getAttribute(attr) })
}
function applyLanguage() {
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = brandName(english) + t(' · AI 额度动态', ' · AI quota updates')
  const lang = $('#language')
  lang.textContent = t('EN', '中文')
  lang.lang = t('en', 'zh-CN')
  lang.setAttribute('aria-label', t('Switch to English', '切换到中文'))
  for (const { el, property, zh, en } of labels) el[property] = t(zh, en)
  syncZone()
  const back = $('.variant-return')
  if (back) {
    const id = previewLogo.toUpperCase()
    $('.brand').title = t('返回标志方案', 'Back to logo options')
    document.title = id + ' · ' + brandName(english)
    back.textContent = t('← 方案 ', '← Option ') + id
  }
  kinds = {
    preview: t('重置预告', 'Reset notice'),
    reset: t('额度重置', 'Quota reset'),
    card: t('重置卡', 'Reset card'),
    boost: t('限时加量', 'Quota boost'),
    gift: t('赠送积分', 'Bonus credits'),
    expiry: t('到期提醒', 'Expiry notice'),
    price: t('价格动态', 'Pricing'),
  }
  const kind = $('#kind').value,
    provider = $('#provider').value
  $('#kind').innerHTML = options(t('全部类型', 'All types'), kinds)
  $('#kind').value = kind
  $('#provider').innerHTML = options(t('全部产品', 'All providers'), filterProviders())
  $('#provider').value = provider
  $('#counter').removeAttribute('data-days')
  if (!data) {
    $('h1').textContent = t('重置时间', 'Reset times')
    $('#health').textContent = t('连接数据源…', 'Connecting…')
    $('#count-title').textContent = t('活动倒计时', 'Countdown')
    $('#content .message').textContent = t('正在加载动态…', 'Loading updates…')
  }
  render()
}
$('#language').onclick = () => {
  english = !english
  saveLanguage(english ? 'en' : 'zh')
  applyLanguage()
}

let data,
  page = 1,
  reverse = false,
  busy = false,
  toastTimer,
  month,
  selectedDay
const limit = 12
const view = () => {
  const hash = location.hash.slice(1)
  if (hash === 'prices') return 'models'
  return ['models', 'compare', 'calendar', 'sources'].includes(hash) ? hash : 'home'
}
const pad = (n) => String(n).padStart(2, '0')
const formatters = new Map()
// Some sources publish only a calendar date. It must not shift across time zones.
const dayOnly = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t)
function format(time, type = 'day', zone = displayZone) {
  if (dayOnly(time)) return type === 'day' ? time : '—'
  const key = type + zone
  if (!formatters.has(key)) {
    const opts =
      type === 'day'
        ? { year: 'numeric', month: '2-digit', day: '2-digit' }
        : {
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
            second: type === 'long' ? '2-digit' : undefined,
          }
    formatters.set(key, new Intl.DateTimeFormat('sv-SE', { timeZone: zone, ...opts }))
  }
  return formatters.get(key).format(new Date(time))
}
const clock = (t) => format(t, 'time')
const stamp = (t) => (dayOnly(t) ? t : format(t) + ' ' + clock(t))
function dateLabel(value) {
  const day = format(value)
  const today = format(Date.now())
  const offset = Date.parse(day) - Date.parse(today)
  if (offset === 0) return t('今天', 'Today')
  if (offset === -86400000) return t('昨天', 'Yesterday')
  if (offset === 86400000) return t('明天', 'Tomorrow')
  return english
    ? new Date(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
    : day.slice(5).replace('-', '/')
}
const fromNow = (value) => {
  const minutes = Math.ceil((Date.parse(value) - Date.now()) / 60000)
  if (minutes <= 0) return t('已结束', 'Ended')
  if (english) {
    if (minutes < 60) return minutes + 'm left'
    return (
      (minutes >= 1440 ? Math.floor(minutes / 1440) + 'd ' : '') +
      Math.floor((minutes % 1440) / 60) +
      'h left'
    )
  }
  if (minutes < 60) return '还剩 ' + minutes + ' 分钟'
  return (
    '还剩 ' +
    (minutes >= 1440 ? Math.floor(minutes / 1440) + ' 天 ' : '') +
    Math.floor((minutes % 1440) / 60) +
    ' 小时'
  )
}
function dailyWindow(e, now = Date.now()) {
  const today = format(now, 'day', 'Asia/Shanghai')
  const a = Date.parse(today + 'T' + e.daily[0] + ':00+08:00')
  let b = Date.parse(today + 'T' + e.daily[1] + ':00+08:00')
  if (b <= a) b += 86400000
  const offset = now < b - 86400000 ? -86400000 : now >= b ? 86400000 : 0
  return { start: a + offset, end: b + offset, active: now >= a + offset }
}
function notify(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  $('#toast').hidden = false
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 3000)
}
function sourceName(id) {
  if (id === 'minimax' && english) return 'MiniMax Docs'
  return data.sources.find((s) => s.id === id)?.name || ''
}
function filterProviders() {
  const providers = { ...names }
  for (const e of data?.events || []) {
    if (e.kind === 'price') providers[e.provider] = modelUpdates.labName(e.lab) + ' · API'
  }
  return providers
}
function filtered() {
  const p = $('#provider').value,
    k = $('#kind').value,
    q = $('#query').value.trim().toLowerCase()
  return data.events.filter(
    (e) =>
      (e.kind !== 'price' || e.at) &&
      (!p || e.provider === p) &&
      (!k || e.kind === k) &&
      (!q ||
        (e.kind === 'price'
          ? [e.platform, ...e.ids, ...e.names, e.text, priceUpdates.kind(e), kinds.price]
              .join(' ')
              .toLowerCase()
              .includes(q)
          : [
              names[e.provider],
              e.title,
              e.note,
              e.excerpt,
              e.scope,
              localizedTitle(e),
              localizedNote(e),
              localizedScope(e),
              kinds[e.kind],
            ]
              .join(' ')
              .toLowerCase()
              .includes(q))),
  )
}
function header() {
  const modelSources = data.models?.sources || []
  const compare = view() === 'compare'
  const sources = compare
    ? modelSources.filter((s) => s.id === 'catalog_prices' || s.id.endsWith('_retirements'))
    : view() === 'models'
      ? modelSources
      : view() === 'sources'
        ? [...data.sources, ...modelSources]
        : [...data.sources, ...modelSources.filter((s) => /_(prices|notices)$/.test(s.id))]
  const errors = sources.filter((s) => s.error)
  const checked = compare ? modelSources.find((s) => s.id === 'catalog_prices')?.updated : data.checked
  const delayed = Date.now() - Date.parse(checked) > 3 * data.interval * 1000
  $('#health').classList.toggle('warn', delayed || !!errors.length)
  $('#health').textContent = checked
    ? t('上次同步 ', 'Synced ') + (format(checked) === format(Date.now()) ? format(checked, 'long') : stamp(checked))
    : t('尚未同步', 'Not synced')
  if (data.readOnly) {
    $('#refresh').title = t(
      '检查已发布的数据，不触发抓取',
      'Check published data without fetching from providers',
    )
    $('#refresh').ariaLabel = t('检查更新', 'Check for updates')
  }
  $('#notice').hidden = !errors.length && !delayed
  $('#notice').innerHTML = errors.length
    ? esc(errors.map((s) => (modelSources.includes(s) ? s.name : sourceName(s.id))).join(t('、', ', '))) +
      t(
        ' 同步失败，部分数据可能缺失或过期。<a href="#sources">查看详情</a>',
        ' failed to sync. Some data may be missing or out of date. <a href="#sources">View details</a>',
      )
    : delayed
      ? t('数据更新延迟，正在显示上次同步结果。', 'Updates are delayed. Showing the last available data.')
      : ''
  $('#credit').innerHTML = (compare ? sources : data.sources)
    .filter((s) => s.id !== 'minimax')
    .map((s) => link(s.url, esc(s.name)))
    .join(' · ')
}

// Only extra usage resets belong in this comparison. A reset coupon, a daily
// promotion and a subscription refresh are separate events in the activity feed.
function resetPair(provider, now) {
  const rows = data.events.filter((e) => e.provider === provider)
  const last = rows.find((e) => e.kind === 'reset' && e.at && Date.parse(e.at) <= now)
  const previews = rows.filter((e) => e.kind === 'preview' && !e.resolved && Date.parse(e.at) <= now)
  const scheduled = previews
    .filter((e) => Date.parse(e.scheduledAt) > now)
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))[0]
  // Unscheduled announcements are short-lived. Ignore old messages, teasers
  // with no commitment, and those followed by a direct reset.
  const preview = previews.find(
    (e) =>
      !e.scheduledAt &&
      (!last || Date.parse(e.at) > Date.parse(last.at)) &&
      now - Date.parse(e.at) < 36 * 3600000 &&
      /重置/.test(e.title) &&
      !/暗示|或将|重置卡|预存重置|重置完成|猜测/.test(e.title),
  )
  return { last, next: scheduled || preview }
}
function resetTime(stampValue) {
  const date = format(stampValue)
  const y = date.slice(0, 4) === format(Date.now()).slice(0, 4) ? '' : date.slice(0, 4) + '/'
  return `<time datetime="${esc(stampValue)}" title="${stamp(stampValue)}"><span>${y}${date.slice(5).replace('-', '/')}</span>${dayOnly(stampValue) ? '' : ` <b>${clock(stampValue)}</b>`}</time>`
}
function ago(at, now) {
  const minutes = Math.floor((now - Date.parse(at)) / 60000)
  if (minutes < 1) return t('刚刚', 'Just now')
  if (english)
    return minutes < 60
      ? minutes + 'm ago'
      : minutes < 1440
        ? Math.floor(minutes / 60) + 'h ago'
        : Math.floor(minutes / 1440) + 'd ago'
  if (minutes < 60) return minutes + ' 分钟前'
  if (minutes < 1440) return Math.floor(minutes / 60) + ' 小时前'
  return Math.floor(minutes / 1440) + ' 天前'
}
function lastCell(last, now) {
  if (!last) return `<span class="unknown">${t('暂无记录', 'No records')}</span>`
  const source =
    last.sources[0].feed === 'rss'
      ? t('RSS 收录', 'RSS')
      : last.provisional
        ? t('待核实', 'Unverified')
        : t('公告', 'Report')
  const label = t(
    `${names[last.provider]} 上次重置消息 ${stamp(last.at)}，查看来源`,
    `View source for the last ${names[last.provider]} reset report, ${stamp(last.at)}`,
  )
  return `<button class="last-time" data-event="${last.index}" aria-label="${label}">
    ${resetTime(last.at)}<small>${dayOnly(last.at) ? t('仅公布日期', 'Date only') : ago(last.at, now) + ' · ' + source}</small></button>`
}
function nextCell(next, p) {
  if (!next) {
    const stale = data.sources.some(
      (s) => s.error && (s.id === 'rss' || (p !== 'minimax' && s.id === 'schedules')),
    )
    return `<span class="unknown">${stale ? t('暂无法确认', 'Unknown') : t('暂无预告', 'Not announced')}</span>`
  }
  return `<button class="next-time" data-event="${next.index}" title="${t('查看预告来源', 'View announcement')}">
    ${next.scheduledAt ? resetTime(next.scheduledAt) : `<span>${t('已预告', 'Announced')} ${icon('arrow')}</span>`}
    <small>${next.scheduledAt ? fromNow(next.scheduledAt) : t('时间待公布', 'Time TBD')}</small></button>`
}
function orderedPairs(now) {
  return Object.entries(names)
    .map(([provider, name]) => ({ provider, name, ...resetPair(provider, now) }))
    .sort((a, b) => {
      if (!!a.next !== !!b.next) return a.next ? -1 : 1
      if (!a.last || !b.last) return Number(!!b.last) - Number(!!a.last)
      return (
        format(b.last.at).localeCompare(format(a.last.at)) || Date.parse(b.last.at) - Date.parse(a.last.at)
      )
    })
}
function overview() {
  const now = Date.now()
  const body = orderedPairs(now)
    .map(({ provider, name, last, next }) => {
      const historyLabel = t(`查看 ${name} 的重置记录`, `View ${name} reset history`)
      const shareLabel = t(`分享 ${name} 重置卡片`, `Share ${name} resets`)
      return `<tr data-provider="${provider}">
      <th scope="row"><button data-resets="${provider}" title="${historyLabel}" aria-label="${historyLabel}">
        ${logo(provider)}<span><strong>${name}</strong><small>${esc(resetScope(last))}</small></span>
      </button></th>
      <td>${lastCell(last, now)}</td>
      <td>${nextCell(next, provider)}</td>
      <td class="row-link"><button data-share="${provider}" aria-label="${shareLabel}" title="${shareLabel}" ${last || next ? '' : 'disabled'}>${icon('share')}<span>${t('分享', 'Share')}</span></button></td>
    </tr>`
    })
    .join('')
  const target = $('#comparison')
  const focus = target.contains(document.activeElement) ? document.activeElement : null
  const focusProvider = focus?.closest('tr')?.dataset.provider
  const focusCol = focus?.closest('th,td')?.cellIndex
  target.innerHTML = body
  if (focusProvider)
    target
      .querySelector(`tr[data-provider="${focusProvider}"]`)
      ?.cells[focusCol]?.querySelector('button')
      ?.focus({ preventScroll: true })
}

// Geometric, fixed-width numerals. Only the paths that change are touched each second.
const numerals = [
  'M33 6 C16 6 7 16 7 33 V67 C7 84 16 94 33 94 S59 84 59 67 V33 C59 16 50 6 33 6Z',
  'M13 24 L37 7 H40 V93',
  'M8 32 C8 15 17 6 34 6 C49 6 58 15 58 29 C58 43 51 49 35 60 L20 70 Q7 80 7 93 H60',
  'M8 29 C8 14 19 6 33 6 C48 6 57 14 57 27 C57 40 48 48 34 48 H27 H34 C50 48 59 55 59 70 C59 86 48 94 33 94 C17 94 7 85 7 71',
  'M49 94 V7 H45 L5 64 V68 H64',
  'M57 7 H13 L9 49 C14 42 23 38 33 38 Q59 38 59 65 Q59 94 33 94 C16 94 7 85 7 72',
  'M57 25 C55 12 46 6 34 6 C16 6 7 17 7 37 V65 C7 83 16 94 33 94 C50 94 59 84 59 66 Q59 39 34 39 C17 39 7 48 7 65',
  'M5 7 H59 V11 L19 94',
  'M33 48 C17 48 9 41 9 27 C9 14 18 6 33 6 C48 6 57 14 57 27 C57 41 49 48 33 48 C16 48 6 56 6 71 C6 86 16 94 33 94 C50 94 60 86 60 71 C60 56 50 48 33 48',
  'M9 75 C11 88 20 94 32 94 C50 94 59 83 59 63 V35 C59 17 50 6 33 6 C16 6 7 16 7 34 Q7 61 32 61 C49 61 59 52 59 35',
]
const rotationDelay = 8000
let upcoming = [],
  selected = 0,
  chosenKey = null,
  countdownHovered = false,
  rotationTimer = null
const secondsOfDay = (time) =>
  format(time, 'long')
    .split(':')
    .reduce((total, value) => total * 60 + Number(value), 0)
function digits(value, days) {
  const root = $('#counter')
  if (root.dataset.value === value && root.dataset.days === String(days)) return
  root.dataset.days = days
  $('#days-left').hidden = !days
  $('#days-left').textContent = days ? days + t(' 天', 'd') : ''
  if (value.length !== root.dataset.value?.length) {
    delete root.dataset.value
    root.innerHTML = value
      .split('')
      .map((d, i) =>
        d === ':'
          ? '<svg viewBox="0 0 24 100"><circle cx="12" cy="34" r="6"/><circle cx="12" cy="72" r="6"/></svg>'
          : `<svg class="${i > value.length - 3 ? 'secs' : ''}" viewBox="0 0 66 100"><path/></svg>`,
      )
      .join('')
  }
  for (let i = 0; i < value.length; i++) {
    if (value[i] !== ':' && value[i] !== root.dataset.value?.[i])
      root.children[i].firstChild.setAttribute('d', numerals[Number(value[i])])
  }
  root.dataset.value = value
  const [h, m, s] = value.split(':')
  root.setAttribute(
    'aria-label',
    t(
      (days ? days + ' 天 ' : '') + h + ' 小时 ' + m + ' 分 ' + s + ' 秒',
      (days ? days + 'd ' : '') + h + 'h ' + m + 'm ' + s + 's',
    ),
  )
}
function eventTitle(e) {
  if (e.kind === 'price') return priceUpdates.name(e)
  if (e.scheduledAt) return names[e.provider] + t(' 额度重置', ' quota reset')
  if (e.daily) return t('MiniMax Code 闲时翻倍', 'MiniMax Code · 2× off-peak')
  if (e.kind === 'card')
    return (
      names[e.provider] +
      (e.excerpt?.includes('ChatGPT Business') ? ' Business' : '') +
      t(' 重置卡', ' reset card')
    )
  if (english && e.provider === 'claude' && e.kind === 'boost' && e.title.includes('2 倍'))
    return 'Claude · Up to 2× usage'
  return localizedTitle(e).replace('限时享受最高 2 倍用量', '限时双倍用量')
}

function schedule() {
  const now = Date.now()
  upcoming = []
  for (const event of data.events) {
    let at, action
    if (event.kind === 'price') {
      const reminder = priceUpdates.nextReminder(event, now)
      if (!reminder) continue
      at = reminder.at
      action = reminder.action
    } else if (event.scheduledAt && !event.resolved) {
      at = Date.parse(event.scheduledAt)
      action = t('计划重置', 'Resets')
    } else if (event.daily && !data.sources.find((s) => s.id === event.sources[0].feed).error) {
      const { start, end, active } = dailyWindow(event, now)
      at = active ? end : start
      action = active ? t('结束', 'Ends') : t('开始', 'Starts')
    } else if (event.end) {
      at = Date.parse(event.end)
      action = event.kind === 'card' ? t('到期', 'Expires') : t('结束', 'Ends')
    }
    if (at > now) upcoming.push({ event, at, action, key: event.provider + '/' + event.key })
  }
  upcoming.sort((a, b) => a.at - b.at)
  selected = upcoming.findIndex((item) => item.key === chosenKey)
  if (selected < 0 || upcoming.length < 2 || !rotationTimer) resetRotation()
  if (selected < 0) {
    selected = 0
    chosenKey = upcoming[0]?.key ?? null
  }
  renderAgenda()
  tick()
}

let agendaMarkup = ''
function renderAgenda() {
  const list = $('#agenda')
  const focus = list.contains(document.activeElement) ? document.activeElement : null
  const key = focus?.closest('.agenda-row')?.dataset.key
  const html =
    upcoming
      .map(({ event, action, at, key }) => {
        const title = eventTitle(event)
        const day = dateLabel(at)
        const when =
          event.estimatedAt && english
            ? `${day} ${clock(at)} · ${action}`
            : t(
                `${day} ${clock(at)} ${action}`,
                `${action} ${['Today', 'Tomorrow'].includes(day) ? day.toLowerCase() : day} at ${clock(at)}`,
              )
        const tag = event.estimatedAt
          ? t('预计', 'Est.')
          : event.daily
            ? t('每日', 'Daily')
            : event.provisional
              ? t('待核实', 'Unverified')
              : ''
        return `<button class="agenda-row${event.kind === 'price' ? ' price' : ''}" data-key="${esc(key)}" data-event="${event.index}"
          aria-haspopup="dialog" aria-label="${t('查看' + esc(title) + '详情，', 'View ' + esc(title) + ' details, ')}${when}${tag ? t('，', ', ') + tag : ''}">
        ${logo(event.provider)}
        <span class="agenda-copy"><strong title="${esc(title)}">${esc(title)}</strong>
        <span class="agenda-when"><time datetime="${new Date(at).toISOString()}" title="${stamp(at)}">${when}</time>${tag ? `<small>${tag}</small>` : ''}</span></span>
      </button>`
      })
      .join('') || `<p class="agenda-empty">${t('暂无已公布时间的活动', 'No events scheduled')}</p>`
  if (html !== agendaMarkup) {
    agendaMarkup = html
    list.innerHTML = html
    // Replacing a hovered row does not always dispatch pointerleave.
    if (countdownHovered) {
      countdownHovered = false
      resetRotation()
    }
    for (const [index, row] of list.querySelectorAll('.agenda-row').entries()) {
      row.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return
        countdownHovered = true
        selectCountdown(index)
        tick()
      })
      row.addEventListener('pointerleave', (event) => {
        if (event.pointerType !== 'mouse') return
        countdownHovered = false
        resetRotation()
      })
    }
    if (key) [...list.children].find((row) => row.dataset.key === key)?.focus({ preventScroll: true })
    if (upcoming.length) revealCountdown(selected)
  }
  showSelection()
}

function showSelection() {
  const item = upcoming[selected]
  const title = $('#count-title')
  if (item?.event.kind === 'price') {
    title.textContent = item.event.estimatedAt
      ? t('距 Gemini 半价结束（预计）', 'Gemini offer ends in (est.)')
      : t('距' + item.action, item.action + ' in')
  } else if (item) {
    const target = item.event.scheduledAt
      ? '计划重置'
      : item.event.kind === 'card'
        ? '重置卡到期'
        : '活动' + item.action
    const suffix = item.event.scheduledAt
      ? 'resets'
      : item.event.kind === 'card'
        ? 'card expires'
        : 'offer ' + item.action.toLowerCase()
    title.textContent = t(
      '距 ' + names[item.event.provider] + ' ' + target,
      names[item.event.provider] + ' ' + suffix + ' in',
    )
  } else {
    title.textContent = t('当前时间', 'Current time')
  }
  const list = $('#agenda')
  list.setAttribute(
    'aria-label',
    t('共 ' + upcoming.length + ' 项活动，按时间排列', 'Upcoming events in chronological order'),
  )
  for (const [index, row] of [...list.querySelectorAll('.agenda-row')].entries()) {
    const active = index === selected
    row.classList.toggle('current', active)
    row.setAttribute('aria-current', String(active))
  }
}

function resetRotation() {
  clearTimeout(rotationTimer)
  rotationTimer = null
  if (countdownHovered || upcoming.length < 2 || document.hidden || view() !== 'home') return
  rotationTimer = setTimeout(() => {
    if (document.hidden || view() !== 'home' || document.querySelector('dialog[open]')) return resetRotation()
    selectCountdown((selected + 1) % upcoming.length)
    tick()
  }, rotationDelay)
}

function selectCountdown(index) {
  if (!upcoming[index]) return
  selected = index
  chosenKey = upcoming[index].key
  resetRotation()
  showSelection()
  if (!countdownHovered) revealCountdown(index)
}

function revealCountdown(index) {
  const list = $('#agenda')
  if (list.scrollHeight <= list.clientHeight) return
  const row = list.children[index]
  const offset = row.getBoundingClientRect().top - list.getBoundingClientRect().top
  if (offset < 0) list.scrollTop += offset
  else if (offset + row.offsetHeight > list.clientHeight)
    list.scrollTop += offset + row.offsetHeight - list.clientHeight
}

function tick() {
  if (document.hidden || view() !== 'home') return
  const now = Date.now()
  // An unselected event can finish, or change from a start to an end, too.
  if (upcoming.length && now >= upcoming[0].at) {
    cards()
    return
  }
  const item = upcoming[selected]
  const remaining = item ? Math.ceil((item.at - now) / 1000) : secondsOfDay(now)
  digits(
    [Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60].map(pad).join(':'),
    Math.floor(remaining / 86400),
  )
  setDial(secondsOfDay(now), item ? secondsOfDay(item.at) : null)
  $('#local').textContent = zoneSelect.selectedOptions[0].text + ' ' + format(now, 'long')
  $('#moment').textContent = !item
    ? ''
    : item.event.estimatedAt
      ? t('预计 ', 'Est. ') + clock(item.at)
      : t(clock(item.at) + ' ' + item.action, item.action + ' ' + clock(item.at))
  $('#moment').hidden = !item
}
setInterval(tick, 1000)

const itemCount = (n) => t(n + ' 条', n + (n === 1 ? ' update' : ' updates'))
function cards() {
  schedule()
  overview()
  const end = new Date(format(Date.now()) + 'T00:00:00Z')
  const dates = Array.from({ length: 30 }, (_, i) =>
    new Date(end.getTime() - (29 - i) * 86400000).toISOString().slice(0, 10),
  )
  const counts = new Map(dates.map((day) => [day, 0]))
  for (const e of data.events) {
    if (!e.at) continue
    const day = format(e.at)
    if (counts.has(day)) counts.set(day, counts.get(day) + 1)
  }
  const max = Math.max(...counts.values(), 1)
  const bars = dates.map((day) => {
    const n = counts.get(day)
    return `<button data-history="${day}" aria-label="${day} · ${itemCount(n)}" ${n ? '' : 'disabled'} data-tip="${day.slice(5).replace('-', '/')} · ${itemCount(n)}"><span style="height:${(100 * n) / max}%"></span></button>`
  })
  $('#history').innerHTML =
    `<div class="histhead"><h3>${t('近 30 天动态', 'Last 30 days')}</h3><a href="#calendar" aria-label="${t('打开活动日历', 'Open calendar')}">${icon('calendar')}</a></div>
    <div class="bars">${bars.join('')}</div><div class="axis"><span>${dates[0].slice(5).replace('-', '/')}</span><span>${t('今天', 'Today')}</span></div>`
}
function row(e) {
  if (e.kind === 'price') return priceUpdates.row(e)
  const feed = e.sources[0].feed
  const title = localizedTitle(e)
    .replace(/ (for )?tomorrow$/, '')
    .replace(/[，,]请各位做好准备$/, '')
    .replace('将在明天进行', '预告将进行')
    .replace('明天还将', '还将')
  const label = { claude: 'Claude Resets', minimax: t('MiniMax 官方', 'MiniMax') }[feed] || sourceName(feed)
  return `<button class="record" data-event="${e.index}" aria-haspopup="dialog">
    <time title="${e.daily ? t('每日开始时间', 'Daily start') : stamp(e.at)}">${e.daily ? clock(dailyWindow(e).start) : clock(e.at)}</time>
    <span class="node" aria-hidden="true"></span>
    <span class="entry"><span class="headline">${esc(title)}</span>
      <span class="metadata">
        <span class="provider">${logo(e.provider)}${names[e.provider]}</span>
        ${badge(e.kind)}
        <span class="sources">${esc(label)}${e.sources.length > 1 ? ' +1' : ''}</span>
      </span>
    </span>
  </button>`
}
function empty(msg) {
  return `<div class="message">${msg}<button class="control" data-reset>${t('清空筛选', 'Clear filters')}</button></div>`
}
function dayTitle(e) {
  if (e.daily) return `<span>${t('每日活动', 'Daily events')}</span>`
  const day = format(e.at)
  const label = dateLabel(e.at)
  const index = new Date(day + 'T00:00:00Z').getUTCDay()
  const week = t('周' + '日一二三四五六'[index], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index])
  const y = day.slice(0, 4) === format(Date.now()).slice(0, 4) ? '' : day.slice(0, 4) + '.'
  const date = y + day.slice(5).replace('-', '.')
  return label === t('今天', 'Today') || label === t('昨天', 'Yesterday')
    ? `<span>${label}</span><small>${date}</small>`
    : `<span>${date}</span><small>${week}</small>`
}
function table(events) {
  // Keep date-only announcements on their calendar day in every zone.
  const ordered = events.filter((e) => !e.daily)
  const days = new Map(ordered.map((e) => [e, format(e.at)]))
  ordered.sort(
    (a, b) =>
      days.get(b).localeCompare(days.get(a)) ||
      (dayOnly(a.at) || dayOnly(b.at) ? 0 : Date.parse(b.at) - Date.parse(a.at)),
  )
  if (reverse) ordered.reverse()
  ordered.push(...events.filter((e) => e.daily))
  const pages = Math.max(1, Math.ceil(ordered.length / limit))
  page = Math.min(page, pages)
  const start = (page - 1) * limit
  let previous = '',
    list = ''
  for (const e of ordered.slice(start, start + limit)) {
    const date = e.daily ? 'daily' : format(e.at)
    if (date !== previous) {
      const sort = previous
        ? ''
        : `<button data-sort title="${t('切换消息时间排序', 'Change sort order')}">${reverse ? t('从早到晚', 'Oldest first') : t('最新优先', 'Newest first')}${icon(reverse ? 'asc' : 'desc')}</button>`
      list += `<div class="divider">${dayTitle(e)}<i></i>${sort}</div>`
      previous = date
    }
    list += row(e)
  }
  return list
    ? `<div class="timeline">${list}
   <div class="pagebar"><span>${t('第 ', '')}${start + 1}–${Math.min(start + limit, ordered.length)}${t(' 条，共 ', ' of ')}${ordered.length}${t(' 条', '')}</span>
    <div><button aria-label="${t('上一页', 'Previous page')}" class="icon" data-page="-1" ${page < 2 ? 'disabled' : ''}>${icon('back')}</button>${page} / ${pages}<button aria-label="${t('下一页', 'Next page')}" class="icon" data-page="1" ${page >= pages ? 'disabled' : ''}>${icon('next')}</button></div></div></div>`
    : empty(t('没有符合条件的活动', 'No matching events'))
}

function calendar(events) {
  events = events.flatMap(priceUpdates.calendarEntries)
  if (!month) month = format(Date.now()).slice(0, 7)
  const [year, m] = month.split('-').map(Number)
  const start = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const groups = new Map()
  for (const e of events) {
    if (!e.at) continue
    const key = format(e.at)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(e)
  }
  let cells = ''
  for (let i = 0; i < Math.ceil((start + days) / 7) * 7; i++) {
    const day = i - start + 1
    if (day < 1 || day > days) {
      cells += '<span></span>'
      continue
    }
    const key = month + '-' + pad(day),
      items = groups.get(key) || []
    const ids = [...new Set(items.map((e) => e.provider))]
    cells += `<button class="calday ${key === format(Date.now()) ? 'today' : ''} ${key === selectedDay ? 'selected' : ''} ${items.some(priceUpdates.isPrice) ? 'has-price' : ''}" data-day="${key}"
      aria-label="${key} · ${itemCount(items.length)}" ${items.length ? '' : 'disabled'}><b>${day}</b>
      <span>${ids.map(logo).join('')}${items.length ? `<small>${t(items.length + ' 条', String(items.length))}</small>` : ''}</span></button>`
  }
  const dates = events.filter((e) => e.at && format(e.at).startsWith(selectedDay || month))
  const monthName = t(
    year + ' 年 ' + m + ' 月',
    new Date(Date.UTC(year, m - 1, 1)).toLocaleString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  )
  const weekdays = t(
    [...'一二三四五六日'].map((s) => '周' + s),
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  )
  return `<section class="panel cal"><div class="date-tools"><h2>${monthName}</h2><div>
  <button class="icon" data-month="-1" aria-label="${t('上个月', 'Previous month')}">${icon('back')}</button><button class="control" data-month="0">${t('本月', 'This month')}</button><button class="icon" data-month="1" aria-label="${t('下个月', 'Next month')}">${icon('next')}</button></div></div>
  <div class="week">${weekdays.map((s) => '<span>' + s + '</span>').join('')}</div><div class="month">${cells}</div></section>
  <div class="date-tools caption"><span>${selectedDay || t('当月', 'Month')} · ${itemCount(dates.length)}${t('消息', '')}</span>${selectedDay ? `<button data-all-days>${t('显示整月', 'Show full month')}</button>` : `<span>${t('优先显示调价生效日和优惠起止日，其余按公告或发现日排列', 'Prices use effective dates and offer windows when known, otherwise announcement or observation dates.')}</span>`}</div>
  ${dates.length ? table(dates) : empty(t('当月没有符合条件的消息', 'No matching updates this month'))}`
}
function sourcePage() {
  const notes = {
    schedules: t(
      '同步有明确时间的直接重置计划。无计划时显示 0 条，不采用概率预测。',
      'Scheduled resets with a confirmed time. No estimates are included.',
    ),
    rss: t(
      '各产品的中文活动、发卡与预告。保留最近 180 天内本机同步过的 RSS 记录。',
      'Chinese-language announcements, offers and reset cards. The local feed retains up to 180 days of updates.',
    ),
    minimax: t(
      '从公开文档搜索接口读取 MiniMax Code 闲时优惠和每日时段。',
      'Daily off-peak hours and offers from the MiniMax Code documentation.',
    ),
    codex: t(
      'Codex 的额外重置和重置卡。部分早期消息可能仍待核实。',
      'Extra Codex resets and reset cards. Some early reports are unverified.',
    ),
    claude: t(
      'Claude 的公开重置、重置卡和限时用量活动。',
      'Quota resets, reset cards and limited-time usage boosts for Claude.',
    ),
    antigravity: t(
      'Antigravity 的 Gemini 等模型额度动态。重置范围以原文为准。',
      'Quota updates for Gemini and other models in Antigravity. Check the announcement for eligibility.',
    ),
    kimi: t(
      'Kimi 和 Kimi Code 订阅额度的全额重置与部分恢复。',
      'Full and partial quota resets for Kimi and Kimi Code subscriptions.',
    ),
    qwen: t(
      '阿里云百炼 Token Plan 个人版的重置及重置权益。未提供具体时刻时只显示日期。',
      'Alibaba Cloud Token Plan Personal resets and benefits. Entries show only the date if no time was provided.',
    ),
    glm: t(
      '智谱 GLM Coding Plan 及 ZCode 的额度重置、重置卡与限时加量。',
      'Resets, reset cards and temporary boosts for GLM Coding Plan and ZCode.',
    ),
    grok: t(
      'Grok、Grok Bot 和 Grok Build 的公开重置与限时福利。仅收录已公告消息。',
      'Announced resets and limited-time offers for Grok, Grok Bot and Grok Build.',
    ),
    musecode: t('Meta Muse Code 的公开额度重置。', 'Publicly announced quota resets for Meta Muse Code.'),
  }
  const minutes = data.interval / 60
  const license = link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')
  const brands = link('./icons/NOTICE.txt', t('各家官方应用或网站', 'official apps and websites'))
  const cadence = data.readOnly
    ? t(
        `计划每 ${minutes} 分钟同步一次，实际时间可能延迟。刷新可查看最新发布的数据。`,
        `Scheduled every ${minutes} minutes. Delays are possible. Refresh to see the latest published data.`,
      )
    : t(`每 ${minutes} 分钟自动同步。`, `Updated every ${minutes} minutes.`)
  return `${modelUpdates.sources()}<h2 class="feed-heading">${t('额度动态', 'Quota updates')}</h2>
    <div class="info">${cadence} ${t('各来源的记录可能重叠，首页已合并相近的同类消息。所有时间均为消息记录时间，实际到账时间以产品为准。', 'Similar reports are grouped together. Times reflect public reports. Check your account for actual availability.')}</div>
    <div class="sourcelist">${data.sources
      .map(
        (s) => `<div class="source-row">
      <div class="symbol">${s.id === 'rss' ? icon('rss') : s.id === 'schedules' ? icon('calendar') : logo(s.id)}</div>
      <div class="source-info"><h3>${link(s.url, esc(sourceName(s.id)) + icon('arrow'))}</h3><p>${notes[s.id]}</p></div>
      <span>${itemCount(s.count)}</span><div class="source-time"><b class="${s.error ? 'bad' : ''}">${s.error ? t('同步失败', 'Sync failed') : t('同步正常', 'Up to date')}</b>
      <span>${s.updated ? t('上次成功 ', 'Last sync ') + stamp(s.updated) : t('暂无缓存', 'No cached data')}</span></div></div>`,
      )
      .join('')}</div>
    <p class="info">${t(`SI Resets 及各产品的 Resets 数据源采用 ${license} 许可。本站对公开数据做了归类、摘要和时区换算，未接入个人账户。供应商图标来自 ${brands}。`, `Data from SI Resets and individual Resets feeds is licensed under ${license}. Model Radar categorizes public announcements, summarizes them and converts times without accessing personal accounts. Product icons are from ${brands}.`)}</p>`
}
function detail(e) {
  if (e.kind === 'price') return priceUpdates.detail(e)
  $('#detail').ariaLabel = t('活动详情', 'Event details')
  let lines = ''
  function add(key, value) {
    if (value) lines += `<div><dt>${key}</dt><dd>${esc(value)}</dd></div>`
  }
  if (dayOnly(e.at)) add(t('公告日期', 'Date'), e.at + t('（未提供具体时刻）', ' (time not specified)'))
  else
    add(
      e.sources[0].feed === 'rss' ? t('收录时间', 'Reported at') : t('消息时间', 'Announced at'),
      e.at ? stamp(e.at) : null,
    )
  if (e.scheduledAt) add(t('计划重置', 'Scheduled for'), stamp(e.scheduledAt))
  if (e.daily) {
    const { start, end } = dailyWindow(e)
    const overnight = format(start) !== format(end)
    add(
      t('每日时段', 'Daily hours'),
      t(
        clock(start) + ' 至 ' + (overnight ? '次日 ' : '') + clock(end),
        clock(start) + ' – ' + clock(end) + (overnight ? ' next day' : ''),
      ),
    )
  }
  if (e.end)
    add(
      t('截止时间', 'Ends'),
      stamp(e.end) + (Date.parse(e.end) < Date.now() ? t('（已结束）', ' (ended)') : ''),
    )
  if (e.resolved)
    add(t('后续进展', 'Update'), t('来源已更新为重置完成', 'The source reports the reset is complete.'))
  if (e.kind === 'preview' && !e.scheduledAt && !e.resolved && e.title.includes('明天'))
    add(
      t('预告说明', 'Timing'),
      t(
        '“明天”沿用原帖时区，具体重置时间待确认。',
        '“Tomorrow” refers to the original post. The exact time is still unconfirmed.',
      ),
    )
  add(t('适用范围', 'Applies to'), localizedScope(e))
  if (!dayOnly(e.at) || e.scheduledAt || e.end) add(t('当前时区', 'Time zone'), zoneLabel())
  if (e.provisional)
    add(t('核验状态', 'Status'), t('第三方初步记录，待进一步核实', 'Unverified third-party report'))
  const sources = e.sources.map((s) =>
    link(
      s.url,
      `<span class="source-link">${esc(sourceName(s.feed))} · ${s.feed === 'rss' ? t('活动记录', 'Event page') : s.feed === 'minimax' ? t('官方规则', 'Offer terms') : t('查看原文', 'Original post')} ${icon('arrow')}</span>`,
    ),
  )
  if (e.terms)
    sources.unshift(
      link(
        e.terms,
        `<span class="source-link">${t('Claude 官方活动条款', 'Official Claude offer terms')} ${icon('arrow')}</span>`,
      ),
    )
  const note = localizedNote(e)
  $('#detailBody').innerHTML =
    `<div class="product">${logo(e.provider)}${names[e.provider]}${badge(e.kind)}</div>
    <h2>${esc(localizedTitle(e))}</h2>${note ? '<p>' + esc(note) + '</p>' : ''}<dl>${lines}</dl>
    ${e.excerpt ? `<blockquote>${esc(e.excerpt)}${e.excerpt.length === 420 ? '…' : ''}</blockquote>` : ''}
    <div class="links">${sources.join('')}</div>
    <p class="hint">${t('公开消息的记录时间不代表个人到账时间。', 'Report times may differ from the reset time in your account.')}</p>`
  const share = document.createElement('button')
  share.className = 'share-entry'
  share.innerHTML = icon('share') + t('分享这条动态', 'Share this update')
  share.onclick = () => openShareCard(e.provider, e)
  $('#detailBody').append(share)
  $('#detail').showModal()
}
function render() {
  if (!data) return
  const tab = view()
  const title = {
    home: t('重置时间', 'Reset times'),
    models: t('模型动态', 'Model updates'),
    compare: t('价格对比', 'Compare prices'),
    calendar: t('活动日历', 'Event calendar'),
    sources: t('数据来源', 'Sources'),
  }[tab]
  if (!$('.variant-return')) {
    document.title = brandName(english) + ' · ' + (tab === 'home' ? t('AI 额度动态', 'AI quota updates') : title)
  }
  $$('nav a').forEach((a) => {
    const current = a.hash === '#' + tab
    a.classList.toggle('active', current)
    if (current) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
  $('main').dataset.page = tab
  const shareAll = $('#share-all')
  shareAll.hidden = location.hash === '#prices'
  shareAll.disabled = tab === 'models' ? !data.models : tab !== 'home'
  shareAll.ariaLabel =
    tab === 'models'
      ? t('分享模型动态总览', 'Share model overview')
      : t('分享全部供应商重置时间', 'Share overview')
  $('h1').textContent = title
  $('#watch').hidden = tab !== 'home'
  $('#history').hidden = tab !== 'home'
  $('#filters').hidden = tab !== 'home' && tab !== 'calendar'
  $('#model-updates').hidden = tab !== 'models'
  $('#rate-catalog').hidden = tab !== 'compare'
  $('.layout').hidden = tab === 'models' || tab === 'compare'
  $('.section-heading h2').textContent =
    tab === 'calendar' ? t('按日期查看', 'Browse by date') : t('最新动态', 'Latest updates')
  $('#total').hidden = tab !== 'home'
  header()
  if (tab === 'models') return modelUpdates.render()
  if (tab === 'compare') return priceCompare.render()
  if (tab === 'home') cards()
  const events = filtered()
  $('#total').textContent = events.length
  $('#content').innerHTML =
    tab === 'home' ? table(events) : tab === 'calendar' ? calendar(events) : sourcePage()
}
async function load(refresh = false) {
  if (busy) return
  busy = true
  $('#refresh').disabled = true
  try {
    const res =
      refresh && data && !data.readOnly
        ? await fetch('./api/refresh', { method: 'POST', headers: { 'X-Refresh': '1' } })
        : await fetch('./api/events.json', { cache: 'no-cache' })
    if (!res.ok) throw Error(res.status)
    const next = await res.json()
    const updated = next.checked !== data?.checked
    if (updated) {
      names = next.providers
      data = next
      data.events.push(...priceUpdates.events(data.models?.prices,data.models?.notices))
      const current = $('#provider').value
      const providers = filterProviders()
      $('#provider').innerHTML = options(t('全部产品', 'All providers'), providers)
      if (Object.hasOwn(providers, current)) $('#provider').value = current
      data.events.forEach((e, index) => (e.index = index))
      render()
    } else {
      header()
      if (view() === 'home') cards()
      if (view() === 'models') modelUpdates.checkDate()
    }
    if (refresh && next.readOnly) {
      const checkedAt = format(Date.now(), 'long')
      notify(
        updated
          ? t('已加载新发布的数据', 'Loaded the latest update')
          : t(`${checkedAt} 已检查，暂无新发布的数据`, `Checked at ${checkedAt}. No newer data published.`),
      )
    } else if (refresh) {
      notify(
        !next.refreshed
          ? t(
              '已显示缓存，距上次同步不足 ' + next.minPause + ' 秒',
              `Using cached data. Last sync was less than ${next.minPause}s ago.`,
            )
          : [...next.sources, ...(next.models?.sources || [])].some((s) => s.error)
            ? t('部分来源同步失败', 'Some sources failed to sync')
            : t('同步完成', 'Updated'),
      )
    }
  } catch (err) {
    $('#notice').hidden = false
    $('#notice').textContent = t(
      '暂时无法获取最新数据，请稍后刷新。',
      'Could not load the latest data. Try refreshing in a moment.',
    )
    if (!data)
      $('#content').innerHTML =
        `<div class="message">${t('暂无数据，请稍后刷新', 'No data yet. Try refreshing in a moment.')}</div>`
    console.error(err)
  } finally {
    busy = false
    $('#refresh').disabled = false
  }
}
function refilter() {
  page = 1
  selectedDay = null
  render()
}
$('#query').oninput = refilter
$('#provider').onchange = refilter
function focusPriceMonth() {
  if (view() === 'calendar' && $('#kind').value === 'price') {
    const first = filtered().flatMap(priceUpdates.calendarEntries).sort(priceUpdates.order)[0]
    if (first) month = format(first.at).slice(0, 7)
  }
}
$('#kind').onchange = () => {
  focusPriceMonth()
  refilter()
}
function openDay(date, kind = '') {
  $('#query').value = $('#provider').value = ''
  $('#kind').value = kind
  selectedDay = date
  month = date.slice(0, 7)
  page = 1
  if (view() === 'calendar') render()
  else location.hash = 'calendar'
}
zoneSelect.onchange = () => {
  if (zoneSelect.value === 'auto') localStorage.removeItem('zone')
  else localStorage.setItem('zone', zoneSelect.value)
  syncZone()
}
$('#refresh').onclick = () => load(true)
window.addEventListener('hashchange', () => {
  page = 1
  if (view() !== 'calendar') selectedDay = null
  else if (!selectedDay) focusPriceMonth()
  render()
  window.scrollTo(0, 0)
})
document.addEventListener('keydown', (e) => {
  const search = $(({ models: '#model-query', compare: '#rate-query' })[view()] || '#query')
  if (
    e.key === '/' &&
    search.getClientRects().length &&
    !document.querySelector('dialog[open]') &&
    e.target !== search
  ) {
    e.preventDefault()
    search.focus()
  }
})
document.addEventListener('click', (e) => {
  const target = e.target.closest('button')
  if (e.target === $('#detail')) {
    const r = e.target.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      e.target.close()
  }
  if (!target || !data) return
  const d = target.dataset
  if (target.id === 'share-all') {
    return view() === 'models' ? modelUpdates.shareOverview() : openShareCard('overview')
  }
  if (d.share) openShareCard(d.share)
  if (d.resets) {
    $('#query').value = ''
    $('#provider').value = d.resets
    $('#kind').value = 'reset'
    reverse = false
    refilter()
    $('#filters').scrollIntoView({ block: 'start' })
  }
  if (d.history) openDay(d.history)
  if ('event' in d) {
    if (target.classList.contains('agenda-row')) {
      selectCountdown(upcoming.findIndex((item) => item.key === d.key))
      tick()
    }
    detail(data.events[Number(d.event)])
  }
  if ('close' in d) $('#detail').close()
  if ('sort' in d) {
    reverse = !reverse
    page = 1
    render()
  }
  if ('reset' in d) {
    $('#query').value = $('#provider').value = $('#kind').value = ''
    month = null
    refilter()
  }
  if (d.page) {
    page += Number(d.page)
    render()
    $('#content').scrollIntoView({ block: 'start' })
  }
  if (d.month) {
    const date = new Date(month + '-01T00:00:00Z')
    date.setUTCMonth(date.getUTCMonth() + Number(d.month))
    month = d.month === '0' ? null : date.toISOString().slice(0, 7)
    refilter()
  }
  if (d.day || 'allDays' in d) {
    selectedDay = d.day === selectedDay ? null : d.day
    page = 1
    render()
    $('.caption').scrollIntoView({ block: 'nearest' })
  }
})
function syncLanguage() {
  const next = preferredLanguage() === 'en'
  if (next === english) return
  // Keep an open preview and its generated image in the same language.
  const open = document.querySelector('dialog[open]')
  if (open) {
    open.addEventListener('close', syncLanguage, { once: true })
    return
  }
  english = next
  applyLanguage()
}
window.addEventListener('popstate', syncLanguage)
window.addEventListener('languagechange', syncLanguage)
window.addEventListener('storage', (e) => {
  if (e.key === 'language' || e.key === null) syncLanguage()
  if (e.key === 'zone' || e.key === null) syncZone()
})
applyLanguage()
load()
setInterval(() => {
  if (!document.hidden) load()
}, 60000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    syncZone()
    load()
  }
})
