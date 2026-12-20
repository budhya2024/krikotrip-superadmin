import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '../lib/http'
import { queryKeys } from '../lib/query-keys'

export interface AdminGalleryItem {
  id: string
  title: string | null
  location: string | null
  imageMediaId: string
  imageUrl: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface SaveGalleryItemInput {
  imageMediaId: string
  title: string | null
  location: string | null
  isActive: boolean
}

export interface GalleryPageParams {
  page: number
  limit: number
}

export interface AdminGalleryListResult {
  data: AdminGalleryItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export async function fetchGalleryItems(params: GalleryPageParams): Promise<AdminGalleryListResult> {
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
  return (await http.get(`/admin/gallery?${query.toString()}`)) as AdminGalleryListResult
}

export async function createGalleryItem(input: SaveGalleryItemInput): Promise<AdminGalleryItem> {
  const res = (await http.post('/admin/gallery', input)) as { data: AdminGalleryItem }
  return res.data
}

export async function updateGalleryItem(id: string, input: SaveGalleryItemInput): Promise<AdminGalleryItem> {
  const res = (await http.put(`/admin/gallery/${id}`, input)) as { data: AdminGalleryItem }
  return res.data
}

export async function toggleGalleryItemStatus(id: string, isActive: boolean): Promise<AdminGalleryItem> {
  const res = (await http.patch(`/admin/gallery/${id}/status`, { isActive })) as { data: AdminGalleryItem }
  return res.data
}

export async function deleteGalleryItem(id: string): Promise<void> {
  await http.delete(`/admin/gallery/${id}`)
}

export function useGalleryItemsQuery(params: GalleryPageParams) {
  return useQuery({
    queryKey: queryKeys.gallery.list({ page: params.page, limit: params.limit }),
    queryFn: () => fetchGalleryItems(params),
  })
}

function useGalleryMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gallery.all })
    },
  })
}

export const useCreateGalleryItemMutation = () =>
  useGalleryMutation((input: SaveGalleryItemInput) => createGalleryItem(input))

export const useUpdateGalleryItemMutation = () =>
  useGalleryMutation(({ id, input }: { id: string; input: SaveGalleryItemInput }) => updateGalleryItem(id, input))

export const useToggleGalleryItemStatusMutation = () =>
  useGalleryMutation(({ id, isActive }: { id: string; isActive: boolean }) => toggleGalleryItemStatus(id, isActive))

export const useDeleteGalleryItemMutation = () => useGalleryMutation((id: string) => deleteGalleryItem(id))
