function brandName(english) {
  return english ? 'Model Radar' : '模型雷达'
}

// A link can specify a language for this page. Only the switch saves a preference.
function preferredLanguage() {
  const linked = new URLSearchParams(location.search).get('lang')
  if (linked === 'zh' || linked === 'en') return linked

  const saved = localStorage.getItem('language')
  if (saved === 'zh' || saved === 'en') return saved

  const locales = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const locale of locales) {
    const code = locale?.toLowerCase().split('-')[0]
    if (code === 'zh' || code === 'en') return code
  }
  return 'en'
}

function saveLanguage(lang) {
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', lang)
    history.replaceState(history.state, '', url)
  }
  localStorage.setItem('language', lang)
}
