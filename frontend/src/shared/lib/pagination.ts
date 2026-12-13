type Page<T> = {
  items: T[]
  page?: number
  size?: number
  total_pages?: number
  total_items?: number
  has_next?: boolean
}

// For local filtering and aggregation only. Tables should request individual pages.
export async function* pagesOf<T>(load: (page: number, size: number) => Promise<Page<T>>) {
  let loaded = 0
  const size = 100
  const seen = new Set<string>()
  for (let page = 1; ; page++) {
    const result = await load(page, size)
    if (result.page != null && result.page !== page) throw new Error('Unexpected page number')
    const batch = result.items
    if (batch.length) {
      const key = JSON.stringify(batch.map(item => (item as { id?: unknown })?.id ?? item))
      if (seen.has(key)) throw new Error('Repeated page')
      seen.add(key)
      loaded += batch.length
    }
    const more = result.has_next ?? (result.total_pages != null
      ? page < result.total_pages
      : result.total_items != null
        ? loaded < result.total_items
        : batch.length >= (result.size || size))
    yield batch
    if (!more) return
    if (!batch.length) throw new Error('Empty intermediate page')
  }
}

export async function collectPages<T>(load: (page: number, size: number) => Promise<Page<T>>) {
  const items: T[] = []
  for await (const batch of pagesOf(load)) items.push(...batch)
  return { items, total_items: items.length }
}
