import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { MessageItem, StudentProfile } from '../types';
import { apiRequest } from '../utils/api';
import { formatRelativeTime } from '../utils/helpers';

interface PeerSummary {
  peerId: number;
  peerName: string;
  peerUsn: string;
  peerCollege: string;
}

export function MessagesPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [searchParams] = useSearchParams();
  const initialPeer = Number(searchParams.get('peer')) || null;

  const [peers, setPeers] = useState<PeerSummary[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<number | null>(initialPeer);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const data = await apiRequest<{ conversations: PeerSummary[] }>(
          '/messages/direct/conversations'
        );
        let list = data.conversations;

        if (initialPeer && !list.some((p) => p.peerId === initialPeer)) {
          const s = await apiRequest<{ student: StudentProfile }>(`/students/${initialPeer}`);
          list = [
            {
              peerId: s.student.userId,
              peerName: s.student.name,
              peerUsn: s.student.usn,
              peerCollege: s.student.collegeShortName,
            },
            ...list,
          ];
        }
        setPeers(list);
        if (!selectedPeerId && list.length > 0) {
          setSelectedPeerId(list[0].peerId);
        }
      } catch {
        setPeers([]);
      }
    };
    loadConversations();
  }, [initialPeer]);

  useEffect(() => {
    if (!selectedPeerId) return;
    apiRequest<{ messages: MessageItem[] }>(`/messages/direct/${selectedPeerId}`)
      .then((d) => setMessages(d.messages))
      .catch(() => setMessages([]));
  }, [selectedPeerId]);

  useEffect(() => {
    if (!socket) return;
    const handler = (msg: MessageItem) => {
      if (
        (msg.senderId === selectedPeerId && msg.receiverId === user?.userId) ||
        (msg.senderId === user?.userId && msg.receiverId === selectedPeerId)
      ) {
        setMessages((prev) =>
          prev.some((m) => m.messageId === msg.messageId) ? prev : [...prev, msg]
        );
      }
    };
    socket.on('direct:message', handler);
    return () => {
      socket.off('direct:message', handler);
    };
  }, [socket, selectedPeerId, user?.userId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeerId || !text.trim()) return;
    try {
      const res = await apiRequest<{ message: MessageItem }>(
        `/messages/direct/${selectedPeerId}`,
        {
          method: 'POST',
          body: JSON.stringify({ content: text }),
        }
      );
      setMessages((prev) =>
        prev.some((m) => m.messageId === res.message.messageId)
          ? prev
          : [...prev, res.message]
      );
      setText('');
    } catch {
      // Ignore error
    }
  };

  return (
    <div className="teamup-container py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-slate-900">Direct Messages</h1>

      <div className="grid h-[560px] overflow-hidden rounded-3xl border border-slate-200 bg-white md:grid-cols-3">
        <aside className="border-r border-slate-200 p-4 overflow-y-auto">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Conversations
          </h2>
          {peers.length === 0 ? (
            <p className="text-xs text-slate-500">
              No direct chats yet. Open any student profile and click Message to start!
            </p>
          ) : (
            <div className="space-y-1.5">
              {peers.map((p) => (
                <button
                  key={p.peerId}
                  type="button"
                  onClick={() => setSelectedPeerId(p.peerId)}
                  className={`w-full rounded-xl p-3 text-left transition ${
                    selectedPeerId === p.peerId
                      ? 'bg-sky-50 text-[#0f4c81]'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="text-sm font-bold">{p.peerName}</div>
                  <div className="text-[11px] text-slate-500">
                    {p.peerUsn} • {p.peerCollege}
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="flex flex-col md:col-span-2">
          {!selectedPeerId ? (
            <div className="flex flex-1 flex-col items-center justify-center text-slate-400">
              <MessageSquare className="mb-2 h-8 w-8" />
              <p className="text-sm">Select a conversation to view messages</p>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {messages.map((m) => {
                  const isMine = m.senderId === user?.userId;
                  return (
                    <div
                      key={m.messageId}
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                        isMine
                          ? 'ml-auto bg-[#0f4c81] text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div className="mb-0.5 flex items-center justify-between gap-4 text-[10px] opacity-75">
                        <span className="font-semibold">{m.senderName}</span>
                        <span>{formatRelativeTime(m.sentAt)}</span>
                      </div>
                      <p>{m.content}</p>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-4">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type a direct message..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0f4c81] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b3a63]"
                >
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
