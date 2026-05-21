 import { useCallback, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const SORTABLE_COLUMNS = new Set(['code', 'model', 'year', 'price', 'description'])
const INITIAL_SORT = { key: 'created_at', direction: 'desc' }

function normalizeSearchValue(value) {
  return String(value ?? '').trim().toLowerCase()
}

function compareValues(aValue, bValue, direction) {
  const order = direction === 'asc' ? 1 : -1

  if (aValue == null && bValue == null) return 0
  if (aValue == null) return -1 * order
  if (bValue == null) return 1 * order

  if (typeof aValue === 'number' && typeof bValue === 'number') {
    if (aValue === bValue) return 0
    return aValue > bValue ? 1 * order : -1 * order
  }

  const left = String(aValue).toLowerCase()
  const right = String(bValue).toLowerCase()

  if (left === right) return 0
  return left > right ? 1 * order : -1 * order
}

function sortVehiclesList(list, sort) {
  return [...list].sort((a, b) => compareValues(a[sort.key], b[sort.key], sort.direction))
}

export function useVehicles() {
  const [vehicles, setVehicles] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [sort, setSort] = useState(INITIAL_SORT)
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [isMutating, setIsMutating] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState(
    isSupabaseConfigured ? 'checking' : 'error',
  )
  const [configError, setConfigError] = useState(
    isSupabaseConfigured
      ? ''
      : 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env, then restart dev server.',
  )

  const fetchVehicles = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      const message =
        'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env and restart the app.'
      setLoadError(message)
      setConfigError(message)
      setConnectionStatus('error')
      return { data: [], error: new Error(message) }
    }

    setConfigError('')

    setIsLoading(true)
    setLoadError('')

    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('id, code, model, year, price, description, created_at')
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      setVehicles(data ?? [])
      setConnectionStatus('connected')
      return { data: data ?? [], error: null }
    } catch (error) {
      let message = error?.message || 'Failed to load vehicles.'

      if (message.toLowerCase().includes('failed to fetch')) {
        message =
          'Cannot connect to Supabase. Check URL/key in .env, internet connection, and restart dev server after changing env values.'
      } else if (
        message.toLowerCase().includes('permission denied') ||
        message.toLowerCase().includes('row-level security') ||
        message.toLowerCase().includes('policy')
      ) {
        message =
          'Supabase RLS/policy error on vehicles table. Add SELECT/INSERT/UPDATE/DELETE policies for your client role.'
      } else if (message.toLowerCase().includes('relation') && message.toLowerCase().includes('vehicles')) {
        message =
          'Table "vehicles" was not found. Run schema.sql in Supabase SQL Editor to create the table.'
      }

      setLoadError(message)
      setConnectionStatus('error')
      return { data: [], error: new Error(message) }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const checkDuplicateCode = useCallback(async (code, ignoreVehicleId = null) => {
    if (!supabase) return false

    const normalizedCode = String(code).trim()
    if (!normalizedCode) return false

    let query = supabase.from('vehicles').select('id').eq('code', normalizedCode)

    if (ignoreVehicleId) {
      query = query.neq('id', ignoreVehicleId)
    }

    const { data, error } = await query.limit(1)

    if (error) {
      throw error
    }

    return (data ?? []).length > 0
  }, [])

  const createVehicle = useCallback(
    async (payload) => {
      if (!supabase) {
        throw new Error(
          'Supabase is not configured. Fill .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart.',
        )
      }

      setIsMutating(true)
      try {
        const duplicate = await checkDuplicateCode(payload.code)
        if (duplicate) {
          const duplicateError = new Error('Vehicle code already exists.')
          duplicateError.code = 'DUPLICATE_CODE'
          throw duplicateError
        }

        const { error } = await supabase.from('vehicles').insert([
          {
            code: payload.code.trim(),
            model: payload.model.trim(),
            year: Number(payload.year),
            price: Number(payload.price),
            description: payload.description?.trim() || null,
          },
        ])

        if (error) {
          throw error
        }

        await fetchVehicles()
      } finally {
        setIsMutating(false)
      }
    },
    [checkDuplicateCode, fetchVehicles],
  )

  const updateVehicle = useCallback(
    async (id, payload) => {
      if (!supabase) {
        throw new Error(
          'Supabase is not configured. Fill .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart.',
        )
      }

      setIsMutating(true)
      try {
        const duplicate = await checkDuplicateCode(payload.code, id)
        if (duplicate) {
          const duplicateError = new Error('Vehicle code already exists.')
          duplicateError.code = 'DUPLICATE_CODE'
          throw duplicateError
        }

        const { error } = await supabase
          .from('vehicles')
          .update({
            code: payload.code.trim(),
            model: payload.model.trim(),
            year: Number(payload.year),
            price: Number(payload.price),
            description: payload.description?.trim() || null,
          })
          .eq('id', id)

        if (error) {
          throw error
        }

        await fetchVehicles()
      } finally {
        setIsMutating(false)
      }
    },
    [checkDuplicateCode, fetchVehicles],
  )

  const deleteVehicle = useCallback(
    async (id) => {
      if (!supabase) {
        throw new Error(
          'Supabase is not configured. Fill .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart.',
        )
      }

      setIsMutating(true)
      try {
        const { error } = await supabase.from('vehicles').delete().eq('id', id)
        if (error) {
          throw error
        }

        await fetchVehicles()
      } finally {
        setIsMutating(false)
      }
    },
    [fetchVehicles],
  )

  const filteredVehicles = useMemo(() => {
    const query = normalizeSearchValue(searchTerm)
    const searched = !query
      ? vehicles
      : vehicles.filter((vehicle) => {
          const code = normalizeSearchValue(vehicle.code)
          const model = normalizeSearchValue(vehicle.model)
          const year = normalizeSearchValue(vehicle.year)
          return code.includes(query) || model.includes(query) || year.includes(query)
        })

    return sortVehiclesList(searched, sort)
  }, [vehicles, searchTerm, sort])

  const changeSort = useCallback((key) => {
    if (!SORTABLE_COLUMNS.has(key)) return

    setSort((prev) => {
      if (prev.key === key) {
        return {
          key,
          direction: prev.direction === 'asc' ? 'desc' : 'asc',
        }
      }

      return {
        key,
        direction: 'asc',
      }
    })
  }, [])

  return {
    vehicles,
    filteredVehicles,
    searchTerm,
    sort,
    isLoading,
    loadError,
    isMutating,
    connectionStatus,
    configError,
    setSearchTerm,
    fetchVehicles,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    changeSort,
  }
}
