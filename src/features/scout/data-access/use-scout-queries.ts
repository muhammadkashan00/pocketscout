import { useQuery } from '@tanstack/react-query'

import { fetchPrices, fetchReport, fetchTrending } from './scout-api'

export const useTokenReport = (address: string) =>
  useQuery({ queryFn: () => fetchReport(address), queryKey: ['report', address], staleTime: 30_000, retry: 1 })

export const useTrending = () =>
  useQuery({ queryFn: fetchTrending, queryKey: ['trending'], staleTime: 120_000, retry: 1 })

export const usePrices = (addresses: string[]) =>
  useQuery({
    enabled: addresses.length > 0,
    queryFn: () => fetchPrices(addresses),
    queryKey: ['prices', ...addresses],
    refetchInterval: 60_000,
    staleTime: 30_000,
  })
