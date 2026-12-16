const $ = (id) => document.getElementById(id)
const paths = {
  back: 'M10 5L3 12l7 7M3 12h10q8 0 8 8',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  vol: 'M3 9v6h4l5 4V5L7 9H3M16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9v6h4l5 4V5L7 9H3m13 0 6 6m0-6-6 6',
  next: 'M4 12h16m-7-7 7 7-7 7',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 1 0 14 0v-1M12 18v4m-3 0h6',
  type: 'M2 5h20v14H2ZM6 9h.3m3.6 0h.3m3.6 0h.3m3.6 0h.3M6 12h.3m3.6 0h.3m3.6 0h.3m3.6 0h.3M8 15h8',
  history: 'M4 4h16v13H8l-4 4ZM8 9h8M8 12h6',
}
function icon(k) {
  return (
    '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24"><path d="' +
    paths[k] +
    '"/></svg>'
  )
}
$('reset').innerHTML = icon('reset')
$('back').innerHTML = icon('back') + '<span>上一步</span>'
$('type').innerHTML = icon('type') + '打字'
$('history').innerHTML = icon('history') + '<span>回看对话</span>'
const isNative = !!window.webkit?.messageHandlers?.voice
const voice = (msg) => {
  if (isNative) window.webkit.messageHandlers.voice.postMessage(msg)
}
let muted = false,
  zh = true,
  past = [],
  dialog = [],
  turn,
  mode = 'idle',
  token = 0,
  pending = null,
  recognizer = null,
  tick,
  lastBg = '',
  mix = new Audio(),
  seq = 0,
  playing = false
