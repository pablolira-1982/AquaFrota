import { useEffect, useRef, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { MessageSquare, Send } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getDemoMessages, isDemoSessionActive, subscribeDemoStore } from '../lib/demoStore';
import { markThreadRead, sendSupportMessage } from '../lib/firestoreService';
import {
  formatDateTimePt,
  ROLE_LABELS,
  type Booking,
  type SupportMessage,
  type SupportThread,
  type UserProfile,
} from '../types';

interface OpsSupportInboxProps {
  profile: UserProfile;
  threads: SupportThread[];
  allBookings: Booking[];
}

export function OpsSupportInbox({ profile, threads, allBookings }: OpsSupportInboxProps) {
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(
    () => threads[0]?.id ?? null,
  );
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const activeThread =
    threads.find((t) => t.id === selectedThreadId) ?? threads[0] ?? null;

  useEffect(() => {
    if (!activeThread) {
      setMessages([]);
      return;
    }
    if (isDemoSessionActive()) {
      const sync = () => {
        setMessages(getDemoMessages(activeThread.id));
        if (activeThread.unreadByStaff) {
          void markThreadRead(activeThread.id, profile.role);
        }
      };
      sync();
      return subscribeDemoStore(sync);
    }
    const path = `supportThreads/${activeThread.id}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(120));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportMessage, 'id'>) })),
        );
        if (activeThread.unreadByStaff) {
          void markThreadRead(activeThread.id, profile.role);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [activeThread?.id, activeThread?.unreadByStaff, profile.role]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !reply.trim() || sending) return;
    const text = reply.trim();
    setReply('');
    setSending(true);
    try {
      await sendSupportMessage({
        threadUid: activeThread.id,
        customerName: activeThread.customerName,
        customerEmail: activeThread.customerEmail,
        senderUid: profile.uid,
        senderName: `${profile.firstName} ${profile.lastName}`,
        senderRole: profile.role,
        content: text,
      });
    } finally {
      setSending(false);
    }
  };

  const customerBookings = activeThread
    ? allBookings.filter((b) => b.customerUid === activeThread.customerUid).slice(0, 3)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">Atendimento ao Cliente</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Chat Integrado de Suporte em Tempo Real
        </h1>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left Threads List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Conversas ({threads.length})
            </span>
          </div>

          {threads.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Ainda não existem mensagens de clientes no suporte.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 overflow-y-auto max-h-[500px]">
              {threads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setSelectedThreadId(thread.id)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {thread.customerName}
                      </span>
                      {thread.unreadByStaff && (
                        <span className="text-[11px] font-semibold text-blue-700 shrink-0">
                          Nova
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-1">{thread.lastMessage}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {formatDateTimePt(thread.updatedAt)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Conversation Pane */}
        <div className="lg:col-span-8 flex flex-col">
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300" />
              <p className="text-sm font-medium text-slate-700">Selecione uma conversa</p>
              <p className="text-xs max-w-sm">
                As mensagens enviadas pelos clientes no portal aparecem aqui instantaneamente.
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    {activeThread.customerName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activeThread.customerEmail ?? 'Cliente registado'}
                  </p>
                </div>
                {customerBookings.length > 0 && (
                  <div className="text-xs text-slate-600 font-mono">
                    Última matrícula: {customerBookings[0].licensePlate} ({customerBookings[0].status})
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 max-h-[400px]">
                {messages.map((msg) => {
                  const isStaffMsg = msg.senderRole !== 'client';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isStaffMsg ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm ${
                          isStaffMsg
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-900'
                        }`}
                      >
                        <p className="text-[11px] opacity-75 mb-0.5">
                          {msg.senderName} · {ROLE_LABELS[msg.senderRole]}
                        </p>
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {formatDateTimePt(msg.createdAt)}
                      </span>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <form onSubmit={handleSend} className="p-3.5 border-t border-slate-200 bg-white flex gap-2">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Responder ao cliente em tempo real..."
                  maxLength={1000}
                  className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={!reply.trim() || sending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  Enviar
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
