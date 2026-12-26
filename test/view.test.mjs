import assert from 'node:assert/strict'
import { test } from 'node:test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import manifest from '../component/component.json' with {type:'json'}
import page from '../component/views/music.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}
import cases from './fixtures/contracts.json' with {type:'json'}
import { project } from './tools.mjs'

const runtime = new URL('../component/', import.meta.url)
const fields = {
  list:['kind','offset'],
  search:['kind','query','offset'],
  get:['id','offset'],
  open:['id','selectedName'],
  createplaylist:['name'],
  append:['id','selectedName','revision','isPublic','songID','songName','artist']
}

test('Opening the page never reads the library. Only category and search are editable in the generic layout', () => {
  assert.equal(page.presentationVersion, 4)
  assert.deepEqual(manifest.views, [{id:'music', name:'Music', entry:'views/music.json', requires:['connector:music']}])
  assert.deepEqual(page.dataSources, [])
  assert.equal(page.layout[0].type, 'binding')
  const controls = page.layout.flatMap(node => node.children ?? [node])
  assert.deepEqual(controls.filter(node => node.id).map(node => node.id), ['kind','query'])
  const picker = controls.find(node => node.id === 'kind')
  assert.deepEqual(picker.options, ['song','album','artist','playlist'])
  assert.deepEqual(picker.optionLabels, picker.options.map(kind => '@l10n:ui.music.'+kind))
  for (const result of controls.filter(node => node.type === 'result')) {
    assert.deepEqual(result.fields, ['name','artist','album'])
  }
  assert.deepEqual(page.state, {
    kind:'song', offset:0, query:'', id:'', selectedName:'', name:'', revision:'',
    isPublic:false, songID:'', songName:'', artist:''
  })
})

test('Chat offers only the Music View shortcut, without results, bindings or actions', t => {
  assert.deepEqual(page.chat, [{mode:'entry'}])
  assert.equal(page.title, '@l10n:view.music.name')
  assert.equal(en['view.music.name'], 'Music')
  assert.equal(zh['view.music.name'], '音乐')
  assert.match(en['ui.music.empty'], /stay out of chat/)
  assert.match(zh['ui.music.empty'], /不会发到聊天/)
  const {dir,run} = project(t, runtime)
  const path = join(dir, 'component', manifest.views[0].entry)
  for (const added of [
    {operation:'list'}, {fields:['items.name']}, {binding:'another-library'},
    {action:'open'}, {action:'createplaylist'}, {action:'append'}, {onOpen:'search'}
  ]) {
    writeFileSync(path, JSON.stringify({...page, chat:[{mode:'entry', ...added}]}))
    assert.match(run(['package'], 1).field, /^views\/music\.json#\/chat\/0/)
  }
  for (const mode of ['summary','temporary']) {
    const card = {mode,connector:'music',operation:'list',layout:'list',fields:['items.name']}
    writeFileSync(path, JSON.stringify({...page, chat:[card]}))
    const failure = run(['package'], 1)
    assert.equal(failure.code, 'dependency')
    assert.equal(failure.field, 'views/music.json#/chat/0/operation')
  }
  writeFileSync(path, JSON.stringify(page))
  writeFileSync(join(dir,'component/component.json'), JSON.stringify({...manifest,minAidesVersion:'0.8.2'}))
  const incompatible = run(['package'], 1)
  assert.equal(incompatible.code, 'version')
  assert.equal(incompatible.field, 'views/music.json#/chat')
})

test('The native panel can submit exactly one selection with no display labels or hidden overrides', () => {
  assert.deepEqual(page.actions.map(action => action.id).sort(), Object.keys(fields).sort())
  for (const {id,operation,input,name} of page.actions) {
    assert.equal(operation, id)
    assert.equal(name, '@l10n:ui.music.'+id)
    assert.deepEqual(input, Object.fromEntries(fields[id].map(key => [key, '$state.' + key])))
    const {input:expected} = cases.find(row => row.operation === id && row.expect === 'accept')
    const state = {...page.state, ...expected}
    const mapped = Object.fromEntries(Object.entries(input).map(([key,ref]) => [key, state[ref.slice(7)]]))
    assert.deepEqual(mapped, expected)
  }
  const lookup = id => cases.find(row => row.operation === id && row.expect === 'accept')
  const {item,revision} = lookup('get').output
  const [song] = lookup('list').output.items
  assert.ok(item.editable && revision && song.kind === 'song')
  assert.deepEqual(lookup('append').input, {
    id:item.id, selectedName:item.name, revision, isPublic:item.isPublic,
    songID:song.id, songName:song.name, artist:song.artist
  })
})

test('Both languages describe the source, review and recovery. Extra languages may translate one key', t => {
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  for (const table of [en,zh]) {
    assert.equal(table['ui.music.source'], 'Apple Music')
    for (const label of ['clear','readOnly','denied','expired','unknown','unavailable','conflict',
      'isPrivate','isPublic','appendHint','createHint','selectSong','selectPlaylist','verified']) {
      assert.ok(table['ui.music.'+label].trim())
    }
  }
  const {dir,run} = project(t, runtime)
  writeFileSync(join(dir, 'component/locales/fr.json'), JSON.stringify({'view.music.name':'Musique'}))
  const {coverage, unused} = run(['locales']).locales
  assert.deepEqual(unused, [])
  assert.equal(coverage.fr.translated, 1)
  assert.ok(coverage.fr.missing.includes('ui.music.unknown'))
  for (const language of ['en','zh-Hans']) assert.deepEqual(coverage[language].missing, [])
})

test('The verified archive contains only the connector, View and bilingual metadata', t => {
  const {run} = project(t, runtime)
  assert.deepEqual(run(['validate']).files.sort(), [
    'component.json', 'connector/music.json', 'locales/en.json', 'locales/zh-Hans.json', 'views/music.json'
  ])
  const {filename,sha256} = run(['package'])
  const archive = join('dist', filename)
  const verified = run(['verify', archive, archive+'.sha256'])
  assert.equal(verified.sha256, sha256)
  assert.equal(verified.version, manifest.version)
  assert.deepEqual(verified.locales, run(['locales']).locales)
})

test('Library access, service availability and a delayed write have distinct recovery paths', () => {
  assert.equal(manifest.description, en['component.description'])
  assert.equal(page.emptyState, '@l10n:ui.music.empty')
  assert.equal(page.errorState, '@l10n:ui.music.unavailable')
  for (const [table, subscription, sync, region, media, audio, receipt, delay] of [
    [en, 'subscription', 'Sync Library', 'region', 'Media & Apple Music', 'without playing or downloading audio', 'receipt', 'take time'],
    [zh, '订阅', '同步资料库', '地区', '媒体与 Apple Music', '不播放或下载音频', '回执', '延迟']
  ]) {
    for (const key of ['component.description', 'ui.music.unavailable']) {
      for (const term of ['MusicKit', 'Apple Music', subscription, sync]) {
        assert.ok(table[key].includes(term), key + ' must mention ' + term)
      }
    }
    assert.ok(table['ui.music.unavailable'].includes(region))
    assert.ok(table['ui.music.denied'].includes(media))
    assert.ok(table['ui.music.empty'].includes(audio))
    assert.ok(table['ui.music.unknown'].includes(receipt))
    assert.ok(table['ui.music.unknown'].includes(delay))
  }
})
