// Orthographic illustration, reprojected only on a time zone change. The lighting
// is artistic and does not represent live sunshine. Credits in earth/NOTICE.txt.
const earth = document.querySelector('#earth')
const space = document.querySelector('#space')
const dial = document.querySelector('#dial')
const TAU = Math.PI * 2

async function texture(name) {
  const image = new Image()
  image.src = './earth/' + name + '.jpg'
  await image.decode()
  const source = document.createElement('canvas')
  const w = (source.width = 3600)
  const h = (source.height = 1800)
  const ctx = source.getContext('2d')
  ctx.drawImage(image, 0, 0, w, h)
  return ctx.getImageData(0, 0, w, h).data
}

function starfield() {
  const g = space.getContext('2d')
  const w = (space.width = 3000),
    h = (space.height = 980)
  let seed = 5627
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let n = 0; n < 1900; n++) {
    const x = random() * w,
      y = random() * h
    const r = 0.38 + random() ** 5 * 1.65
    g.fillStyle = 'rgba(207,225,255,' + (0.11 + random() ** 3 * 0.67) + ')'
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.fill()
    if (r > 1.94) {
      const aura = g.createRadialGradient(x, y, 0, x, y, 10)
      aura.addColorStop(0, '#a2caff67')
      aura.addColorStop(1, '#a2caff00')
      g.fillStyle = aura
      g.fillRect(x - 10, y - 10, 20, 20)
    }
  }
}

const maps = Promise.all([texture('night'), texture('day')])
async function renderPlanet(zone) {
  const [night, day] = await maps
  const w = (earth.width = 2000),
    h = (earth.height = 960)
  const ctx = earth.getContext('2d')
  const frame = ctx.createImageData(w, h),
    pixels = frame.data
  // Keep the selected region near the center of the visible hemisphere.
  const spin = 0.29,
    c = Math.cos(spin),
    s = Math.sin(spin)
  const longitude = { 'Asia/Shanghai': 117, 'America/Los_Angeles': -124, UTC: -9 }
  // Other zones follow the device, with 15 degrees of longitude per hour.
  const lon = (longitude[zone] ?? -new Date().getTimezoneOffset() / 4) / 360
  for (let j = 0; j < h; j++) {
    const y = (1180 - j) / 996
    for (let i = 0; i < w; i++) {
      const x = (i - 1000) / 996,
        rr = x * x + y * y
      const d = 1 - Math.sqrt(rr)
      if (d < -0.18) continue
      const index = (j * w + i) * 4
      const east = x * c + y * s,
        north = y * c - x * s
      const sun = Math.exp(-((x + 0.48) ** 2 + (y - 0.88) ** 2) * 6)
      const glint = Math.exp(-((x + 0.48) ** 2 + (y - 0.88) ** 2) * 550)
      const rim = Math.exp(-Math.abs(d) * 310)
      const haze = Math.exp(-Math.abs(d) * (d < 0 ? 46 : 16))
      const halo = Math.exp(-Math.abs(d) * 14)
      const light = (0.24 + sun * 1.02) * (haze * 0.64 + halo * 0.15 + rim * 0.88)
      const flare = glint * 135 + sun ** 6 * haze * 52
      let r = light * 64 + flare,
        g = light * 153 + flare,
        b = light * 260 + flare
      if (d >= 0) {
        const z = Math.sqrt(1 - rr)
        const u = 0.5 + lon + Math.atan2(east, z) / TAU
        const v = 0.5 - Math.asin(north) / Math.PI
        const tex = 4 * (Math.floor(v * 1800) * 3600 + Math.floor((u - Math.floor(u)) * 3600))
        const terrain = (day[tex] * 0.36 + day[tex + 1] * 0.54 + day[tex + 2] * 0.1) / 255
        const water = Math.min(1, Math.max(0, (day[tex + 2] - day[tex] - 10) / 54))
        const cities = Math.max(0, night[tex] * 0.61 + night[tex + 1] * 0.39 - 9)
        const land = Math.max(0, terrain - 0.038) * (1 - 0.82 * water)
        const diffuse = (0.5 + sun * 1.2) * Math.exp(-d * 4.4)
        const cityLight = cities * (0.55 + Math.pow(cities / 210, 0.45) * 0.6) * Math.min(1, d * 38)
        const cloud = land * (0.58 + diffuse * 1.35)
        r += 3 + cloud * 54 + diffuse * 2 + cityLight * 1.32
        g += 6 + cloud * 85 + diffuse * 12 + cityLight * 0.95
        b += 10 + cloud * 112 + diffuse * 29 + cityLight * 0.54
      }
      pixels[index] = r + 5
      pixels[index + 1] = g + 7
      pixels[index + 2] = b + 10
      pixels[index + 3] = d >= 0 ? 255 : Math.min(255, 255 * (1 + d / 0.18))
    }
  }
  ctx.putImageData(frame, 0, 0)
  earth.classList.add('ready')
}

function dialPoint(hours, radius) {
  const a = ((hours - 12) / 12) * Math.PI * 0.315
  return [500 + Math.sin(a) * radius, 590 - Math.cos(a) * radius].map((n) => n.toFixed(2))
}
function dialArc(start, end, r) {
  return 'M' + dialPoint(start, r) + ' A' + r + ' ' + r + ' 0 0 1 ' + dialPoint(end, r)
}
function drawDial() {
  let ticks = ''
  for (let i = 0; i <= 144; i++) {
    const t = i / 6
    const length = i % 18 === 0 ? 17 : i % 6 === 0 ? 11 : 5
    ticks += `<path d="M${dialPoint(t, 527)}L${dialPoint(t, 527 + length)}" stroke-width="${i % 6 === 0 ? 1.5 : 1}" opacity="${i % 6 === 0 ? 0.85 : 0.45}"/>`
    if (i % 18 === 0) {
      const [x, y] = dialPoint(t, 565)
      ticks += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${String(t).padStart(2, '0')}</text>`
    }
  }
  dial.innerHTML = `<g fill="none" stroke="#bdc5d4">${ticks}</g>
    <path d="${dialArc(0, 24, 518)}" fill="none" stroke="#a2bfd782"/>
    <path id="elapsed" fill="none" stroke="#cefc65" stroke-width="2"/>
    <g id="hand"><circle r="16" fill="#d2ff6930"/><circle r="7" fill="#d2ff69" stroke="#10160d" stroke-width="2"/></g>
    <g id="target"><path d="M0 0L-7 -11H7Z" fill="white"/></g>`
}
function setDial(now, target) {
  const h = now / 3600
  dial.querySelector('#elapsed').setAttribute('d', dialArc(0, h, 518))
  dial.querySelector('#hand').setAttribute('transform', 'translate(' + dialPoint(h, 518) + ')')
  const pointer = dial.querySelector('#target')
  pointer.style.display = target == null ? 'none' : ''
  if (target != null) {
    const t = target / 3600
    pointer.setAttribute('transform', 'translate(' + dialPoint(t, 526) + ') rotate(' + (t - 12) * 4.725 + ')')
  }
}
starfield()
drawDial()
function positionPlanet(zone) {
  renderPlanet(zone).catch(() => earth.classList.add('unavailable'))
}
