import React, { useDeferredValue, useState } from 'react';
import {
  Search,
  Plus,
  Calendar,
  User,
  Trash2,
  Edit3,
  Globe,
  Clock,
  Link as LinkIcon,
  BookOpen,
  RotateCcw,
  LayoutGrid,
  List,
  FolderPlus,
} from 'lucide-react';
import type { BlogPost } from '../../types';
import { useTheme } from '../../context/use-theme';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { CategoryManagerModal } from '../common/CategoryManagerModal';
import { ArticleEditorModal, type SavedArticlePayload } from './ArticleEditorModal';
import {
  useAdminBlogsQuery,
  useAdminBlogCategoriesQuery,
  useCreateBlogCategoryMutation,
  useUpdateBlogCategoryMutation,
  useDeleteBlogCategoryMutation,
  useCreateBlogMutation,
  useUpdateBlogMutation,
  usePatchBlogStatusMutation,
  useDeleteBlogMutation,
  type AdminBlogListItem,
  type ListAdminBlogsParams,
  type CreateBlogPostInput,
  type UpdateBlogPostInput,
} from '../../api/blogs';

const PAGE_SIZE = 20;

type BlogStatusFilter = NonNullable<ListAdminBlogsParams['status']> | 'all';

const STATUS_FILTERS: { value: BlogStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'draft', label: 'Drafts' },
];

const toBackendStatus = (status: BlogPost['status']): 'draft' | 'scheduled' | 'published' =>
  status === 'Published' ? 'published' : status === 'Scheduled' ? 'scheduled' : 'draft';

const mapAdminBlogToBlogPost = (item: AdminBlogListItem): BlogPost => {
  const statusMap: Record<AdminBlogListItem['status'], BlogPost['status']> = {
    published: 'Published',
    draft: 'Draft',
    scheduled: 'Scheduled',
  };
  const publishedDate = item.publishedAt
    ? new Date(item.publishedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Draft';

  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    author: item.author.name,
    authorAvatar: item.author.avatarUrl || undefined,
    category: item.category.name,
    destination: item.destination?.name || undefined,
    publishedDate,
    views: item.viewsCount,
    readTime: `${item.readTimeMinutes} min read`,
    status: statusMap[item.status] || 'Draft',
    coverImage: item.coverUrl,
    coverImageAlt: item.coverAlt || undefined,
    excerpt: item.excerpt,
    tags: item.tags,
    seoTitle: item.seoTitle || undefined,
    metaDescription: item.metaDescription || undefined,
    canonicalUrl: item.canonicalUrl || undefined,
    focusKeywords: item.focusKeywords,
  };
};

