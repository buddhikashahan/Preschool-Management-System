'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useToast } from '@/components/ui/toast-context';
import { PageHeader } from '@/components/ui/page-header';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { dataService } from '@/lib/data-service';
import { Message, UserProfile } from '@/lib/types';
import {
  Send,
  MessageSquare,
  User,
  Search,
  Phone,
  Paperclip,
  Plus,
  Image as ImageIcon,
  FileText,
  X,
  CornerDownRight,
  Reply,
  Download,
  ExternalLink,
  Trash2,
  Check,
  CheckCheck,
  GraduationCap,
  School,
  Shield,
  Wifi,
} from 'lucide-react';

export default function TeacherMessagesPage() {
  const { showToast } = useToast();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedContact, setSelectedContact] = useState<UserProfile | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [newChatSearchQuery, setNewChatSearchQuery] = useState('');
  const [newChatRoleFilter, setNewChatRoleFilter] = useState('all');

  // Input & Reply States
  const [newMessageText, setNewMessageText] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Modals
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);
  const [confirmDeleteChat, setConfirmDeleteChat] = useState<UserProfile | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initial Load: Profiles & Current User
  useEffect(() => {
    Promise.all([
      dataService.getCurrentUser(),
      dataService.getProfiles(),
    ]).then(([profile, profiles]) => {
      setCurrentUser(profile);
      setAllProfiles(profiles);
    });
  }, []);

  const currentUserId = currentUser?.id || '';

  const getSenderId = (m: Message) => m.sender?.id || (m as any).sender_id;
  const getReceiverId = (m: Message) => m.receiver?.id || (m as any).receiver_id;

  // Real-Time SSE Event Stream Connection (Zero Polling!)
  useEffect(() => {
    if (!currentUserId) return;

    // Initial fetch of messages
    dataService.getMessages(currentUserId).then((initialMsgs) => {
      if (initialMsgs) setMessages(initialMsgs);
    });

    const sseUrl = `/api/messages/stream?userId=${encodeURIComponent(currentUserId)}`;
    const eventSource = new EventSource(sseUrl);

    eventSource.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data);
        if (!event || !event.type) return;

        if (event.type === 'message_sent') {
          const m = event.payload;
          const sId = getSenderId(m);
          const rId = getReceiverId(m);

          if (sId === currentUserId || rId === currentUserId) {
            setMessages((prev) => {
              const exists = prev.some((x) => x.id === m.id || (x.id.startsWith('temp-') && x.content === m.content));
              if (exists) {
                return prev.map((x) => (x.id === m.id || (x.id.startsWith('temp-') && x.content === m.content) ? m : x));
              }
              return [...prev, m];
            });

            // Mark message read immediately if current user is recipient & chat is open
            if (rId === currentUserId && selectedContact?.id === sId) {
              dataService.markMessagesAsRead(currentUserId, sId);
            }
          }
        } else if (event.type === 'messages_read') {
          const { currentUserId: readerId, contactId: authorId } = event.payload;
          if (authorId === currentUserId) {
            setMessages((prev) =>
              prev.map((m) => {
                if (getSenderId(m) === currentUserId && getReceiverId(m) === readerId) {
                  return { ...m, is_read: true };
                }
                return m;
              })
            );
          }
        } else if (event.type === 'chat_deleted') {
          const { userId: deletingUserId, contactId: otherUserId } = event.payload;
          if (deletingUserId === currentUserId) {
            setMessages((prev) =>
              prev.filter(
                (m) =>
                  !(
                    (getSenderId(m) === currentUserId && getReceiverId(m) === otherUserId) ||
                    (getSenderId(m) === otherUserId && getReceiverId(m) === currentUserId)
                  )
              )
            );
          }
        }
      } catch (err) {
        console.error('[SSE] Error processing event:', err);
      }
    };

    return () => {
      eventSource.close();
    };
  }, [currentUserId, selectedContact?.id]);

  // Mark unread messages as read when active contact thread opens
  useEffect(() => {
    if (selectedContact?.id && currentUserId) {
      dataService.markMessagesAsRead(currentUserId, selectedContact.id).then(() => {
        setMessages((prev) =>
          prev.map((m) => {
            if (getSenderId(m) === selectedContact.id && getReceiverId(m) === currentUserId) {
              return { ...m, is_read: true };
            }
            return m;
          })
        );
      });
    }
  }, [selectedContact?.id, currentUserId]);

  // Default selection for first messaged contact if none is selected
  useEffect(() => {
    if (selectedContact || allProfiles.length === 0 || messages.length === 0 || !currentUserId) return;
    const cUserIds = new Set<string>();
    messages.forEach((m) => {
      const sId = getSenderId(m);
      const rId = getReceiverId(m);
      if (sId && sId !== currentUserId) cUserIds.add(sId);
      if (rId && rId !== currentUserId) cUserIds.add(rId);
    });
    const messaged = allProfiles.filter((p) => p.id !== currentUserId && cUserIds.has(p.id));
    if (messaged.length > 0) {
      setSelectedContact(messaged[0]);
    }
  }, [allProfiles, messages, currentUserId, selectedContact]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedContact]);

  // Extract set of user IDs with whom messages exist
  const chattedUserIds = new Set<string>();
  messages.forEach((m) => {
    const sId = getSenderId(m);
    const rId = getReceiverId(m);
    if (sId && sId !== currentUserId) chattedUserIds.add(sId);
    if (rId && rId !== currentUserId) chattedUserIds.add(rId);
  });

  // Only show messaged contacts (+ currently selected contact if user just started a new chat)
  const messagedContacts = allProfiles.filter(
    (p) => p.id !== currentUserId && (chattedUserIds.has(p.id) || selectedContact?.id === p.id)
  );

  // Active Thread
  const conversationMessages = messages.filter(
    (m) =>
      (getSenderId(m) === currentUserId && getReceiverId(m) === selectedContact?.id) ||
      (getSenderId(m) === selectedContact?.id && getReceiverId(m) === currentUserId)
  );

  // Left Panel Search Filter
  const filteredContacts = messagedContacts.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      (c.title || '').toLowerCase().includes(q)
    );
  });

  // Modal User Search Filter
  const filteredNewChatProfiles = allProfiles.filter((p) => {
    if (p.id === currentUserId) return false;
    const q = newChatSearchQuery.toLowerCase();
    const matchSearch =
      p.full_name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q) ||
      (p.title || '').toLowerCase().includes(q);

    const matchRole =
      newChatRoleFilter === 'all' || p.role === newChatRoleFilter;

    return matchSearch && matchRole;
  });

  // Select File Attachment
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachmentFile(file);
    if (file.type.startsWith('image/')) {
      setAttachmentPreview(URL.createObjectURL(file));
    } else {
      setAttachmentPreview(null);
    }
  };

  const removeAttachment = () => {
    setAttachmentFile(null);
    setAttachmentPreview(null);
  };

  // Handle Send Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessageText.trim() && !attachmentFile) || !selectedContact || isSending) return;

    setIsSending(true);
    let textToSend = newMessageText.trim();

    // Attach reply quote prefix if replying
    if (replyToMessage) {
      const replySender = replyToMessage.sender?.full_name || 'User';
      const cleanReplySnippet = replyToMessage.content
        .replace(/^\[Replying to[\s\S]*?\n\n/, '')
        .slice(0, 70);
      textToSend = `[Replying to ${replySender}: "${cleanReplySnippet}..."]\n\n${textToSend}`;
    }

    setNewMessageText('');
    setReplyToMessage(null);

    const senderProfile: UserProfile = currentUser || {
      id: currentUserId,
      email: 'user@prathibha.lk',
      full_name: 'System User',
      role: 'teacher',
      phone: '',
      avatar_url: '',
    };

    // Optimistic local state update
    const optimisticMsg: Message = {
      id: `temp-${Date.now()}`,
      sender: senderProfile,
      receiver: selectedContact,
      content: textToSend,
      created_at: new Date().toISOString(),
      is_read: false,
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      let attachmentUrl: string | null = null;
      if (attachmentFile) {
        attachmentUrl = await dataService.uploadFileToStorage(attachmentFile, 'documents', 'chat-attachments');
        if (!attachmentUrl && attachmentPreview) {
          attachmentUrl = attachmentPreview;
        }
      }

      const sent = await dataService.sendMessage(senderProfile, selectedContact, textToSend, attachmentUrl);
      if (sent) {
        setMessages((prev) => prev.map((m) => (m.id === optimisticMsg.id ? sent : m)));
        setAttachmentFile(null);
        setAttachmentPreview(null);
      } else {
        showToast('Send Error', 'Message could not be delivered.', 'error');
      }
    } finally {
      setIsSending(false);
    }
  };

  // Handle Delete Conversation Thread for Current User Only
  const handleDeleteChatConfirm = async () => {
    if (!confirmDeleteChat || !currentUserId) return;
    const ok = await dataService.deleteConversation(currentUserId, confirmDeleteChat.id);
    if (ok) {
      showToast('Chat Removed', `Removed conversation thread with ${confirmDeleteChat.full_name} for your account.`, 'info');
      setMessages((prev) =>
        prev.filter(
          (m) =>
            !(
              (getSenderId(m) === currentUserId && getReceiverId(m) === confirmDeleteChat.id) ||
              (getSenderId(m) === confirmDeleteChat.id && getReceiverId(m) === currentUserId)
            )
        )
      );
      if (selectedContact?.id === confirmDeleteChat.id) {
        setSelectedContact(null);
      }
    } else {
      showToast('Delete Failed', 'Could not delete conversation.', 'error');
    }
    setConfirmDeleteChat(null);
  };

  // Render message content with Quoted Reply & Attachment links
  const renderMessageContent = (content: string) => {
    let mainText = content;
    let attachmentUrl: string | null = null;
    let replyQuote: { sender: string; snippet: string } | null = null;

    // Check Attachment tag
    const attachMatch = mainText.match(/^([\s\S]*)\n?\[Attachment:\s*([^\]]+)\]$/);
    if (attachMatch) {
      mainText = attachMatch[1].trim();
      attachmentUrl = attachMatch[2].trim();
    }

    // Check Reply Quote prefix tag
    const replyMatch = mainText.match(/^\[Replying to ([^:]+):\s*"([\s\S]*?)"\]\n\n([\s\S]*)$/);
    if (replyMatch) {
      replyQuote = {
        sender: replyMatch[1],
        snippet: replyMatch[2],
      };
      mainText = replyMatch[3];
    }

    const isImg = attachmentUrl
      ? attachmentUrl.startsWith('data:image') ||
        attachmentUrl.includes('.jpg') ||
        attachmentUrl.includes('.jpeg') ||
        attachmentUrl.includes('.png') ||
        attachmentUrl.includes('.webp')
      : false;

    return (
      <div className="space-y-2">
        {/* Reply Quote Banner inside bubble */}
        {replyQuote && (
          <div className="p-2 rounded-xl bg-black/10 dark:bg-white/10 border-l-4 border-amber-400 text-[11px] space-y-0.5 my-1">
            <span className="font-bold opacity-90 block">Replying to {replyQuote.sender}</span>
            <span className="italic opacity-80 block truncate">"{replyQuote.snippet}"</span>
          </div>
        )}

        {/* Text Body */}
        {mainText && <p className="leading-relaxed whitespace-pre-wrap">{mainText}</p>}

        {/* Media / Attachment Previews */}
        {attachmentUrl && (
          <div className="pt-1">
            {isImg ? (
              <div
                onClick={() => setPreviewMediaUrl(attachmentUrl)}
                className="group relative rounded-2xl overflow-hidden border border-white/20 shadow-sm cursor-pointer max-w-[240px] max-h-[180px] bg-slate-950"
              >
                <img
                  src={attachmentUrl}
                  alt="Attachment Preview"
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1">
                  <Search className="w-4 h-4" /> Expand Image
                </div>
              </div>
            ) : (
              <a
                href={attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 font-bold text-xs transition-all border border-white/20"
              >
                <FileText className="w-4 h-4 text-indigo-400" />
                <span className="truncate max-w-[180px]">View Attached Document</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>
            )}
          </div>
        )}
      </div>
    );
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return Shield;
      case 'manager':
        return School;
      case 'teacher':
        return GraduationCap;
      default:
        return User;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        icon={MessageSquare}
        title="Direct Messenger Hub"
        subtitle="Real-time instant messaging with active staff, teachers, managers, and parents"
        actions={
          <button
            onClick={() => setIsNewChatModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Start New Chat
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Contacts Panel (Messaged Users Only) */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3 flex flex-col h-[580px]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search active messaged contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-indigo-500 transition-all text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between px-2 pt-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Messaged Users ({filteredContacts.length})
            </h3>
            <span className="flex items-center gap-1 text-[10px] text-emerald-500 font-bold">
              <Wifi className="w-3 h-3 animate-pulse" /> Live Stream
            </span>
          </div>

          {/* Contacts List */}
          <div className="space-y-1.5 flex-1 overflow-y-auto pr-1">
            {filteredContacts.length > 0 ? (
              filteredContacts.map((c) => {
                // Get last message in thread
                const userThread = messages.filter(
                  (m) =>
                    (getSenderId(m) === currentUserId && getReceiverId(m) === c.id) ||
                    (getSenderId(m) === c.id && getReceiverId(m) === currentUserId)
                );
                const lastMsg = userThread[userThread.length - 1];
                const unread = userThread.filter(
                  (m) => getSenderId(m) === c.id && getReceiverId(m) === currentUserId && !m.is_read
                ).length;
                const isSelected = selectedContact?.id === c.id;
                const RoleIcon = getRoleIcon(c.role);

                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedContact(c)}
                    className={`w-full p-3 rounded-2xl text-left flex items-center gap-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                        : 'bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={c.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                        alt={c.full_name}
                        className="w-10 h-10 rounded-full object-cover border border-white/20"
                      />
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-900 dark:bg-slate-100 flex items-center justify-center text-[8px]">
                        <RoleIcon className={`w-2.5 h-2.5 ${isSelected ? 'text-indigo-600' : 'text-slate-500'}`} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between mb-0.5">
                        <h4 className={`text-xs font-bold truncate ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                          {c.full_name}
                        </h4>
                        {lastMsg && (
                          <span className={`text-[9px] font-mono ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                            {new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className={`text-[11px] truncate ${isSelected ? 'text-indigo-100 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                        {lastMsg
                          ? lastMsg.content.replace(/^\[Replying to[\s\S]*?\n\n/, '').replace(/\[Attachment:[\s\S]*/, '📷 [Attachment]')
                          : c.title || c.email}
                      </p>
                    </div>

                    {unread > 0 && (
                      <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-12 text-center text-slate-400 space-y-2">
                <MessageSquare className="w-10 h-10 opacity-20 text-indigo-500" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">No active messaged users.</p>
                <p className="text-[11px] opacity-70">Click "Start New Chat" above to search users and send a message.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Chat Thread Panel */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm flex flex-col h-[580px]">
          {selectedContact ? (
            <>
              {/* Active Contact Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedContact.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                    alt={selectedContact.full_name}
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {selectedContact.full_name}
                      <span className="px-2 py-0.5 rounded-full text-[9px] uppercase font-extrabold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                        {selectedContact.role}
                      </span>
                    </h3>
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{selectedContact.email}</span>
                      {selectedContact.phone && (
                        <span className="flex items-center gap-1">
                          · <Phone className="w-3 h-3" /> {selectedContact.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteChat(selectedContact)}
                  className="px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Delete Conversation Thread for your account"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Delete Chat</span>
                </button>
              </div>

              {/* Message Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {conversationMessages.length > 0 ? (
                  conversationMessages.map((msg) => {
                    const isMe = getSenderId(msg) === currentUserId;
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} group`}>
                        <div className="relative max-w-[78%]">
                          <div
                            className={`p-3.5 rounded-2xl text-xs space-y-1 shadow-2xs ${
                              isMe
                                ? 'bg-indigo-600 text-white rounded-br-none'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-none'
                            }`}
                          >
                            {!isMe && (
                              <div className="font-bold text-[10px] opacity-80 mb-0.5">
                                {msg.sender?.full_name}
                              </div>
                            )}

                            {renderMessageContent(msg.content)}

                            <div className="flex items-center justify-between gap-4 pt-1">
                              <button
                                type="button"
                                onClick={() => setReplyToMessage(msg)}
                                className={`inline-flex items-center gap-1 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${
                                  isMe ? 'text-indigo-200 hover:text-white' : 'text-slate-400 hover:text-indigo-600'
                                }`}
                              >
                                <Reply className="w-3 h-3" /> Reply
                              </button>

                              <div className="flex items-center gap-1 text-[10px] font-mono opacity-80">
                                <span>
                                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                {isMe && (
                                  <span title={msg.is_read ? 'Read by recipient' : 'Sent / Delivered'}>
                                    {msg.is_read ? (
                                      <CheckCheck className="w-3.5 h-3.5 text-sky-300 dark:text-sky-400 font-extrabold" />
                                    ) : (
                                      <Check className="w-3.5 h-3.5 opacity-70" />
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <MessageSquare className="w-12 h-12 mb-2 opacity-20 text-indigo-500" />
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      No previous conversation with {selectedContact.full_name}.
                    </p>
                    <p className="text-[11px] opacity-70 mt-1">Type a message below to begin chatting.</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Replying Banner Box */}
              {replyToMessage && (
                <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/80 flex items-center justify-between text-xs mt-3">
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <CornerDownRight className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300 block">
                        Replying to {replyToMessage.sender?.full_name || 'User'}
                      </span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate block">
                        "{replyToMessage.content.replace(/^\[Replying to[\s\S]*?\n\n/, '').slice(0, 80)}"
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyToMessage(null)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Attachment Preview Bar */}
              {attachmentFile && (
                <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between mt-2 text-xs">
                  <div className="flex items-center gap-2">
                    {attachmentPreview ? (
                      <img src={attachmentPreview} alt="Preview" className="w-8 h-8 rounded-lg object-cover" />
                    ) : (
                      <FileText className="w-5 h-5 text-indigo-600" />
                    )}
                    <span className="font-bold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
                      {attachmentFile.name}
                    </span>
                  </div>
                  <button type="button" onClick={removeAttachment} className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Input Form */}
              <form onSubmit={handleSendMessage} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 mt-3">
                <label
                  title="Attach File or Image"
                  className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                  <input type="file" onChange={handleFileSelect} className="hidden" />
                </label>

                <input
                  type="text"
                  placeholder={`Message ${selectedContact.full_name}...`}
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs focus:outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-white"
                />

                <button
                  type="submit"
                  disabled={(!newMessageText.trim() && !attachmentFile) || isSending}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 disabled:opacity-50 transition-all cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" /> {isSending ? 'Sending...' : 'Send'}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <User className="w-12 h-12 mb-2 opacity-20 text-indigo-500" />
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Select a contact to view conversation</p>
            </div>
          )}
        </div>
      </div>

      {/* Start New Chat Modal with User Search & Role Filtering */}
      <Modal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        title="Start New Conversation"
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs font-medium">
          {/* User Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search user by name, email, or role..."
              value={newChatSearchQuery}
              onChange={(e) => setNewChatSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-indigo-500 transition-all text-slate-900 dark:text-white"
            />
          </div>

          {/* Role Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: 'all', label: 'All Users' },
              { id: 'parent', label: 'Parents' },
              { id: 'teacher', label: 'Teachers' },
              { id: 'manager', label: 'Managers' },
              { id: 'admin', label: 'Admins' },
            ].map((rf) => (
              <button
                key={rf.id}
                type="button"
                onClick={() => setNewChatRoleFilter(rf.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  newChatRoleFilter === rf.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {rf.label}
              </button>
            ))}
          </div>

          {/* User List */}
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {filteredNewChatProfiles.length > 0 ? (
              filteredNewChatProfiles.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedContact(p);
                    setIsNewChatModalOpen(false);
                    setNewChatSearchQuery('');
                  }}
                  className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-left flex items-center justify-between transition-all cursor-pointer border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={p.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                      alt={p.full_name}
                      className="w-10 h-10 rounded-full object-cover border border-white/20"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">{p.full_name}</h4>
                      <p className="text-[10px] text-slate-400">{p.email}</p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-[10px] uppercase font-extrabold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    {p.role}
                  </span>
                </button>
              ))
            ) : (
              <div className="p-8 text-center text-slate-400 italic">
                No users found matching "{newChatSearchQuery}".
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Full-Screen Media Lightbox Modal */}
      {previewMediaUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewMediaUrl(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-3xl p-2 border border-slate-800 overflow-hidden flex flex-col items-center">
            <button
              onClick={() => setPreviewMediaUrl(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white hover:bg-rose-600 transition-colors z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewMediaUrl} alt="Full Preview" className="max-w-full max-h-[80vh] object-contain rounded-2xl" />
            <div className="pt-3 flex items-center gap-4 text-xs font-bold text-white">
              <a
                href={previewMediaUrl}
                download="attachment-image"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <Download className="w-4 h-4" /> Download Original Image
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Delete Conversation Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteChat)}
        onClose={() => setConfirmDeleteChat(null)}
        onConfirm={handleDeleteChatConfirm}
        title="Delete Conversation Thread?"
        message={`Are you sure you want to delete the chat thread with "${confirmDeleteChat?.full_name}" for your account? The other user will retain their chat history.`}
        confirmText="Delete Chat for Me"
        variant="danger"
      />
    </div>
  );
}
