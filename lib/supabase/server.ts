interface QueryFilters {
  [key: string]: string | number | boolean | null | undefined
}

function getEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function buildUrl(path: string, params?: Record<string, string>) {
  const base = getEnv('NEXT_PUBLIC_SUPABASE_URL')
  const url = new URL(`/rest/v1/${path}`, base)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value)
    }
  }
  return url
}

function toFilterValue(value: string | number | boolean | null | undefined): string {
  if (value === null) return 'is.null'
  if (value === undefined) return 'is.null'
  if (typeof value === 'boolean') return `eq.${value}`
  return `eq.${value}`
}

async function request<T>(method: string, path: string, options?: { params?: Record<string, string>; body?: unknown; prefer?: string }): Promise<T> {
  const key = getEnv('SUPABASE_SERVICE_ROLE_KEY')
  const response = await fetch(buildUrl(path, options?.params), {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: options?.prefer ?? 'return=representation',
    },
    body: options?.body ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Supabase error ${response.status}: ${text}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export const supabaseRest = {
  async select<T>(table: string, select: string, filters?: QueryFilters, order?: { column: string; ascending?: boolean }) {
    const params: Record<string, string> = { select }

    if (filters) {
      for (const [key, value] of Object.entries(filters)) {
        params[key] = toFilterValue(value)
      }
    }

    if (order) {
      params.order = `${order.column}.${order.ascending === false ? 'desc' : 'asc'}`
    }

    return request<T[]>('GET', table, { params })
  },

  async insert<T>(table: string, body: unknown) {
    return request<T[]>('POST', table, { body })
  },

  async update<T>(table: string, body: unknown, filters: QueryFilters) {
    const params: Record<string, string> = {}
    for (const [key, value] of Object.entries(filters)) {
      params[key] = toFilterValue(value)
    }
    return request<T[]>('PATCH', table, { params, body })
  },

  async delete(table: string, filters: QueryFilters) {
    const params: Record<string, string> = {}
    for (const [key, value] of Object.entries(filters)) {
      params[key] = toFilterValue(value)
    }
    return request<unknown>('DELETE', table, { params, prefer: 'return=minimal' })
  },
}
