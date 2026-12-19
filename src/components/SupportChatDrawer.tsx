import { useEffect, useRef, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { MessageSquare, Send, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getDemoMessages, isDemoSessionActive, subscribeDemoStore } from '../lib/demoStore';
import { markThreadRead, sendSupportMessage } from '../lib/firestoreService';
import { formatDateTimePt, ROLE_LABELS, type SupportMessage, type UserProfile } from '../types';

interface SupportChatDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
}

const QUICK_PROMPTS = [
  'Qual é a previsão de conclusão da minha lavagem?',
  'Preciso de ajuda com faturação de frota B2B.',
  'Como posso alterar a matrícula ou horário agendado?',
];

export function SupportChatDrawer({ open, onClose, profile }: SupportChatDrawerProps) {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    if (isDemoSessionActive()) {
      const sync = () => {
        setMessages(getDemoMessages(profile.uid));
        void markThreadRead(profile.uid, 'client');
      };
      sync();
      return subscribeDemoStore(sync);
    }
    const path = `supportThreads/${profile.uid}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportMessage, 'id'>) })),
        );
        void markThreadRead(profile.uid, 'client');
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [open, profile.uid]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, open]);

  if (!open) return null;

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);
    try {
      await sendSupportMessage({
        threadUid: profile.uid,
        customerName: `${profile.firstName} ${profile.lastName}`,
        customerEmail: profile.email,
        senderUid: profile.uid,
        senderName: `${profile.firstName} ${profile.lastName}`,
        senderRole: 'client',
        content: text,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
      <div className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Suporte em Tempo Real
              </h2>
              <p className="text-xs text-slate-500">Ligação direta à equipa de operações</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar chat"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {messages.length === 0 ? (
            <div className="space-y-4 py-6">
              <p className="text-xs text-slate-600 text-center">
                Envie uma mensagem para falar com um operador em serviço.
              </p>
              <div className="space-y-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDraft(prompt)}
                    className="w-full text-left text-xs text-slate-700 bg-white border border-slate-200 hover:border-blue-400 rounded-lg p-3 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.senderUid === profile.uid;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm ${
                      isOwn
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
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-3.5 border-t border-slate-200 bg-white flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escreva a sua mensagem..."
            maxLength={1000}
            className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            className="inline-flex items-center justify-center px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            aria-label="Enviar mensagem"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
