import assert from 'node:assert/strict'
import { test } from 'node:test'
import { syntheticSource } from './recent-tracks.mts'

const binding = 'fixture-1'
const first = {binding, from: 100, to: 200, page: 1}
const second = {...first, page: 2}
const track = {artist: {'#text': 'Synthetic artist'}, name: 'X04 sample', url: 'discard', image: ['discard']}
const play = utc => ({...track, date: {uts: String(utc)}})
const playing = {...play(130), '@attr': {nowplaying: 'true'}}
const page = (n, total, rows) => ({binding, status: 200, body: {recenttracks: {
  '@attr': {page: String(n), totalPages: String(total)}, track: rows
}}})
const source = replay => syntheticSource(() => binding, replay)
const unavailable = {status: 'unavailable'}

test('Pages omit overlap but keep different plays and project only authorized fixture fields', async () => {
  const queryLog = []
  const read = source(async query => {
    queryLog.push(query)
    return query.page === 1
      ? page(1, 2, [playing, play(190), play(175)])
      : page(2, 2, [playing, play(175), play(100)])
  })
  const row = {artist: 'Synthetic artist', name: 'X04 sample'}
  assert.deepEqual(await read.read(first), {status: 'complete', next: 2, nowPlaying: row,
    recorded: [{...row, utc: 190}, {...row, utc: 175}]})
  assert.deepEqual(await read.read({...second, from: 0}), unavailable)
  assert.deepEqual(await read.read(second), {status: 'complete', recorded: [{...row, utc: 100}]})
  assert.deepEqual(await read.read(second), unavailable)
  assert.deepEqual(queryLog, [first, second])
})

test('Missing or ambiguous times, invalid rows and out-of-window data leave a partial page', async () => {
  const fixture = page(1, 1, [track, play('125.0'), play(99), play(200), {...play(111), '@attr': {nowplaying: true}},
    {...play(110), artist: {}}, null, play(135)])
  const reply = await source(async () => fixture).read(first)
  assert.deepEqual(reply, {status: 'partial', recorded: [{artist: 'Synthetic artist', name: 'X04 sample', utc: 135}]})
  assert.deepEqual(await source(async () => page(1, 0, [])).read(first), {status: 'complete', recorded: []})
})

test('Refuse invalid calls before reading a fixture and bound each scan', async () => {
  let count = 0
  const api = source(async ({page: n}) => { count++; return page(n, 33, [play(200 - n)]) })
  for (const change of [{binding: 'old'}, {to: 100}, {from: -1}, {to: Infinity}, {page: 2}, {page: 0}, {page: 1.2}])
    assert.deepEqual(await api.read({...first, ...change}), unavailable)
  assert.equal(count, 0)
  for (let n = 1; n <= 32; n++) {
    const result = await api.read({...first, page: n})
    assert.equal(result.status, 'partial')
    assert.equal(result.next, n < 32 ? n + 1 : undefined)
  }
  assert.deepEqual(await api.read({...first, page: 33}), unavailable)
  assert.equal(count, 32)
})

test('Do not retry or count a failed or limited read as empty history', async () => {
  for (const response of [{status: 429}, {status: 200, body: {error: 29}}]) {
    let calls = 0
    const api = source(async () => { calls++; return {binding, ...response} })
    assert.deepEqual(await api.read(first), {status: 'limited'})
    assert.equal(calls, 1)
  }
  for (const response of [page(2, 2, []), page(1, 1, Array(202).fill(track)),
    {...page(1, 1, [play(123)]), binding: 'foreign'}, {binding, status: 503}, {binding, status: 200, body: {error: 6}}])
    assert.deepEqual(await source(async () => response).read(first), unavailable)
  assert.deepEqual(await source(async () => { throw new Error('offline') }).read(first), unavailable)
})

test('Switching accounts or revoking a binding discards late results and pagination rights', async () => {
  for (const changed of ['fixture-2', undefined]) {
    let active = binding
    let calls = 0
    const gate = Promise.withResolvers()
    const api = syntheticSource(() => active, async query => {
      calls++
      if (query.page === 2) await gate.promise
      return {...page(query.page, 2, [play(140)]), binding: query.binding}
    })
    assert.equal((await api.read(first)).recorded.length, 1)
    const pending = api.read(second)
    assert.deepEqual(await api.read(second), unavailable)
    active = changed
    gate.resolve()
    assert.deepEqual(await pending, unavailable)
    assert.deepEqual(await api.read(first), unavailable)
    active = 'fixture-3'
    assert.deepEqual(await api.read({...second, binding: active}), unavailable)
    assert.equal(calls, 2)
    assert.equal((await api.read({...first, binding: active})).recorded.length, 1)
  }
})

test('Installed Music cannot expose a history source or any replay fixture', async t => {
  const {project} = await import('./tools.mjs')
  const {execFileSync} = await import('node:child_process')
  const {dir, run} = project(t, new URL('../component/', import.meta.url))
  const {filename} = run(['package'])
  const archive = 'dist/' + filename
  run(['verify', archive, archive + '.sha256'])
  const contents = execFileSync('unzip', ['-p', archive], {cwd: dir, encoding: 'utf8'})
  assert.doesNotMatch(contents, /last[.\s_-]?fm|recenttracks|scrobble|X04 sample|Synthetic artist|fixture-1/i)
})
