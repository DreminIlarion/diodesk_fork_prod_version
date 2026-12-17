import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collectPages, pagesOf } from '../src/shared/lib/pagination.ts'

for (const limit of [10, 20, 50, 100]) {
  test('finds last record when server returns ' + limit + ' rows per page', async () => {
    const source = Array.from({ length: 237 }, (_, id) => ({ id }))
    const calls = []
    const result = await collectPages(async (page, size) => {
      assert.ok(size <= 100)
      calls.push(page)
      return {
        page, items: source.slice((page - 1) * limit, page * limit),
        has_next: page * limit < source.length,
      }
    })
    assert.deepEqual(result.items, source)
    assert.equal(calls.length, Math.ceil(source.length / limit))
  })
}

test('supports page count, total count and empty results', async () => {
  for (const meta of [{ total_pages: 2 }, { total_items: 2 }]) {
    const result = await collectPages(async page => ({ items: [page], ...meta }))
    assert.deepEqual(result.items, [1, 2])
  }
  assert.deepEqual((await collectPages(async () => ({ items: [], has_next: false }))).items, [])
})

test('stops after the matching page', async () => {
  let count = 0
  for await (const batch of pagesOf(async page => ({ items: [page], has_next: true }))) {
    count++
    if (batch.includes(2)) break
  }
  assert.equal(count, 2)
})

test('fails on a repeated page or a failed request instead of returning partial results', async () => {
  await assert.rejects(collectPages(async () => ({ items: [{ id: 1 }], has_next: true })), /Repeated/)
  await assert.rejects(collectPages(async page => {
    if (page === 2) throw new Error('offline')
    return { items: [1], has_next: true }
  }), /offline/)
})
