import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TRANSITIONS, moveRoute, returnRoute, needsAssignee } from '../src/pages/tasks/model/moveRoute.ts'

test('only hidden preparation and work steps can be crossed', () => {
  const visible = ['backlog', 'done']
  const steps = moveRoute('backlog', 'done', visible)
  assert.deepEqual(steps, ['todo', 'in_progress', 'done'])
  assert.ok(needsAssignee('backlog', steps))
  for (const shown of ['todo', 'in_progress']) {
    assert.equal(moveRoute('backlog', 'done', [...visible, shown]), null)
  }
  assert.deepEqual(moveRoute('todo', 'done', ['todo', 'done']), ['in_progress', 'done'])
  assert.deepEqual(moveRoute('backlog', 'todo', visible), ['todo'])
  assert.equal(moveRoute('backlog', 'blocked', ['backlog', 'blocked']), null)
})

test('every generated route follows direct edges, without automatic review or cancellation', () => {
  for (const from of Object.keys(TRANSITIONS)) {
    for (const to of Object.keys(TRANSITIONS)) {
      for (const path of [moveRoute(from, to, [from, to]), returnRoute(from, to)]) {
        if (!path) continue
        assert.equal(path.at(-1), to)
        assert.ok(path.slice(0, -1).every(s => ['todo', 'in_progress'].includes(s)))
        path.forEach((s, i) => assert.ok(TRANSITIONS[i ? path[i - 1] : from].includes(s)))
      }
    }
  }
})

test('return restores a status without replaying unnecessary steps', () => {
  assert.deepEqual(returnRoute('done', 'backlog'), ['backlog'])
  assert.deepEqual(returnRoute('cancelled', 'in_progress'), ['todo', 'in_progress'])
  assert.equal(returnRoute('cancelled', 'blocked'), null)
})
