import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const lines = new Set(
  read('dialog.txt')
    .trim()
    .split(/\r?\n/)
    .map((x) => x.split('|')[0]),
)
const context = vm.createContext({ restart() {}, fork() {} })
const api = vm.runInContext(
  read('story.js') +
    '\n;({initialGame, set:g=>{game={...g};frame=scene();return frame}, get:()=>({...game}),match})',
  context,
)
const visited = new Set(),
  endings = new Set(),
  used = new Set()
function walk(state) {
  const key = JSON.stringify(state)
  if (visited.has(key)) return
  visited.add(key)
  const frame = api.set(state)
  assert.ok(frame && frame.opts.length, 'Dead end: ' + key)
  for (const id of frame.ids) {
    assert.ok(lines.has(id), 'Missing cue ' + id)
    used.add(id)
  }
  if (frame.final) {
    assert.equal(state.id, 'end')
    endings.add(frame.final)
    return
  }
  for (const option of frame.opts) {
    api.set(state)
    option.fn()
    const next = api.get()
    assert.notEqual(next.id, state.id)
    walk(next)
  }
}
walk(api.initialGame())
assert.equal(endings.size, 8)
api.set(api.initialGame())
assert.equal(api.match("I can't do that."), 1)
api.set({ id: 'confirm' })
assert.equal(api.match("Actually, I'll meet you at the pier."), 2)
assert.equal(api.match('让他去'), 1)
assert.equal(api.match(''), -1)
console.log(
  visited.size +
    ' states, ' +
    endings.size +
    ' endings, ' +
    used.size +
    ' distinct dialogue clips reached.',
)
