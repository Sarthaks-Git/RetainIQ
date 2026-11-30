// React Query hooks: one per API endpoint. Components never call fetch directly.
import { useQuery, useMutation, keepPreviousData } from '@tanstack/react-query';
import { api, qs } from './client.js';

export const useHealth = () =>
  useQuery({ queryKey: ['health'], queryFn: ({ signal }) => api('/health', { signal }), refetchInterval: 15000, retry: false });

export const useDashboard = (split) =>
  useQuery({ queryKey: ['dashboard', split], queryFn: ({ signal }) => api(`/dashboard${qs({ split })}`, { signal }),
    placeholderData: keepPreviousData }); // switching split keeps the old numbers on screen, then they animate to the new ones

export const useCustomers = (params) =>
  useQuery({
    queryKey: ['customers', params],
    queryFn: ({ signal }) => api(`/customers${qs(params)}`, { signal }),
    placeholderData: keepPreviousData, // keep the old page visible while the next one loads
  });

export const useCustomer = (id) =>
  useQuery({ queryKey: ['customer', id], queryFn: ({ signal }) => api(`/customers/${encodeURIComponent(id)}`, { signal }), enabled: !!id });

export const useModels = () =>
  useQuery({ queryKey: ['models'], queryFn: ({ signal }) => api('/models', { signal }), staleTime: 5 * 60 * 1000 });

export const useScore = () => useMutation({ mutationFn: (features) => api('/score', { method: 'POST', body: { features } }) });

export const usePlanner = () => useMutation({ mutationFn: (params) => api('/planner', { method: 'POST', body: params }) });
