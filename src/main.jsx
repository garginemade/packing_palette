import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './palette.css'

const today = new Date().toISOString().slice(0, 10)
const initialTrip = {
  location: 'Hoedspruit, South Africa', city: 'Hoedspruit', country: 'South Africa', latitude: -24.351, longitude: 30.954, timezone: 'Africa/Johannesburg',
  start: '2025-07-16', end: '2025-07-31', activities: ['Game drives', 'Bush walks', 'Evening dinners'],
}

const activityOptions = ['Game drives', 'Bush walks', 'Evening dinners', 'Beach time', 'City exploring', 'Hiking']
const fallbackPalette = ['#C8A36C', '#69724C', '#9C5B42', '#1F2D32']
const colorNames = [{ n: 'Sandstone', h: '#c2a87d' }, { n: 'Sage', h: '#8a9a7b' }, { n: 'Terracotta', h: '#b5644a' }, { n: 'Indigo', h: '#3d4a6b' }, { n: 'Dusk', h: '#7a6b8a' }, { n: 'Lichen', h: '#a3b09a' }, { n: 'Ochre', h: '#c49a4a' }, { n: 'Charcoal', h: '#3a3a3a' }, { n: 'Blush', h: '#c49a8a' }, { n: 'Moss', h: '#5a6a4a' }, { n: 'Clay', h: '#a07050' }, { n: 'Fog', h: '#b0b0aa' }, { n: 'Amber', h: '#c49040' }, { n: 'Slate', h: '#6a7080' }, { n: 'Ivory', h: '#e8e0d0' }, { n: 'Cedar', h: '#6a4a3a' }, { n: 'Mist', h: '#c0c8d0' }, { n: 'Rust', h: '#a05030' }, { n: 'Thistle', h: '#9080a0' }, { n: 'Pebble', h: '#a0a090' }, { n: 'Copper', h: '#b07040' }, { n: 'Fern', h: '#608050' }, { n: 'Dune', h: '#c0b090' }, { n: 'Ink', h: '#2a2a3a' }, { n: 'Bloom', h: '#b07080' }, { n: 'Stone', h: '#8a8a80' }, { n: 'Wheat', h: '#d0b880' }, { n: 'Pine', h: '#3a5a3a' }, { n: 'Canyon', h: '#a06040' }, { n: 'Driftwood', h: '#908070' }, { n: 'Marble', h: '#d0d0c8' }, { n: 'Plum', h: '#6a3a5a' }, { n: 'Wren', h: '#8a7060' }, { n: 'Flint', h: '#5a5a60' }, { n: 'Bay', h: '#5a8090' }, { n: 'Sumac', h: '#a06050' }]

