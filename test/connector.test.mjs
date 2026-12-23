import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import manifest from '../component/component.json' with {type:'json'}
import connector from '../component/connector/music.json' with {type:'json'}
import cases from './fixtures/contracts.json' with {type:'json'}
import { cli, project } from './tools.mjs'

const runtime = new URL('../component/', import.meta.url)
const operations = Object.fromEntries(connector.operations.map(op => [op.id, op]))
const fixtures = new URL('./fixtures/contracts.json', import.meta.url)

test('Every action requires its own Apple Music grant and an interactive View caller', t => {
  assert.equal(manifest.id, 'music')
  assert.equal(manifest.minAidesVersion, '0.8.1')
  assert.deepEqual(Object.keys(connector).sort(), ['operations', 'resources'])
  assert.deepEqual(connector.resources, [{id:'apple', type:'resource'}])
  const matrix = JSON.parse(readFileSync(join(dirname(cli), '../specifications/v1/apple-routes.json')))
  const routes = matrix.filter(route => route.profile === 'apple.music')
  assert.deepEqual(Object.keys(operations).sort(), ['append', 'createplaylist', 'get', 'list', 'open', 'search'])
  for (const op of connector.operations) {
    const route = routes.find(row => row.operation === op.id)
    assert.deepEqual(op.execution, {
      adapter:'host', capability:'apple', version:1, profile:{id:'apple.music'}, action:route.action
    })
    assert.deepEqual(op.resources, ['apple'])
    assert.deepEqual(op.effects, route.effects)
    assert.deepEqual(op.availability, ['view'])
    assert.ok(route.callers.includes('view'))
    for (const caller of ['view', 'agent', 'widget', 'automation', 'script']) {
      assert.ok(cases.some(c => c.operation === op.id && c.caller === caller &&
        c.expect === (caller === 'view' ? 'accept' : 'deny')))
    }
  }
  const {run} = project(t, runtime)
  assert.deepEqual(run(['inspect']).hostRequirements, {apple:1})
  assert.equal(run(['test', 'component', fixtures.pathname]).cases, cases.length)
})

test('Results expose only bounded metadata. An append requires the complete reviewed selection', () => {
  for (const {input,output} of connector.operations) {
    assert.equal(input.additionalProperties, false)
    assert.equal(output.additionalProperties, false)
    const {item,items} = output.properties
    if (items) {
      assert.equal(input.properties.limit.maximum, 25)
      assert.equal(items.maxItems, 25)
    }
    for (const row of [item, items?.items].filter(Boolean)) {
      assert.deepEqual(Object.keys(row.properties).sort(), ['album','artist','editable','id','isPublic','kind','name'])
      assert.equal(row.additionalProperties, false)
      assert.deepEqual(row.required.sort(), Object.keys(row.properties).sort())
    }
  }
  assert.deepEqual(operations.append.input.required.sort(),
    ['artist','id','isPublic','revision','selectedName','songID','songName'])
  assert.equal(operations.append.input.properties.revision.minLength, 1)
  for (const id of ['createplaylist', 'append']) {
    assert.deepEqual(operations[id].output.properties.verified.enum, [true])
    assert.deepEqual(operations[id].output.properties.item.properties.kind.enum, ['playlist'])
  }
})

test('Packaging fails closed for broader callers, unreviewed routes and incompatible hosts', t => {
  const {dir,run} = project(t, runtime)
  const path = join(dir, 'component', manifest.connectors[0].entry)
  for (const change of [
    op => op.availability.push('agent'),
    op => op.input.properties.targetDeviceID = {type:'string'},
    op => op.effects.pop(),
    op => op.execution.action = 'read',
    op => op.input.additionalProperties = true,
    op => op.id = 'play'
  ]) {
    const copy = structuredClone(connector)
    change(copy.operations.find(op => op.id === 'append'))
    writeFileSync(path, JSON.stringify(copy))
    assert.match(run(['package'], 1).field, /^connector\/music.json#\/operations\//)
  }
  writeFileSync(path, JSON.stringify(connector))
  writeFileSync(join(dir, 'component/component.json'), JSON.stringify({...manifest, minAidesVersion:'0.8.0'}))
  assert.equal(run(['package'], 1).code, 'version')
})
