// Last.fm user.getRecentTracks field model for synthetic replay only.
// A binding is an opaque test identity unique to one connection generation.
// Time is Unix UTC seconds, with a half-open [from, to) window.
export type Query = Readonly<{binding: string, from: number, to: number, page: number}>
type Track = Readonly<{artist: string, name: string}>
type Play = Track & Readonly<{utc: number}>
type Result =
  | {status: 'unavailable' | 'limited'}
  | {status: 'complete' | 'partial', recorded: readonly Play[], nowPlaying?: Track, next?: number}

export interface RecentTracksSource {
  read(query: Query): Promise<Result>
}

// The injected fixture supplies the binding separately from the payload.
// There is no network client, persistence, account lookup or write API.
type Replay = (query: Query) => Promise<{binding: string, status: number, body: unknown}>
type Fields = Record<string, unknown>
function fields(value: unknown): Fields | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Fields
}
function text(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim() && value.length <= 512 && !/\p{Cc}/u.test(value)
}
function integer(value: unknown): number {
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,15})$/.test(value)) return NaN
  return Number.isSafeInteger(Number(value)) ? Number(value) : NaN
}

export function syntheticSource(active: () => string | undefined, replay: Replay): RecentTracksSource {
  // One bounded scan. A fresh binding or window always starts on page 1.
  let scan: {binding: string, from: number, to: number, pages: number, next: number, seen: Set<string>} | undefined
  let busy = false
  const unavailable = {status: 'unavailable'} as const
  return {
    async read(query) {
      const {binding, from, to, page} = query
      if (scan && active() !== scan.binding) scan = undefined
      if (busy || !text(binding) || active() !== binding ||
          !Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < 0 || from >= to ||
          !Number.isInteger(page) || page < 1 || page > 32) return unavailable
      if (page === 1) scan = undefined
      else if (!scan || scan.binding !== binding || scan.from !== from || scan.to !== to || scan.next !== page)
        return unavailable

      busy = true
      try {
        const response = await replay({binding, from, to, page})
        if (active() !== binding || response.binding !== binding) {
          scan = undefined
          return unavailable
        }
        const body = fields(response.body)
        if (response.status === 429 || body?.error === 29) return {status: 'limited'}
        if (response.status !== 200 || !body || 'error' in body) return unavailable
        const recent = fields(body.recenttracks)
        const meta = fields(recent?.['@attr'])
        const pages = integer(meta?.totalPages)
        const rows = recent?.track
        if (!Array.isArray(rows) || rows.length > 201 || integer(meta?.page) !== page ||
            !Number.isFinite(pages) || (pages < page && !(pages === 0 && page === 1 && !rows.length)) ||
            (scan && scan.pages !== pages)) return unavailable

        const seen = scan?.seen ?? new Set<string>()
        const recorded: Play[] = []
        let partial = pages > 32
        let nowPlaying: Track | undefined
        for (const item of rows) {
          const row = fields(item)
          const artist = fields(row?.artist)?.['#text']
          const name = row?.name
          const playing = fields(row?.['@attr'])?.nowplaying
          if (!text(artist) || !text(name)) { partial = true; continue }
          if (playing === 'true') {
            if (page === 1 && !nowPlaying) nowPlaying = {artist, name}
            continue
          }
          const utc = integer(fields(row?.date)?.uts)
          if ((playing !== undefined && playing !== 'false') || !Number.isFinite(utc) || utc < from || utc >= to) {
            partial = true
            continue
          }
          const key = JSON.stringify([utc, artist, name])
          if (seen.has(key)) continue
          seen.add(key)
          recorded.push({artist, name, utc})
        }
        const more = page < pages && page < 32
        scan = more ? {binding, from, to, pages, next: page + 1, seen} : undefined
        return {status: partial ? 'partial' : 'complete', recorded,
          ...(nowPlaying && {nowPlaying}), ...(more && {next: page + 1})}
      } catch {
        return unavailable
      } finally {
        if (active() !== binding) scan = undefined
        busy = false
      }
    }
  }
}