function formatDate(value) {
  if (!value) return 'Select date'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`))
}
function dayCount(start, end) { return start && end ? Math.max(1, Math.round((new Date(`${end}T12:00:00`) - new Date(`${start}T12:00:00`)) / 86400000) + 1) : 0 }
function weatherDetail(code) { if (code === 0) return { icon: '☀', label: 'Clear', condition: 'clear' }; if (code <= 2) return { icon: '◒', label: 'Partly Cloudy', condition: 'partly-cloudy' }; if (code <= 3) return { icon: '☁', label: 'Overcast', condition: 'cloudy' }; if (code <= 48) return { icon: '☁', label: 'Foggy', condition: 'cloudy' }; if (code <= 57) return { icon: '☂', label: 'Drizzle', condition: 'rain' }; if (code <= 67) return { icon: '☂', label: 'Rain', condition: 'rain' }; if (code <= 77) return { icon: '❄', label: 'Snow', condition: 'snow' }; if (code <= 82) return { icon: '☂', label: 'Showers', condition: 'rain' }; if (code <= 86) return { icon: '❄', label: 'Snow Showers', condition: 'snow' }; return { icon: '⛈', label: 'Thunderstorm', condition: 'storm' } }
function textOnColor(hex) { const [r, g, b] = hex.match(/\w\w/g)?.map(value => parseInt(value, 16)) || [0, 0, 0]; return r * 299 + g * 587 + b * 114 > 156000 ? '#2c2d27' : '#f7f3e9' }
function nearestColorName(hex) { const match = hex.match(/\w\w/g); if (!match) return 'Custom'; const [r, g, b] = match.map(v => parseInt(v, 16)); let best = colorNames[0], bestD = Infinity; for (const c of colorNames) { const [cr, cg, cb] = c.h.match(/\w\w/g).map(v => parseInt(v, 16)); const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2; if (d < bestD) { bestD = d; best = c } } return best.n }
function getCachedImages(city) { try { return JSON.parse(localStorage.getItem(`pp:img:${city}`)) || null } catch { return null } }
function setCachedImages(city, data) { try { localStorage.setItem(`pp:img:${city}`, JSON.stringify(data)) } catch {} }
function describeWeather(weather) {
  if (!weather) return 'Weather will appear after you create a plan.'
  const { high, low, rainDays } = weather
  const range = `Expect highs near ${Math.round(high)}°C and lows around ${Math.round(low)}°C.`
  if (low < 10) return `${range} Pack warm layers for crisp mornings and evenings${rainDays ? ', plus a rain shell' : ''}.`
  if (high > 28) return `${range} Light, breathable clothes and sun protection will be most useful${rainDays ? ', with a packable rain layer' : ''}.`
  return `${range} Comfortable layers will cover the changing conditions${rainDays ? ', and bring a light rain layer' : ''}.`
}

function getCheckedKey(trip) { return `pp:ck:${trip.city}:${trip.start}:${trip.end}` }
function loadChecked(key) { try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} } }
function saveChecked(key, checked) { try { localStorage.setItem(key, JSON.stringify(checked)) } catch {} }

function getHighlights(liveWeather) {
  const days = liveWeather?.daily || []
  if (!days.length) return []
  const rainCount = days.filter(d => d.precipProb > 50).length
  const maxTemp = Math.max(...days.map(d => d.high))
  const highlights = []
  if (rainCount >= 2) { highlights.push('Packable rain jacket') }
  if (maxTemp > 30) { highlights.push('SPF sunscreen'); highlights.push('Wide-brim hat') }
  return highlights
}

function getOutfitQuery(city, activities, weather) {
  const act = activities?.[0] || ''
  const hot = weather?.high > 28, cold = weather?.low < 10, wet = weather?.rainDays > 1
  const season = hot ? 'summer' : cold ? 'winter' : wet ? 'rainy' : 'spring'
  const climateWord = hot ? 'hot weather' : cold ? 'cold weather' : wet ? 'rainy day' : 'mild weather'
  const cityClean = city?.split(',')[0]?.trim() || ''
  const actWord = { 'Game drives': 'safari', 'Bush walks': 'hiking', 'Evening dinners': 'evening', 'Beach time': 'beach', 'City exploring': 'city', 'Hiking': 'hiking' }[act] || 'travel'
  const primary = cityClean ? [
    `${cityClean} ${actWord} outfit person wearing`,
    `${cityClean} fashion portrait people clothing`,
    `${cityClean} street style person outfit`,
  ] : []
  const fallback1 = [
    `${season} outfit street style people wearing`,
    `${season} fashion portrait person clothing`,
    `${actWord} outfit person wearing street style`,
  ]
  const fallback2 = [
    `${climateWord} outfit person street style`,
    `${season} clothing fashion portrait people`,
  ]
  const fallback3 = ['outfit person wearing street style fashion', 'travel fashion people clothing portrait']
  return { primary, fallback1, fallback2, fallback3 }
}

const BANNED_TAGS = new Set(['building', 'architecture', 'skyline', 'landscape', 'cityscape', 'aerial', 'drone', 'panorama', 'monument', 'bridge', 'interior', 'room', 'food', 'nature', 'mountain', 'ocean', 'forest', 'desert', 'road', 'car', 'night sky', 'sunset', 'sunrise'])
const PERSON_WORDS = ['person', 'man', 'woman', 'people', 'wearing', 'outfit', 'fashion', 'clothing', 'dress', 'jacket', 'coat', 'shirt', 'pants', 'style', 'model', 'portrait', 'girl', 'boy', 'walk', 'smile', 'pose', 'candid', 'street style', 'look']
const BANNED_WORDS = ['building', 'architecture', 'skyline', 'landscape', 'cityscape', 'aerial', 'drone', 'panorama', 'monument', 'bridge', 'interior', 'room', 'food', 'mountain', 'ocean', 'forest', 'desert', 'highway', 'car', 'sunset', 'sunrise', 'skyline', 'tower', 'church', 'mosque', 'temple', 'palace', 'castle', 'ruins']

function isPersonPhoto(photo) {
  const tagTitles = (photo.tags || []).map(t => typeof t === 'string' ? t : t.title || '').join(' ')
  const text = `${photo.alt || ''} ${photo.description || ''} ${tagTitles}`.toLowerCase()
  const hasPerson = PERSON_WORDS.some(w => text.includes(w))
  const hasBanned = BANNED_WORDS.some(w => text.includes(w)) || (photo.tags || []).some(t => { const title = (typeof t === 'string' ? t : t.title || '').toLowerCase(); return BANNED_TAGS.has(title) })
  if (hasBanned && !hasPerson) return false
  if (hasPerson) return true
  return text.length > 10
}

async function fetchOutfitBatch(query, perPage = 20) {
  const key = import.meta.env.VITE_UNSPLASH_ACCESS_KEY
  if (!key || !query) return []
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${perPage}&orientation=portrait&content_filter=high`
  console.log(`[outfit] URL: ${url}`)
  try {
    const res = await fetch(url, { headers: { Authorization: `Client-ID ${key}` } })
    if (!res.ok) { console.log(`[outfit] "${query}" → HTTP ${res.status}`); return [] }
    const data = await res.json()
    const raw = data.results || []
    const filtered = raw.filter(isPersonPhoto)
    console.log(`[outfit] "${query}" → ${raw.length} raw, ${filtered.length} after person-filter`)
    if (filtered.length) console.log(`[outfit]   sample alts:`, filtered.slice(0, 3).map(p => p.alt_description))
    return filtered.map(p => ({ url: p.urls.regular, alt: p.alt_description || 'Outfit inspiration', author: p.user?.name || '', id: p.id, description: p.description || '', tags: p.tags?.map(t => t.title) || [] }))
  } catch (e) { console.log(`[outfit] "${query}" → error:`, e.message); return [] }
}

