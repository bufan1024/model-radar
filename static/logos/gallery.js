const choices = document.getElementById('choices')
const toggle = document.getElementById('language')

function render(language) {
  const en = language === 'en'
  const brand = en ? 'Reset Radar' : '重置了没'
  const title = en ? 'Logo gallery' : '标志方案'
  const labels = en
    ? ['Rewind', 'Radar', 'Double R', 'Orbit', 'Dial', 'Hourglass']
    : ['回拨', '雷达', '双 R', '轨道', '刻度', '沙漏']

  document.documentElement.lang = en ? 'en' : 'zh-CN'
  document.title = `${brand} · ${title}`
  document.querySelector('h1').textContent = brand
  document.getElementById('gallery-title').textContent = title
  toggle.lang = en ? 'zh-CN' : 'en'
  toggle.textContent = en ? '中文' : 'EN'
  toggle.setAttribute('aria-label', en ? '切换到中文' : 'Switch to English')
  document.getElementById('dashboard').textContent = en ? 'Back to dashboard ↗' : '返回看板 ↗'
  document.querySelector('footer').textContent = en
    ? 'Select a logo to preview it on the dashboard. The preview applies only to that link.'
    : '点击任一方案，在首页预览。预览仅在当前链接中生效。'

  choices.setAttribute('aria-label', en ? 'Six logo designs' : '六款标志')
  choices.innerHTML = labels
    .map((name, index) => {
      const id = 'abcdef'[index]
      const url = './logos/' + id + '.svg'
      const label = `${id.toUpperCase()} · ${name}`
      const preview = en ? `Preview ${label} on the dashboard` : `在看板上预览 ${label}`
      const download = en ? `Download ${name} SVG` : `下载 ${name} SVG`
      // Resolve against logos.html before the mask is used in logos/gallery.css.
      const shape = new URL(url, document.baseURI).href
      return `<article style="--shape:url('${shape}')">
        <a class="pick" href="./?logo=${id}" aria-label="${preview}">
          <div class="cap"><span class="letter">${id.toUpperCase()}</span>${name}</div>
          <i class="large glyph" aria-hidden="true"></i>
          <div class="sizes">
            <div class="wordmark"><i class="glyph"></i>${brand}</div>
            <div class="mini" title="${en ? '16 pixels' : '16 像素'}"><i class="glyph"></i></div>
          </div>
        </a>
        <a class="save" href="${url}" download="${brand}-${id}.svg" aria-label="${download}">SVG
          <svg viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v8m-3-3 3 3 3-3M2 10v3.5h12V10"/></svg>
        </a>
      </article>`
    })
    .join('')
}

render(preferredLanguage())
toggle.onclick = () => {
  const language = document.documentElement.lang === 'en' ? 'zh' : 'en'
  saveLanguage(language)
  render(language)
}
window.addEventListener('languagechange', () => render(preferredLanguage()))
window.addEventListener('storage', (event) => {
  if (event.key === 'language' || event.key === null) render(preferredLanguage())
})