export const BlogView: React.FC = () => {
  const { theme } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BlogStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const deferredSearch = useDeferredValue(searchQuery.trim());

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<BlogPost | null>(null);
  const [deleteTargetBlog, setDeleteTargetBlog] = useState<BlogPost | null>(null);

  const { data: blogsResponse, isLoading } = useAdminBlogsQuery({
    q: deferredSearch || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    categoryId: categoryFilter || undefined,
    page,
    limit: PAGE_SIZE,
  });
  const { data: blogCategories = [] } = useAdminBlogCategoriesQuery();

  const createMutation = useCreateBlogMutation();
  const updateMutation = useUpdateBlogMutation();
  const patchStatusMutation = usePatchBlogStatusMutation();
  const deleteMutation = useDeleteBlogMutation();
  const createCategoryMutation = useCreateBlogCategoryMutation();
  const updateCategoryMutation = useUpdateBlogCategoryMutation();
  const deleteCategoryMutation = useDeleteBlogCategoryMutation();

  const filteredBlogs: BlogPost[] = (blogsResponse?.data ?? []).map(mapAdminBlogToBlogPost);
  const totalArticles = blogsResponse?.meta.total ?? 0;
  const totalPages = Math.max(1, blogsResponse?.meta.totalPages ?? 1);
  const firstShown = filteredBlogs.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastShown = (page - 1) * PAGE_SIZE + filteredBlogs.length;

  const changeSearch = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const changeStatusFilter = (value: BlogStatusFilter) => {
    setStatusFilter(value);
    setPage(1);
  };

  const changeCategoryFilter = (value: string) => {
    setCategoryFilter(value);
    setPage(1);
  };

  const handleOpenWrite = () => {
    setEditingArticle(null);
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (article: BlogPost) => {
    setEditingArticle(article);
    setIsEditorOpen(true);
  };

  const handleSaveArticle = async (savedArticle: SavedArticlePayload) => {
    const articleInput: CreateBlogPostInput = {
      title: savedArticle.title,
      slug: savedArticle.slug,
      excerpt: savedArticle.excerpt,
      contentMarkdown: savedArticle.content ?? '',
      coverMediaId: savedArticle.coverMediaId ?? '',
      coverAlt: savedArticle.coverImageAlt || null,
      categoryId: savedArticle.categoryId ?? '',
      destinationId: savedArticle.destinationId ?? null,
      tags: savedArticle.tags ?? [],
      authorName: savedArticle.author,
      authorAvatarMediaId: savedArticle.authorAvatarMediaId,
      status: toBackendStatus(savedArticle.status),
      publishedAt: savedArticle.publishedAt,
      seoTitle: savedArticle.seoTitle || null,
      metaDescription: savedArticle.metaDescription || null,
      canonicalUrl: savedArticle.canonicalUrl || null,
      focusKeywords: savedArticle.focusKeywords ?? [],
    };

    if (editingArticle) {
      const updateInput: UpdateBlogPostInput = articleInput;
      await updateMutation.mutateAsync({ id: editingArticle.id, input: updateInput });
    } else {
      await createMutation.mutateAsync(articleInput);
    }
    setIsEditorOpen(false);
    setEditingArticle(null);
  };

  const handleTogglePostStatus = (post: BlogPost) => {
    const publishing = post.status !== 'Published';
    patchStatusMutation.mutate({
      id: post.id,
      input: {
        status: publishing ? 'published' : 'draft',
        publishedAt: publishing && post.status === 'Scheduled' ? new Date().toISOString() : undefined,
      },
    });
  };

  const handleDeleteArticle = (id: string) => {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        if (filteredBlogs.length === 1 && page > 1) {
          setPage(page - 1);
        }
      },
    });
  };

  if (isEditorOpen) {
    return (
      <ArticleEditorModal
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingArticle(null);
        }}
        article={editingArticle}
        onSave={handleSaveArticle}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <span>Travel Blog & Article Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Write and publish destination guides, manage tags, slug links, and Google search SEO metadata.
          </p>
        </div>

        <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsCategoryManagerOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] text-sm font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Manage Categories</span>
        </button>
        <button
          type="button"
          onClick={handleOpenWrite}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Write New Article</span>
        </button>
        </div>
      </div>

      <div
        className={`p-4 rounded-[4px] border ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title, excerpt, author or tag..."
              aria-label="Search articles"
              value={searchQuery}
              onChange={(e) => changeSearch(e.target.value)}
              className={`w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-[4px] border outline-none ${theme === 'dark'
                ? 'bg-slate-800 border-slate-700 text-white focus:border-blue-500'
                : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600'
                }`}
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => changeStatusFilter(e.target.value as BlogStatusFilter)}
              className="px-2.5 py-2 text-xs font-semibold rounded-[4px] border outline-none cursor-pointer bg-white border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
            >
              {STATUS_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => changeCategoryFilter(e.target.value)}
              className="px-2.5 py-2 text-xs font-semibold rounded-[4px] border outline-none cursor-pointer bg-white border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
            >
              <option value="">All categories</option>
              {blogCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {searchQuery && (
              <button
                type="button"
                onClick={() => changeSearch('')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 transition-colors cursor-pointer"
                title="Clear search"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}

            <div
              className={`flex items-center p-1 rounded-[4px] border ${theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-100 border-slate-200'
                }`}
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-[3px] transition-colors cursor-pointer ${viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                title="Grid View (Cards)"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-[3px] transition-colors cursor-pointer ${viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                title="List View (Table)"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div
          className={`rounded-[4px] border overflow-hidden shadow-xs ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
        >
          <div
            className={`px-4 py-3 border-b flex items-center justify-between gap-3 text-xs ${theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Travel Articles Directory
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500">{totalArticles} articles</span>
            </div>

            <div className="flex items-center gap-2 text-slate-500 text-[11px]">
              <span className="hidden sm:inline">Desktop High Density</span>
              <span>•</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Live SEO Synced</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr
                  className={`border-b text-[11px] font-bold uppercase tracking-wider ${theme === 'dark'
                    ? 'border-slate-800 bg-slate-800/60 text-slate-400'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                >
                  <th className="py-3.5 pl-4 pr-3 font-bold whitespace-nowrap text-left w-14">SL. NO.</th>
                  <th className="py-3.5 px-3 font-bold whitespace-nowrap text-left">ARTICLE / TITLE</th>
                  <th className="py-3.5 px-3 font-bold whitespace-nowrap text-left">CATEGORY</th>
                  <th className="py-3.5 px-3 font-bold whitespace-nowrap text-left">DESTINATION</th>
                  <th className="py-3.5 px-3 font-bold whitespace-nowrap text-left">AUTHOR</th>
                  <th className="py-3.5 px-3 font-bold whitespace-nowrap text-left">CREATED DATE</th>
                  <th className="py-3.5 px-3 font-bold whitespace-nowrap text-center">STATUS (TOGGLE)</th>
                  <th className="py-3.5 pl-3 pr-4 font-bold whitespace-nowrap text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
                {filteredBlogs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                      <p className="font-semibold text-base text-slate-600 dark:text-slate-300">
                        {isLoading ? 'Loading articles…' : 'No travel articles found'}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Try adjusting your search query or reset filters
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredBlogs.map((post, index) => (
                    <tr
                      key={post.id}
                      className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="py-3.5 pl-4 pr-3 whitespace-nowrap text-xs font-medium text-slate-400 dark:text-slate-500">
                        #{index + 1}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap max-w-[320px]">
                        <div className="flex items-center gap-3">
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            className="w-12 h-9 object-cover rounded-[4px] shrink-0 border border-slate-200 dark:border-slate-700"
                          />
                          <div className="min-w-0">
                            <div
                              onClick={() => handleOpenEdit(post)}
                              className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate cursor-pointer hover:text-blue-600 transition-colors"
                              title={post.title}
                            >
                              {post.title}
                            </div>
                            <div className="text-[11px] text-blue-600 dark:text-blue-400 font-mono truncate mt-0.5">
                              /blog/{post.slug || post.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          {post.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {post.destination ? (
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {post.destination}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">All India</span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {post.authorAvatar ? (
                            <img
                              src={post.authorAvatar}
                              alt={post.author}
                              className="w-6 h-6 rounded-full object-cover ring-1 ring-blue-500/20"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 flex items-center justify-center text-[10px] font-bold">
                              {post.author.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {post.author}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{post.publishedDate}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap text-center">
                        <button
                          type="button"
                          onClick={() => handleTogglePostStatus(post)}
                          className="inline-flex items-center gap-2 text-xs font-bold transition-all cursor-pointer hover:opacity-80 py-1"
                          title={`Click to switch status (Currently: ${post.status})`}
                        >
                          <span
                            className={`w-7 h-4 flex items-center rounded-full p-0.5 transition-colors ${post.status === 'Published'
                              ? 'bg-emerald-600 justify-end'
                              : 'bg-slate-300 dark:bg-slate-700 justify-start'
                              }`}
                          >
                            <span className="w-3 h-3 bg-white rounded-full shadow-xs" />
                          </span>
                          <span
                            className={
                              post.status === 'Published'
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-amber-600 dark:text-amber-400 font-medium'
                            }
                          >
                            {post.status}
                          </span>
                        </button>
                      </td>

                      <td className="py-3.5 pl-3 pr-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(post)}
                            className="px-2 py-1 rounded-[4px] text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:underline transition-colors cursor-pointer"
                            title="Edit Article"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetBlog(post)}
                            className="p-1 rounded-[4px] text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Delete Article"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            className={`px-4 py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
          >
            <div className="text-slate-500 text-xs">
              Showing <span className="font-bold text-slate-800 dark:text-slate-200">{firstShown}</span> to{' '}
              <span className="font-bold text-slate-800 dark:text-slate-200">{lastShown}</span> of{' '}
              <span className="font-bold text-slate-800 dark:text-slate-200">{totalArticles}</span> articles
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="px-2.5 py-1 rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="px-2.5 py-1 rounded-[4px] bg-blue-600 text-white text-xs font-bold shadow-xs">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages}
                className="px-2.5 py-1 rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBlogs.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400">
              <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
              <p className="font-semibold text-base text-slate-600 dark:text-slate-300">
                {isLoading ? 'Loading articles…' : 'No travel articles found'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search query or reset dropdown filters
              </p>
            </div>
          ) : (
            filteredBlogs.map((post) => (
              <article
                key={post.id}
                className={`rounded-[4px] border overflow-hidden flex flex-col justify-between transition-all ${theme === 'dark'
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200 shadow-xs'
                  }`}
              >
                <div>
                  <div className="relative h-44 overflow-hidden group">
                    <img
                      src={post.coverImage}
                      alt={post.coverImageAlt || post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                      <span>{post.category}</span>
                      {post.destination && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <span className="text-slate-600 dark:text-slate-400 font-medium">{post.destination}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        {post.authorAvatar ? (
                          <img
                            src={post.authorAvatar}
                            alt={post.author}
                            className="w-5 h-5 rounded-full object-cover ring-1 ring-blue-500/20"
                          />
                        ) : (
                          <User className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {post.author}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {post.publishedDate}
                        </span>
                        {post.readTime && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-0.5">
                              <Clock className="w-3 h-3" />
                              {post.readTime}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <h3
                      onClick={() => handleOpenEdit(post)}
                      className="font-bold text-base text-slate-900 dark:text-white line-clamp-2 leading-snug hover:text-blue-600 cursor-pointer"
                      title={post.title}
                    >
                      {post.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {post.excerpt}
                    </p>

                    <div className="flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 font-mono truncate">
                      <LinkIcon className="w-3 h-3 shrink-0" />
                      <span className="truncate">krikotrip.com/blog/{post.slug || post.id}</span>
                    </div>

                    {post.tags && post.tags.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {post.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-semibold px-1.5 py-0.2 rounded-[4px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          >
                            {tag}
                          </span>
                        ))}
                        {post.tags.length > 3 && (
                          <span className="text-[10px] text-slate-400 font-medium">
                            +{post.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {post.seoTitle && post.metaDescription && (
                      <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 pt-0.5">
                        <Globe className="w-3 h-3" />
                        <span>Google SEO Meta Configured</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePostStatus(post);
                    }}
                    className="inline-flex items-center gap-2 text-xs font-bold transition-all cursor-pointer hover:opacity-80 py-1"
                    title={`Click to switch status (Currently: ${post.status})`}
                  >
                    <span
                      className={`w-7 h-4 flex items-center rounded-full p-0.5 transition-colors ${post.status === 'Published'
                        ? 'bg-emerald-600 justify-end'
                        : 'bg-slate-300 dark:bg-slate-700 justify-start'
                        }`}
                    >
                      <span className="w-3 h-3 bg-white rounded-full shadow-xs" />
                    </span>
                    <span
                      className={
                        post.status === 'Published'
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : 'text-amber-600 dark:text-amber-400 font-medium'
                      }
                    >
                      {post.status}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(post)}
                      className="flex items-center gap-1  text-xs font-semibold text-blue-600      transition-colors cursor-pointer"
                      title="Edit article, tags, content & SEO meta"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Article</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTargetBlog(post)}
                      className="p-1.5 rounded-[4px] text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Delete Article"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {isCategoryManagerOpen && (
        <CategoryManagerModal
          title="Manage Blog Categories"
          itemLabel="Blog"
          contentNoun="articles"
          namePlaceholder="e.g. Travel Guides"
          categories={blogCategories}
          isSaving={createCategoryMutation.isPending || updateCategoryMutation.isPending}
          onClose={() => setIsCategoryManagerOpen(false)}
          onCreate={(input) => createCategoryMutation.mutateAsync(input)}
          onUpdate={(id, input) => updateCategoryMutation.mutateAsync({ id, input })}
          onDelete={(id) => deleteCategoryMutation.mutateAsync(id)}
        />
      )}

      <DeleteConfirmModal
        isOpen={!!deleteTargetBlog}
        onClose={() => setDeleteTargetBlog(null)}
        onConfirm={() => {
          if (deleteTargetBlog) {
            handleDeleteArticle(deleteTargetBlog.id);
          }
        }}
        itemType="Travel Article"
        itemName={deleteTargetBlog?.title}
        warningMessage="This article, its permalink, view counts, and Google SEO tags will be permanently deleted from the blog."
      />
    </div>
  );
};