function dedupeById(items) {
  const seen = new Set(); return items.filter(p => { if (seen.has(p.id)) return false; seen.add(p.id); return true })
}

async function getOutfitImages(queries) {
  if (!queries || !queries.primary) return []
  const MIN = 4
  const run = async (queryList) => {
    const batches = await Promise.all(queryList.map(q => fetchOutfitBatch(q)))
    return dedupeById(batches.flat())
  }
  console.log('[outfit] Primary queries:', queries.primary)
  let results = await run(queries.primary)
  console.log(`[outfit] Primary → ${results.length} deduped`)
  if (results.length >= MIN) return results.slice(0, 8)
  console.log('[outfit] Fallback1 queries:', queries.fallback1)
  results = dedupeById([...results, ...await run(queries.fallback1)])
  console.log(`[outfit] After fallback1 → ${results.length} deduped`)
  if (results.length >= MIN) return results.slice(0, 8)
  console.log('[outfit] Fallback2 queries:', queries.fallback2)
  results = dedupeById([...results, ...await run(queries.fallback2)])
  console.log(`[outfit] After fallback2 → ${results.length} deduped`)
  if (results.length >= MIN) return results.slice(0, 8)
  console.log('[outfit] Fallback3 queries:', queries.fallback3)
  results = dedupeById([...results, ...await run(queries.fallback3)])
  console.log(`[outfit] After fallback3 → ${results.length} deduped`)
  return results.slice(0, 8)
}

function makePackingList(days, activities, weather) {
  const warm = weather?.low < 12, wet = weather?.rainDays > 0, hot = weather?.high > 27
  const clothes = [
    ['T-shirts or breathable tops', String(Math.min(7, Math.max(3, Math.ceil(days / 3))))],
    ['Long-sleeve layers', String(warm ? Math.min(4, Math.max(2, Math.ceil(days / 5))) : 1)],
    ['Trousers or versatile bottoms', String(Math.min(3, Math.max(2, Math.ceil(days / 6))))],
    ['Underwear', String(Math.min(10, Math.max(5, Math.ceil(days / 2))))], ['Socks', `${Math.min(8, Math.max(4, Math.ceil(days / 2)))} pairs`], ['Sleepwear', '2 sets'],
  ]
  if (warm) clothes.splice(2, 0, ['Warm fleece or sweater', '1–2'])
  if (hot) clothes.push(['Lightweight shorts', '1–2'])
  if (wet) clothes.push(['Packable rain jacket', '1'])
  const gear = [['Daypack', '1'], ['Sunglasses', '1'], ['Reusable water bottle', '1'], ['Universal adaptor', '1'], ['Power bank', '1']]
  const footwear = [['Comfortable walking shoes', '1 pair'], ['Camp or casual shoes', '1 pair']]
  if (activities.includes('Game drives')) gear.unshift(['Binoculars', '1'], ['Wide-brim hat', '1'], ['Headlamp', '1'])
  if (activities.includes('Bush walks') || activities.includes('Hiking')) { footwear.unshift(['Broken-in trail shoes', '1 pair']); gear.push(['Small first-aid kit', '1']) }
  if (activities.includes('Beach time')) gear.push(['Swimsuit', '1–2'], ['Quick-dry towel', '1'])
  if (activities.includes('City exploring')) gear.push(['Cross-body day bag', '1'])
  if (activities.includes('Evening dinners')) clothes.push(['Smart-casual dinner outfit', '1'], ['Dressier shoes', '1 pair'])
  return [
    { category: 'Clothes', icon: '◐', items: clothes }, { category: 'Footwear', icon: '◒', items: footwear },
    { category: 'Gear & essentials', icon: '✦', items: gear },
    { category: 'Toiletries', icon: '◌', items: [['SPF sunscreen', '1'], ['Insect repellent', '1'], ['Personal medications', `${days} days`], ['Basic toiletries', '1 kit']] },
  ]
}

