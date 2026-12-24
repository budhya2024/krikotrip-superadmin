import React, { useDeferredValue, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Mail,
  Search,
  CheckCircle,
  Send,
  Trash2,
  Loader2,
} from 'lucide-react';
import {
  useContactMessageDetailQuery,
  useContactMessagesQuery,
  useDeleteContactMessageMutation,
  useSendContactReplyMutation,
} from '../../api/contacts';
import { useTheme } from '../../context/use-theme';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { PaginationBar } from '../common/PaginationBar';
import { LoadingState } from '../common/StateViews';
import { FOCUS_PARAM } from '../../lib/navigation';
import { formatTimeAgo } from '../../lib/time-ago';

const PAGE_SIZE = 20;
const REPLY_SUCCESS_MS = 3000;

export const ContactView: React.FC = () => {
  const { theme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search.trim());
  const [replyText, setReplyText] = useState('');
  const [replySentSuccess, setReplySentSuccess] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const { data: messagesResponse, isLoading } = useContactMessagesQuery({
    q: deferredSearch || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const messages = messagesResponse?.data ?? [];
  const meta = messagesResponse?.meta;
  const activeMessageId = searchParams.get(FOCUS_PARAM) ?? messages[0]?.id ?? null;

  const { data: messageDetail, isLoading: isDetailLoading } = useContactMessageDetailQuery(activeMessageId);
  const selectedMessage = messageDetail ?? messages.find((m) => m.id === activeMessageId);

  const sendReplyMutation = useSendContactReplyMutation();
  const deleteMutation = useDeleteContactMessageMutation();

  const setSelectedId = (id: string | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) {
        next.set(FOCUS_PARAM, id);
      } else {
        next.delete(FOCUS_PARAM);
      }
      return next;
    });
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedMessage) return;

    sendReplyMutation.mutate(
      { id: selectedMessage.id, body: replyText.trim() },
      {
        onSuccess: () => {
          setReplySentSuccess(true);
          setReplyText('');
          setTimeout(() => setReplySentSuccess(false), REPLY_SUCCESS_MS);
        },
      },
    );
  };

  const handleDeleteConfirm = () => {
    if (!selectedMessage) return;
    const idToDelete = selectedMessage.id;
    setSelectedId(messages.find((m) => m.id !== idToDelete)?.id ?? null);
    deleteMutation.mutate(idToDelete);
    setIsDeleteModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[550px]">
        <div
          className={`lg:col-span-5 rounded-[4px] border flex flex-col overflow-hidden ${theme === 'dark'
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
            }`}
        >
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search messages by name, email, or subject..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className={`w-full pl-9 pr-3 py-2 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[620px] divide-y divide-slate-100 dark:divide-slate-800/60">
            {isLoading ? (
              <LoadingState message="Loading messages..." className="py-10" />
            ) : messages.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">No messages found</div>
            ) : (
              messages.map((msg) => {
                const isSelected = activeMessageId === msg.id;
                return (
                  <div
                    key={msg.id}
                    onClick={() => setSelectedId(msg.id)}
                    className={`p-3.5 cursor-pointer transition-colors ${isSelected
                        ? theme === 'dark'
                          ? 'bg-slate-800/90 border-l-4 border-blue-500'
                          : 'bg-blue-50/80 border-l-4 border-blue-600'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {msg.name}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">{formatTimeAgo(msg.createdAt)}</span>
                    </div>

                    <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {msg.subject}
                    </h4>

                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                      {msg.message}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {meta && meta.totalPages > 1 && (
            <PaginationBar
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              pageSize={meta.limit}
              itemLabel="messages"
              onPageChange={setPage}
            />
          )}
        </div>

        <div
          className={`lg:col-span-7 rounded-[4px] border flex flex-col justify-between ${theme === 'dark'
              ? 'bg-slate-900 border-slate-800 text-white'
              : 'bg-white border-slate-200 text-slate-900'
            }`}
        >
          {selectedMessage ? (
            <div className="flex flex-col h-full justify-between">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-slate-500">
                      Received {formatTimeAgo(selectedMessage.createdAt)}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                    {selectedMessage.subject}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400 mt-1.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      From: {selectedMessage.name}
                    </span>
                    <span>•</span>
                    <a
                      href={`mailto:${selectedMessage.email}`}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      {selectedMessage.email}
                    </a>
                    <span>•</span>
                    <a
                      href={`tel:${selectedMessage.phoneCountryCode}${selectedMessage.phone}`}
                      className="hover:underline font-medium"
                    >
                      {selectedMessage.phoneCountryCode} {selectedMessage.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsDeleteModalOpen(true)}
                    className="p-1.5 rounded-[4px] text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Delete Message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 flex-1 text-sm text-slate-800 dark:text-slate-200 leading-relaxed overflow-y-auto">
                <div className="p-4 rounded-[4px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedMessage.message}
                </div>
              </div>

              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                {replySentSuccess && (
                  <div className="mb-2.5 p-2 rounded-[4px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    <span>Reply sent directly to {selectedMessage.email}</span>
                  </div>
                )}
                <form onSubmit={handleSendReply} className="space-y-2.5">
                  <textarea
                    rows={3}
                    placeholder={`Write your response to ${selectedMessage.name}...`}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className={`w-full p-3 text-sm rounded-[4px] border outline-none ${theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400 focus:border-blue-500'
                        : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-600'
                      }`}
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={sendReplyMutation.isPending}
                      className="flex items-center gap-2 px-4 py-2 rounded-[4px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {sendReplyMutation.isPending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Send Reply</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : activeMessageId && isDetailLoading ? (
            <LoadingState message="Loading message..." className="h-full" />
          ) : (
            <div className="p-10 text-center text-slate-400 flex flex-col items-center justify-center h-full">
              <Mail className="w-10 h-10 mb-2 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Select a customer message to view</p>
            </div>
          )}
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemType="Contact Message"
        itemName={selectedMessage ? `${selectedMessage.name} (${selectedMessage.subject})` : undefined}
        warningMessage="This message thread and all correspondence notes will be permanently deleted."
      />
    </div>
  );
};