const audio = new Audio()
audio.preload = 'auto'
function hush() {
  seq++
  audio.pause()
  audio.onended = null
  audio.onerror = null
  playing = false
  $('listen').classList.remove('on')
}
function say(s = frame) {
  hush()
  if (!s.ids.length || muted) return
  let tag = seq,
    i = 0
  const step = () => {
    if (seq !== tag) return
    if (i === s.ids.length) {
      hush()
      return
    }
    let id = s.ids[i++]
    audio.src = media.audio[id]
    audio.onended = step
    audio.onerror = () => {
      if (seq === tag) hush()
    }
    playing = true
    $('listen').classList.add('on')
    audio.play().catch(() => {
      if (seq === tag) hush()
    })
  }
  step()
}
function vol() {
  $('vol').innerHTML = icon(muted ? 'mute' : 'vol') + '<span>' + (muted ? '静音' : '声音') + '</span>'
}
function paint(s) {
  const sp = s.who || media.lines[s.ids[s.ids.length - 1]]?.[0]
  let bg = s.bg || (sp === 'June' ? 'june' : sp === 'Tess' ? 'kitchen' : 'porch')
  if (lastBg === bg + sp) return
  lastBg = bg + sp
  let layer = document.createElement('div')
  layer.className = 'layer'
  let img = document.createElement('div')
  img.className = 'scene'
  img.style.backgroundImage = 'url("' + (bg === 'june' ? media.cover : media.shots) + '")'
  if (bg === 'june') {
    img.style.backgroundSize = 'cover'
    img.style.backgroundPosition = 'right 28%'
    img.style.left = 'auto'
    img.style.right = matchMedia('(max-width:760px)').matches ? '-27vh' : '0'
    img.style.transform = 'translateY(-50%)'
  } else
    img.style.backgroundPosition =
      { kitchen: '0% 0%', porch: '0% 100%', road: '100% 0%' }[bg] || '100% 100%'
  layer.append(img)
  if (bg !== 'june' && bg !== 'road' && sp) {
    let face = document.createElement('div')
    face.className = 'person'
    face.style.backgroundImage = 'url("' + media.cast + '")'
    face.style.backgroundPosition = ({ Leo: 25, Tess: 50, June: 0 }[sp] || 0) + '% 27%'
    layer.append(face)
  }
  let shade = document.createElement('div')
  shade.className = 'shade'
  layer.append(shade)
  const old = $('world').lastElementChild
  $('world').append(layer)
  if (old) setTimeout(() => old.remove(), 520)
}
function stopInput() {
  let k = token++
  if (isNative && mode === 'voice') voice({ action: 'cancel', token: k })
  if (recognizer) {
    let r = recognizer
    recognizer = null
    r.abort()
  }
  clearInterval(tick)
  mode = 'idle'
  pending = null
  $('entry').hidden = $('speaking').hidden = true
  $('controls').hidden = false
  $('note').textContent = ''
  $('text').value = ''
}
function draw(play = true) {
  stopInput()
  hush()
  let s = (frame = scene())
  paint(s)
  turn = (turn || 0) + 1
  const talk = s.ids.map((x) => media.lines[x]),
    multi = new Set(talk.map((x) => x[0])).size > 1
  const txt = (j) => talk.map((x) => (multi ? x[0] + '   /   ' : '') + x[j]).join('  ')
  $('stamp').textContent = s.time + '     ·     ' + s.place
  $('setup').textContent = s.setup
  $('person').textContent = s.final
    ? '尾声  /  ' + s.final
    : multi
      ? '在场的人'
      : talk[0]?.[0] || '今晚'
  $('listen').hidden = !talk.length
  $('words').textContent = s.title || txt(1)
  $('words').classList.toggle('cn', !!s.title)
  $('sub').textContent = s.body || txt(2)
  $('sub').classList.toggle('keep', !!s.body)
  $('last').textContent =
    game.last && !s.final && !['morning', 'hall'].includes(game.id) ? '你    /    ' + game.last : ''
  $('mic').hidden = $('type').hidden = !!s.nav
  $('mic').innerHTML = icon('mic') + '自己说'
  $('start').hidden = !s.ids.length
  $('start').textContent = '▷   ' + (game.id === 'open' ? '听 Leo 说' : '重听')
  $('back').disabled = !past.length
  $('history').disabled = false
  rows()
  if (play) say()
  window.scrollTo(0, 0)
}
function rows() {
  const block = $('choices')
  block.replaceChildren()
  let id = turn
  frame.opts.forEach((o, i) => {
    let el = document.createElement('button')
    el.className = 'row'
    el.dataset.index = i
    el.innerHTML =
      '<span class="num">0' +
      (i + 1) +
      '</span><span class="action"></span><span class="gloss"></span>' +
      icon('next')
    el.querySelector('.action').textContent = o.text
    el.querySelector('.gloss').textContent = o.zh
    if (pending?.i === i) el.classList.add('pick')
    el.onclick = () => {
      if (id !== turn || mode === 'voice' || mode === 'decoding') return
      if (mode === 'type' && $('text').value.trim() && !pending) {
        preview()
        return
      }
      choose(i, pending?.text)
    }
    block.append(el)
  })
}
function recordDialog() {
  if (frame.ids.length)
    for (const k of frame.ids) {
      dialog.push([...media.lines[k]])
    }
}
function choose(i, raw) {
  const a = frame.opts[i]
  if (!a) return
  if (a.fn === restart || a.fn === fork) {
    a.fn()
    return
  }
  past.push({ state: { ...game }, n: dialog.length })
  recordDialog()
  if (raw || (!frame.nav && !/[\u4e00-\u9fa5]/.test(a.text))) {
    game.last = raw || a.text
    dialog.push(['你', game.last, raw ? '' : a.zh])
  } else game.last = ''
  a.fn()
  draw()
}
function rewind(p) {
  if (p < 0) return
  let v = past[p]
  game = { ...v.state }
  past.length = p
  dialog.length = v.n
  draw()
}
function fork() {
  let i = past.map((x) => x.state.id).lastIndexOf('confirm')
  if (i < 0)
    i = past.map((x) => x.state.id).findLastIndex((x) => ['invite', 'why', 'boxes'].includes(x))
  if (i >= 0) rewind(i)
  else restart()
}
function restart() {
  game = initialGame()
  dialog = []
  past = []
  draw(true)
}
function edit(raw = '', msg = '') {
  stopInput()
  hush()
  mode = 'type'
  $('entry').hidden = false
  $('controls').hidden = true
  $('text').value = raw
  $('send').textContent = '确认意思'
  $('note').textContent = msg
  rows()
  if (!raw) $('text').focus()
}
function preview() {
  let t = $('text').value.trim()
  if (!t) return $('text').focus()
  if (pending && pending.text === t && pending.i >= 0) return choose(pending.i, t)
  let i = match(t)
  pending = { text: t, i }
  $('note').textContent =
    i >= 0
      ? '我听成了「' + frame.opts[i].zh + '」。确认，或点另一句改选。'
      : '选一句最接近你意思的回应，保留你的原话。'
  $('send').textContent = i >= 0 ? '就这么说' : '选上面一句'
  rows()
}
$('text').oninput = () => {
  if (pending) {
    pending = null
    rows()
    $('note').textContent = ''
    $('send').textContent = '确认意思'
  }
}
$('entry').onsubmit = (e) => {
  e.preventDefault()
  preview()
}
$('cancel').onclick = () => {
  stopInput()
  rows()
}
function mic() {
  stopInput()
  hush()
  let t = token
  mode = 'voice'
  $('controls').hidden = true
  $('speaking').hidden = false
  $('stop').disabled = false
  $('stop').textContent = '说完了'
  if (!isNative) {
    edit('', '这里可用键盘听写。Mac 按两下 Fn 听写，或直接打字。')
    return
  }
  $('elapsed').textContent = '正在准备…'
  voice({ action: 'start', token: t })
}
function finish() {
  if (mode !== 'voice') return
  mode = 'decoding'
  clearInterval(tick)
  $('elapsed').textContent = '本机转写中…'
  $('stop').disabled = true
  voice({ action: 'finish', token })
}
window.heard = (t, status, str) => {
  if (t !== token || !['voice', 'decoding'].includes(mode)) return
  if (status === 'ready') {
    let n = 0
    $('elapsed').textContent = '正在听  0s'
    tick = setInterval(() => {
      n++
      $('elapsed').textContent = '正在听  ' + n + 's'
      if (n >= 20) finish()
    }, 1000)
    return
  }
  if (status === 'done' && str.trim()) {
    edit(str)
    preview()
  } else edit('', str || '没听清，可以打字或取消后再试。')
}
$('mic').onclick = mic
$('drop').onclick = () => {
  stopInput()
  rows()
}
$('stop').onclick = finish
$('type').onclick = () => edit()
function replay() {
  muted = false
  vol()
  say()
}
$('listen').onclick = $('start').onclick = () => {
  if (mode === 'idle') replay()
}
$('cc').onclick = () => {
  zh = !zh
  document.body.classList.toggle('nozh', !zh)
  $('cc').textContent = zh ? '中 / EN' : 'EN'
}
$('vol').onclick = () => {
  muted = !muted
  vol()
  if (muted) hush()
  else if (mode === 'idle') say()
}
$('back').onclick = () => rewind(past.length - 1)
$('reset').onclick = () => {
  if (!past.length) return restart()
  if ($('reset').dataset.ready === '1') {
    delete $('reset').dataset.ready
    restart()
    return
  }
  $('reset').dataset.ready = '1'
  $('note').textContent = '再点一次从头开始。'
  setTimeout(() => {
    delete $('reset').dataset.ready
    if ($('note').textContent === '再点一次从头开始。') $('note').textContent = ''
  }, 2500)
}
$('history').onclick = () => {
  if (mode === 'voice') stopInput()
  hush()
  let box = $('journal')
  box.replaceChildren()
  for (const [sp, en, cn] of [...dialog, ...frame.ids.map((x) => media.lines[x])]) {
    let p = document.createElement('p'),
      b = document.createElement('b'),
      small = document.createElement('small')
    b.textContent = sp
    small.textContent = cn
    p.append(b, document.createTextNode(en), small)
    box.append(p)
  }
  $('log').showModal()
  $('log').scrollTop = $('log').scrollHeight
}
$('close').onclick = () => $('log').close()
window.addEventListener('keydown', (e) => {
  if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.repeat || $('log').open) return
  if (e.key === 'Escape') {
    stopInput()
    rows()
    hush()
    return
  }
  if (mode === 'type') return
  if (e.code === 'Space' && isNative && !frame.nav) {
    e.preventDefault()
    if (mode === 'idle') mic()
    else if (mode === 'voice') finish()
    return
  }
  if (mode !== 'idle') return
  if (e.key.toLowerCase() === 't' && !frame.nav) edit()
  if (e.key.toLowerCase() === 'r') replay()
  if ('1234'.includes(e.key)) {
    e.preventDefault()
    choose(Number(e.key) - 1)
  }
})
window.addEventListener('blur', () => {
  if (mode === 'voice') stopInput()
})
if (!isNative) $('mic').title = '使用 Mac 键盘听写'
vol()
restart()