function dist3(a, b) { return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) }
async function getPalette(url) {
  return new Promise(resolve => {
    const image = new Image(); image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas'); const size = 100; canvas.width = size; canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0, size, size)
        const data = ctx.getImageData(0, 0, size, size).data; const pixels = []
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b] = [data[i], data[i + 1], data[i + 2]]; const max = Math.max(r, g, b), min = Math.min(r, g, b)
          if (max - min < 18 || max < 40 || min > 230) continue; pixels.push([r, g, b])
        }
        if (pixels.length < 8) { resolve(fallbackPalette); return }
        const K = 8, maxIter = 12; let centroids = pixels.slice(0, K).map(p => [...p])
        for (let iter = 0; iter < maxIter; iter++) {
          const sums = Array.from({ length: K }, () => [0, 0, 0, 0])
          for (const px of pixels) { let best = 0, bestD = Infinity; for (let c = 0; c < K; c++) { const d = dist3(px, centroids[c]); if (d < bestD) { bestD = d; best = c } }; sums[best][0] += px[0]; sums[best][1] += px[1]; sums[best][2] += px[2]; sums[best][3]++ }
          for (let c = 0; c < K; c++) { if (sums[c][3] > 0) centroids[c] = [Math.round(sums[c][0] / sums[c][3]), Math.round(sums[c][1] / sums[c][3]), Math.round(sums[c][2] / sums[c][3])] }
        }
        const counted = centroids.map((c, i) => ({ c, count: pixels.filter(px => { let best = 0, bestD = Infinity; for (let j = 0; j < K; j++) { const d = dist3(px, centroids[j]); if (d < bestD) { bestD = d; best = j } }; return best === i }).length })).filter(x => x.count > 0).sort((a, b) => b.count - a.count)
        const hex = c => '#' + c.map(n => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0')).join('')
        const picked = [counted[0]?.c]; for (const cand of counted.slice(1)) { if (picked.length >= 4) break; if (picked.every(p => dist3(p, cand.c) >= 55)) picked.push(cand.c) }
        while (picked.length < 4 && counted[picked.length]) picked.push(counted[picked.length].c)
        resolve(picked.length === 4 ? picked.map(hex) : fallbackPalette)
      } catch { resolve(fallbackPalette) }
    }
    image.onerror = () => resolve(fallbackPalette); image.src = url
  })
}

const colorApiCache = {}
async function getColorName(hex) {
  const h = hex.replace('#', '').toUpperCase()
  if (h in colorApiCache) return colorApiCache[h]
  try {
    const res = await fetch(`https://www.thecolorapi.com/id?hex=${h}`, { signal: AbortSignal.timeout(4000) })
    if (!res.ok) throw new Error()
    const data = await res.json(); const name = data?.name?.value || null
    colorApiCache[h] = name; return name
  } catch { colorApiCache[h] = null; return null }
}

async function getDestinationImages(location) {
  const accessKey = import.meta.env.VITE_UNSPLASH_ACCESS_KEY
  const city = location.split(',')[0].trim()
  const country = location.split(',').at(-1)?.trim() || ''
  const cached = getCachedImages(city)
  if (cached) return cached
  if (accessKey) {
    try {
      const response = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(`${city} ${country} travel landmarks`)}&per_page=3&orientation=landscape`, { headers: { Authorization: `Client-ID ${accessKey}` } })
      if (response.ok) {
        const photos = (await response.json()).results?.slice(0, 3) || []
        if (photos.length >= 1) {
          const images = await Promise.all(photos.map(async photo => ({ url: photo.urls.regular, alt: photo.alt_description || `${city} travel photo`, colors: await getPalette(photo.urls.regular) })))
          setCachedImages(city, images)
          return images
        }
      }
    } catch {}
  }
  return []
}

async function getWeather(trip) {
  const todayDate = new Date(today + 'T12:00:00')
  const startDate = new Date(trip.start + 'T12:00:00')
  const endDate = new Date(trip.end + 'T12:00:00')
  const endLimit = new Date(todayDate); endLimit.setDate(endLimit.getDate() + 16)

  const fetchArchive = async (rangeStart, rangeEnd) => {
    const yearStart = new Date(rangeStart); yearStart.setFullYear(yearStart.getFullYear() - 1)
    const yearEnd = new Date(rangeEnd); yearEnd.setFullYear(yearEnd.getFullYear() - 1)
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${trip.latitude}&longitude=${trip.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=${encodeURIComponent(trip.timezone || 'auto')}&start_date=${yearStart.toISOString().slice(0, 10)}&end_date=${yearEnd.toISOString().slice(0, 10)}`
    const res = await fetch(url); if (!res.ok) return []
    const data = (await res.json()).daily; if (!data?.time?.length) return []
    return data.time.map((date, i) => {
      const archiveDate = new Date(date + 'T12:00:00'); archiveDate.setFullYear(archiveDate.getFullYear() + 1)
      const realDate = archiveDate.toISOString().slice(0, 10)
      return { date: realDate, high: data.temperature_2m_max[i], low: data.temperature_2m_min[i], code: data.weather_code[i], isArchive: true, precipProb: data.precipitation_sum[i] > 0.2 ? 60 : 10 }
    }).filter(d => d.date >= trip.start && d.date <= trip.end)
  }

  const fetchForecast = async (rangeStart, rangeEnd) => {
    const forecastEnd = rangeEnd > endLimit ? endLimit : rangeEnd
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${trip.latitude}&longitude=${trip.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=${encodeURIComponent(trip.timezone || 'auto')}&start_date=${rangeStart.toISOString().slice(0, 10)}&end_date=${forecastEnd.toISOString().slice(0, 10)}`
    const res = await fetch(url); if (!res.ok) return []
    const data = (await res.json()).daily; if (!data?.time?.length) return []
    return data.time.map((date, i) => ({ date, high: data.temperature_2m_max[i], low: data.temperature_2m_min[i], code: data.weather_code[i], isForecast: true, precipProb: data.precipitation_probability_max[i] })).filter(d => d.date >= trip.start && d.date <= trip.end)
  }

  const pastEnd = endDate < todayDate ? endDate : todayDate
  const futureStart = new Date(todayDate); futureStart.setDate(futureStart.getDate() + 1)

  let archiveDays = [], forecastDays = []
  const promises = []
  if (startDate <= todayDate) promises.push(fetchArchive(startDate, pastEnd).then(d => { archiveDays = d }))
  if (endDate >= futureStart) promises.push(fetchForecast(futureStart, endDate).then(d => { forecastDays = d }))
  if (!promises.length) promises.push(fetchForecast(startDate, endDate).then(d => { forecastDays = d }))
  await Promise.all(promises)

  const allDays = [...archiveDays, ...forecastDays].sort((a, b) => a.date.localeCompare(b.date))
  const filtered = allDays.filter((d, i, arr) => arr.findIndex(x => x.date === d.date) === i)
  if (!filtered.length) throw new Error('No weather data available for these dates.')
  const highs = filtered.map(d => d.high), lows = filtered.map(d => d.low)
  const rainDays = filtered.filter(d => d.precipProb > 45).length
  const hasArchive = filtered.some(d => d.isArchive), hasForecast = filtered.some(d => d.isForecast)
  const source = hasArchive && hasForecast ? 'Mixed forecast + historical' : hasArchive ? 'Historical averages' : 'Live forecast'
  return { days: filtered, high: Math.max(...highs), low: Math.min(...lows), rainDays, source }
}

async function getLiveWeather(lat, lon, trip) {
  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`
  const forecastRes = await fetch(forecastUrl); if (!forecastRes.ok) throw new Error('Live weather failed')
  const forecastData = await forecastRes.json()
  const forecastDays = forecastData.daily.time.map((date, i) => ({ date, high: forecastData.daily.temperature_2m_max[i], low: forecastData.daily.temperature_2m_min[i], precipProb: forecastData.daily.precipitation_probability_max[i], ...weatherDetail(forecastData.daily.weather_code[i]), source: 'forecast' }))
  let allDays = [...forecastDays]

  if (trip?.start && trip?.end) {
    const forecastLimit = forecastDays.length ? forecastDays[forecastDays.length - 1].date : today
    if (trip.end > forecastLimit) {
      const archiveStartDate = new Date(forecastLimit + 'T12:00:00'); archiveStartDate.setDate(archiveStartDate.getDate() + 1)
      const archiveEndDate = new Date(trip.end + 'T12:00:00')
      const yearStart = new Date(archiveStartDate); yearStart.setFullYear(yearStart.getFullYear() - 1)
      const yearEnd = new Date(archiveEndDate); yearEnd.setFullYear(yearEnd.getFullYear() - 1)
      try {
        const archiveUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&start_date=${yearStart.toISOString().slice(0, 10)}&end_date=${yearEnd.toISOString().slice(0, 10)}`
        const archiveRes = await fetch(archiveUrl)
        if (archiveRes.ok) {
          const archiveData = (await archiveRes.json()).daily
          archiveData.time.forEach((date, i) => {
            const archiveDate = new Date(date + 'T12:00:00'); archiveDate.setFullYear(archiveDate.getFullYear() + 1)
            const realDate = archiveDate.toISOString().slice(0, 10)
            if (realDate >= trip.start && realDate <= trip.end && !allDays.find(d => d.date === realDate)) {
              allDays.push({ date: realDate, high: archiveData.temperature_2m_max[i], low: archiveData.temperature_2m_min[i], precipProb: archiveData.precipitation_sum[i] > 0.2 ? 60 : 15, ...weatherDetail(archiveData.weather_code[i]), source: 'archive', isArchive: true })
            }
          })
        }
      } catch {}
    }
  }

  allDays.sort((a, b) => a.date.localeCompare(b.date))
  const filteredDays = allDays.filter(d => d.date >= trip.start && d.date <= trip.end)
  return {
    current: { temperature: forecastData.current.temperature_2m, feelsLike: forecastData.current.apparent_temperature, humidity: forecastData.current.relative_humidity_2m, precipitation: forecastData.current.precipitation, windSpeed: forecastData.current.wind_speed_10m, ...weatherDetail(forecastData.current.weather_code) },
    daily: filteredDays.length ? filteredDays : forecastDays.slice(0, 7)
  }
}

function App() {
  const [trip, setTrip] = useState(initialTrip), [query, setQuery] = useState(initialTrip.location), [suggestions, setSuggestions] = useState([]), [locationError, setLocationError] = useState('')
  const [planned, setPlanned] = useState(true), [weather, setWeather] = useState(null), [liveWeather, setLiveWeather] = useState(null), [images, setImages] = useState([]), [loading, setLoading] = useState(false), [error, setError] = useState('')
  const [checked, setChecked] = useState({}), [open, setOpen] = useState({ Clothes: true, Footwear: true, 'Gear & essentials': true, Toiletries: true }), [carouselIndex, setCarouselIndex] = useState(0)
  const [outfitImages, setOutfitImages] = useState([]), [outfitLoading, setOutfitLoading] = useState(false), [outfitOpen, setOutfitOpen] = useState(false)
  const [paletteNames, setPaletteNames] = useState({})
  const days = dayCount(trip.start, trip.end), packingList = useMemo(() => makePackingList(days, trip.activities, weather), [days, trip.activities, weather])
  const totalItems = packingList.reduce((sum, section) => sum + section.items.length, 0), packedCount = Object.values(checked).filter(Boolean).length
  const change = (key, value) => setTrip(current => ({ ...current, [key]: value }))
  const handleActivity = activity => setTrip(current => ({ ...current, activities: current.activities.includes(activity) ? current.activities.filter(a => a !== activity) : [...current.activities, activity] }))

  const intervalRef = useRef(null)
  const startInterval = () => { if (intervalRef.current) clearInterval(intervalRef.current); if (images.length > 1) intervalRef.current = setInterval(() => setCarouselIndex(i => (i + 1) % images.length), 5000) }
  useEffect(() => { startInterval(); return () => { if (intervalRef.current) clearInterval(intervalRef.current) } }, [images.length])
  useEffect(() => { setCarouselIndex(0) }, [images])
  const prevImage = () => { setCarouselIndex(i => (i - 1 + images.length) % images.length); startInterval() }
  const nextImage = () => { setCarouselIndex(i => (i + 1) % images.length); startInterval() }

  const handleCheck = id => setChecked(current => { const next = { ...current, [id]: !current[id] }; saveChecked(checkedKey, next); return next })
  const clearChecked = () => { setChecked({}); saveChecked(checkedKey, {}) }
  const toggleOutfit = () => {
    if (!outfitOpen && !outfitImages.length && !outfitLoading) {
      const queries = getOutfitQuery(trip.city, trip.activities, weather)
      if (queries.primary.length) { setOutfitLoading(true); getOutfitImages(queries).then(imgs => { setOutfitImages(imgs); setOutfitLoading(false) }) }
    }
    setOutfitOpen(o => !o)
  }
  const checkedKey = getCheckedKey(trip)

  useEffect(() => { const timer = setTimeout(async () => {
    if (query.trim().length < 2 || query === trip.location) return setSuggestions([])
    try { const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5`, { headers: { 'Accept-Language': 'en' } }); const data = await response.json(); setSuggestions(data.filter(item => item.address?.city || item.address?.town).map(item => ({ id: item.place_id, label: `${item.address.city || item.address.town}, ${item.address.country}`, admin1: item.address.state || '', city: item.address.city || item.address.town, country: item.address.country, latitude: parseFloat(item.lat), longitude: parseFloat(item.lon) }))) } catch { setSuggestions([]) }
  }, 300); return () => clearTimeout(timer) }, [query, trip.location])

  const createPlan = async () => {
    if (!trip.city || !trip.latitude || !trip.start || !trip.end || trip.end < trip.start) { if (!trip.city) setLocationError('Please select a specific city from the suggestions.'); return setError('Choose a city from the list and a valid date range.') }
    setLoading(true); setError(''); setPlanned(true); setChecked({}); setOutfitImages([]); setOutfitOpen(false)
    const [liveResult, weatherResult, imageResult] = await Promise.allSettled([getLiveWeather(trip.latitude, trip.longitude, trip), getWeather(trip), getDestinationImages(trip.location)])
    if (liveResult.status === 'fulfilled') setLiveWeather(liveResult.value); else setLiveWeather(null)
    if (weatherResult.status === 'fulfilled') setWeather(weatherResult.value); else setWeather(null)
    if (imageResult.status === 'fulfilled') setImages(imageResult.value); else setImages([])
    setChecked(loadChecked(getCheckedKey(trip)))
    setLoading(false)
  }

  useEffect(() => { createPlan() }, [])
  const currentPalette = images[carouselIndex]?.colors || fallbackPalette
  useEffect(() => {
    const missing = currentPalette.filter(c => !(c.replace('#', '').toUpperCase() in colorApiCache))
    if (!missing.length) return
    Promise.all(missing.map(async c => { const name = await getColorName(c); return { hex: c, name } })).then(results => {
      setPaletteNames(prev => { const next = { ...prev }; results.forEach(r => { if (r.name) next[r.hex] = r.name }); return next })
    })
  }, [currentPalette])

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('revealed'); observer.unobserve(entry.target) } })
    }, { threshold: 0.12 })
    document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [planned, liveWeather, weather, images])
  const highlights = getHighlights(liveWeather)
  const todayDateStr = new Date().toISOString().slice(0, 10)

  return <main><header className="topbar"><a className="brand" href="#top" aria-label="Palette Pack home"><span className="brand-mark"><i></i><i></i><i></i></span>palette pack</a><span className="header-note">A field guide for going well</span></header>
    <section className="hero" id="top"><div className="eyebrow">FIELD NOTES / 001</div><h1>A considered<br/><em>way to pack.</em><span className="hero-underline"></span></h1><p>Weather, colour and only the things worth carrying.</p></section>
    <section className="trip-card" aria-label="Trip details" data-reveal><div className="field location-field"><label htmlFor="location">Where are you going?</label><div className="input-wrap"><span>⌖</span><input id="location" autoComplete="off" value={query} onChange={e => { setQuery(e.target.value); change('location', ''); change('city', ''); change('country', ''); change('latitude', null); setLocationError(''); setLiveWeather(null) }} placeholder="City, Country" /></div>{suggestions.length > 0 && <div className="suggestions">{suggestions.map(place => <button type="button" key={`${place.id}-${place.label}`} onClick={() => { setQuery(place.label); setSuggestions([]); setLocationError(''); setLiveWeather(null); setTrip(current => ({ ...current, location: place.label, city: place.city, country: place.country, latitude: place.latitude, longitude: place.longitude, timezone: undefined })) }}>{place.label}<small>{place.admin1}</small></button>)}</div>}{locationError && <p className="location-error">{locationError}</p>}</div>
      <div className="field"><label htmlFor="start">Start date</label><div className="input-wrap"><span>◷</span><input id="start" type="date" value={trip.start} onChange={e => change('start', e.target.value)} /></div></div><div className="field"><label htmlFor="end">End date</label><div className="input-wrap"><span>◷</span><input id="end" type="date" value={trip.end} onChange={e => change('end', e.target.value)} /></div></div>
      <div className="field activity-field"><label>What's on the itinerary? <small>optional</small></label><div className="chips">{activityOptions.map(activity => <button type="button" className={trip.activities.includes(activity) ? 'chip selected' : 'chip'} onClick={() => handleActivity(activity)} key={activity}>{activity}</button>)}</div></div><button className="plan-button" disabled={loading} onClick={createPlan}>{loading ? 'Building your plan…' : 'Create my list'} <span>→</span></button>{error && <p className="form-error">{error}</p>}</section>
    {planned && <section className="results"><div className="trip-heading"><div><div className="eyebrow">TRAVEL PASS / {String(days).padStart(2, '0')} DAYS</div><h2>{trip.location || 'Choose a destination'}</h2><p>{formatDate(trip.start)} – {formatDate(trip.end)} <span>·</span> field edition</p></div><div className="progress"><span>{packedCount} / {totalItems} packed</span><div><i style={{ width: `${packedCount / totalItems * 100}%` }}></i></div></div></div>
      <div className="overview-grid" data-reveal><article className="weather-card"><div className="card-label">FIELD CONDITIONS <span>Right now</span></div>{loading && !liveWeather ? <div className="weather-skeleton"><div className="skel-icon"></div><div className="skel-temp"></div><div className="skel-text"></div><div className="skel-text skel-short"></div><div className="skel-forecast">{[1,2,3,4,5].map(i => <div className="skel-day" key={i}></div>)}</div></div> : liveWeather ? <><div className={`live-weather condition-${liveWeather.current.condition}`}><span className="live-icon">{liveWeather.current.icon}</span><div className="live-temp">{Math.round(liveWeather.current.temperature)}°</div><div className="live-feels">Feels like {Math.round(liveWeather.current.feelsLike)}°</div><div className="live-label">{liveWeather.current.label}</div><div className="live-hilo">H:{Math.round(liveWeather.daily[0]?.high)}° L:{Math.round(liveWeather.daily[0]?.low)}°</div></div><div className={`forecast-strip${liveWeather.daily.length > 7 ? ' forecast-scroll' : ''}`}>{liveWeather.daily.map((day, i) => { const isSeasonal = day.isArchive; const dateObj = new Date(`${day.date}T12:00:00`); return <div className={`forecast-day${isSeasonal ? ' forecast-seasonal' : ''}`} key={day.date}><span className="forecast-name">{day.date === todayDateStr ? 'Today' : new Intl.DateTimeFormat('en', { weekday: 'short' }).format(dateObj)}</span><span className="forecast-date">{new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(dateObj)}</span><span className="forecast-icon">{day.icon}</span><span className="forecast-hi">{Math.round(day.high)}°</span><span className="forecast-lo">{Math.round(day.low)}°</span></div> })}</div></> : <div className="weather-empty">{loading ? 'Fetching live conditions…' : 'Select a city to see current weather.'}</div>}{weather && <div className="historical-block"><div className="card-label divider">TYPICAL FOR THIS TIME OF YEAR <span>{weather.source}</span></div><p className="weather-tip">{describeWeather(weather)}</p></div>}</article>
        <article className="palette-card"><div className={`palette-stage${!images.length && loading ? ' palette-loading' : ''}`}>{images[carouselIndex] && <div className="palette-bg" style={{ backgroundImage: `url(${images[carouselIndex].url})` }} />}<div className="palette-stage-head"><span>{trip.location || 'Destination'}</span><span>{formatDate(trip.start)} – {formatDate(trip.end)}</span></div>{images.length > 1 && <><button className="carousel-btn carousel-prev" onClick={prevImage} aria-label="Previous photo">‹</button><button className="carousel-btn carousel-next" onClick={nextImage} aria-label="Next photo">›</button></>}<div className="palette-grid">{currentPalette.map((color, index) => <div className="palette-tile" key={`${carouselIndex}-${color}`} style={{ backgroundColor: color, color: textOnColor(color) }}><span>Palette</span><strong>{paletteNames[color] || nearestColorName(color)}</strong><small>{color}</small></div>)}</div><div className="palette-stage-foot"><span>{images.length ? `${String(carouselIndex + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')}` : '— / —'}</span><span>{images.length ? 'Sampled from destination image' : (loading ? 'Finding destination imagery' : 'Representative image')}</span></div></div></article></div>
      <div className="packing-header"><div><div className="card-label">YOUR PACKING LIST</div><h2>Everything you'll need</h2></div><button className="text-button" onClick={clearChecked}>Clear checks</button></div><div className="packing-grid" data-reveal>{packingList.map(section => <section className="packing-section" key={section.category}><button className="section-title" onClick={() => setOpen(current => ({ ...current, [section.category]: !current[section.category] }))} aria-expanded={!!open[section.category]}><span className="section-icon">{section.icon}</span><strong>{section.category}</strong><small>{section.items.length} items</small><b>{open[section.category] ? '−' : '+'}</b></button>{open[section.category] && <div className="item-list">{section.items.map(([item, qty]) => { const id = `${section.category}-${item}`; return <label className={checked[id] ? 'packing-item done' : 'packing-item'} key={item}><input type="checkbox" aria-label={`${item}, ${qty}`} checked={!!checked[id]} onChange={() => handleCheck(id)}/><span className="custom-check">✓</span><span>{item}</span>{highlights.includes(item) && <span className="badge">Recommended</span>}<b>{qty}</b></label> })}</div>}</section>)}</div>
      <div className="packing-header outfit-header"><div><div className="card-label">OUTFIT INSPIRATION</div><h2>Style ideas for your trip</h2></div><button className="text-button" onClick={toggleOutfit}>{outfitOpen ? 'Collapse' : 'Show outfit inspo'}</button></div>{outfitOpen && <div className="outfit-section" data-reveal>{outfitLoading ? <div className="outfit-grid">{[1,2,3,4,5,6].map(i => <div className="skel-outfit" key={i}></div>)}</div> : outfitImages.length ? <div className="outfit-grid">{outfitImages.map((img, i) => <div className="outfit-item" key={i}><img src={img.url} alt={img.alt} loading="lazy" /><div className="outfit-overlay"><a className="outfit-save" href={`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(window.location.href)}&media=${encodeURIComponent(img.url)}&description=${encodeURIComponent(`${trip.city} outfit inspiration`)}`} target="_blank" rel="noopener noreferrer" aria-label="Save to Pinterest">↗</a><span className="outfit-author">{img.author}</span></div></div>)}</div> : <div className="weather-empty">Outfit inspiration coming soon for this destination.</div>}</div>}
      {!loading && !liveWeather && !weather && <div className="empty-state"><span className="empty-icon">◐</span><p>Enter a destination and dates above to see weather, colours and a tailored packing list.</p></div>}
      <aside className="note"><span>✦</span><p><strong>Built around your plans</strong> Your selected activities and expected temperatures shape these quantities, so the list stays useful without becoming excessive.</p></aside></section>}
    <footer><span>Made for the considered traveller</span> <span>✦</span> <span className="footer-credit">Made by Gargi Nemade</span></footer></main>
}
createRoot(document.getElementById('root')).render(<App />)
