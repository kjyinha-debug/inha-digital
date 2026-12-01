import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  MapPin,
  MoreVertical,
  Plus,
  Send,
  Share2,
  Zap,
} from 'lucide-react';
import {
  fetchChatMessages,
  sendChatMessage,
  supabase,
} from '../lib/supabase';
import { ChatMessage, Listing, StudentProfile } from '../types/marketplace';
import { SafeImage, formatKrw } from './BrandEmblem';

interface ChatScreenProps {
  listing: Listing;
  profile: StudentProfile;
  preferredZone: string;
  onBack: () => void;
  onToast: (msg: string) => void;
}

interface TimetableSlot {
  id: string;
  day: string;
  timeRow: string;
  overlapLabel: string;
  detailLabel: string;
  isOverlap: boolean;
}

const TIMETABLE_DAYS = ['월', '화', '수', '목', '금'];
const TIMETABLE_ROWS = ['10:00', '12:00', '14:00', '16:00'];

const TIMETABLE_SLOTS: TimetableSlot[] = [
  {
    id: '화-12:00',
    day: '화',
    timeRow: '12:00',
    overlapLabel: '⚡ 12:15',
    detailLabel: '오늘 화요일 12:15 ~ 12:50 (점심시간)',
    isOverlap: true,
  },
  {
    id: '수-10:00',
    day: '수',
    timeRow: '10:00',
    overlapLabel: '⚡ 10:30',
    detailLabel: '내일 수요일 10:30 ~ 11:10 (오전 공강)',
    isOverlap: true,
  },
  {
    id: '목-14:00',
    day: '목',
    timeRow: '14:00',
    overlapLabel: '⚡ 14:15',
    detailLabel: '목요일 14:15 ~ 14:45 (오후 공강)',
    isOverlap: true,
  },
];

const QUICK_REPLIES = [
  '지금 7호관 로비예요 🏃',
  '5분 뒤 도착해요!',
  '학생회관 벤치에 앉아있어요',
];

export function ChatScreen({
  listing,
  profile,
  preferredZone,
  onBack,
  onToast,
}: ChatScreenProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('화-12:00');
  const [confirmedSlotText, setConfirmedSlotText] = useState<string | null>(
    null
  );
  const [showTimetable, setShowTimetable] = useState(true);
  const [isSending, setIsSending] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const timetableRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const selectedSlot =
    TIMETABLE_SLOTS.find((s) => s.id === selectedSlotId) || TIMETABLE_SLOTS[0];
  const meetupPlace = preferredZone || '7호관 1층 종합안내데스크 앞';

  useEffect(() => {
    let active = true;
    fetchChatMessages(listing.id).then((rows) => {
      if (active) setMessages(rows);
    });

    const channel = supabase
      .channel(`chat-${listing.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `listing_id=eq.${listing.id}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [listing.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSendText(textToSend?: string) {
    const content = (textToSend ?? inputText).trim();
    if (!content || isSending) return;

    setIsSending(true);
    if (!textToSend) setInputText('');

    try {
      const saved = await sendChatMessage({
        listing_id: listing.id,
        sender_name: profile.name,
        sender_role: 'buyer',
        message_text: content,
        is_read: true,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleConfirmAppointment() {
    if (isSending) return;
    setIsSending(true);
    try {
      const confirmMsg = `📅 공강 직거래 약속 확정!\n• 시간: ${selectedSlot.detailLabel}\n• 장소: ${meetupPlace}`;
      const saved = await sendChatMessage({
        listing_id: listing.id,
        sender_name: profile.name,
        sender_role: 'buyer',
        message_text: confirmMsg,
        is_read: true,
        appointment_slot: selectedSlot.detailLabel,
        appointment_zone: meetupPlace,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]
      );
      setConfirmedSlotText(selectedSlot.detailLabel);
      onToast('공강 직거래 약속이 확정되어 상대 학우에게 전송되었습니다!');
    } finally {
      setIsSending(false);
    }
  }

  async function handleAttachPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const saved = await sendChatMessage({
        listing_id: listing.id,
        sender_name: profile.name,
        sender_role: 'buyer',
        message_text: '현장 사진을 보냈습니다.',
        image_url: dataUrl,
        is_read: true,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function formatMsgTime(iso: string) {
    const d = new Date(iso);
    const hours = d.getHours();
    const mins = String(d.getMinutes()).padStart(2, '0');
    const period = hours >= 12 ? '오후' : '오전';
    const h12 = hours % 12 || 12;
    return `${period} ${h12}:${mins}`;
  }

  return (
    <div className="min-h-screen bg-[#F8F7FB] flex flex-col pb-20 md:pb-6">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#EAE6F3] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC] text-[#18181B]"
            aria-label="뒤로가기"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="text-sm md:text-base font-bold text-[#18181B] truncate">
            공강 직거래 채팅
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToast('채팅방 링크가 복사되었습니다.')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC] text-[#18181B]"
            aria-label="공유"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 rounded-full overflow-hidden border border-[#EAE6F3]">
            <SafeImage
              src={profile.avatar_url}
              alt={profile.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </header>

      <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col px-0 md:px-6 md:pt-4">
        {/* Seller & Product Summary */}
        <div className="bg-white md:rounded-t-3xl border-b border-[#EAE6F3]">
          <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-[#F5F2FC]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-[#EAE6F3] shrink-0">
                <SafeImage
                  src={profile.avatar_url}
                  alt={listing.seller_name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-[#18181B] truncate">
                    {listing.seller_name}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-red-50 text-[#B91C1C] text-[10px] font-bold whitespace-nowrap">
                    {listing.manner_grade.split('/')[0].trim()}
                  </span>
                </div>
                <p className="text-[11px] text-[#6B7280] truncate">
                  {listing.seller_major_year.split('·')[0].trim()} · 보통 5분 내
                  응답
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTimetable((v) => !v)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC] text-[#6B7280]"
              aria-label="시간표 열기/닫기"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#EAE6F3] shrink-0 bg-[#F5F2FC]">
                <SafeImage
                  src={listing.image_url}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <span
                  className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold mb-0.5 ${
                    confirmedSlotText
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-red-50 text-[#B91C1C]'
                  }`}
                >
                  {confirmedSlotText ? '약속 확정됨' : '거래 약속 조율 중'}
                </span>
                <p className="text-xs font-bold text-[#18181B] truncate">
                  {listing.title}
                </p>
                <p className="text-xs font-extrabold text-[#5B37B7] tabular-nums">
                  {formatKrw(listing.price_krw)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowTimetable(true);
                timetableRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3 py-2 rounded-xl bg-[#EDE7FB] hover:bg-[#5B37B7] hover:text-white text-[#5B37B7] text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              공강 시간표 매칭하기
            </button>
          </div>
        </div>

        {/* Chat Scroll Area */}
        <div className="flex-1 px-4 py-4 space-y-4 overflow-y-auto bg-[#F8F7FB]">
          <div className="flex justify-center">
            <span className="px-3 py-1 rounded-full bg-[#EAE6F3] text-[#6B7280] text-[11px] font-medium">
              오늘 11:42 · 캠퍼스 직거래 채팅이 시작되었습니다
            </span>
          </div>

          {messages.map((msg) => {
            const isMine = msg.sender_role === 'buyer';
            const isConfirmed = Boolean(msg.appointment_slot);
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${
                  isMine ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isMine && (
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-[#EAE6F3] shrink-0">
                    <SafeImage
                      src={profile.avatar_url}
                      alt={msg.sender_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div
                  className={`flex flex-col ${
                    isMine ? 'items-end' : 'items-start'
                  } max-w-[78%]`}
                >
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-xs md:text-sm leading-relaxed whitespace-pre-line ${
                      isConfirmed
                        ? 'bg-[#B91C1C] text-white rounded-br-sm shadow-sm'
                        : isMine
                        ? 'bg-[#4C2A9A] text-white rounded-br-sm'
                        : 'bg-white text-[#18181B] border border-[#EAE6F3] rounded-bl-sm'
                    }`}
                  >
                    {msg.image_url && (
                      <img
                        src={msg.image_url}
                        alt="첨부 이미지"
                        className="w-44 h-36 object-cover rounded-xl mb-2"
                      />
                    )}
                    {isConfirmed && (
                      <div className="flex items-center gap-1.5 font-bold mb-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>약속 확정 알림</span>
                      </div>
                    )}
                    {msg.message_text}
                  </div>
                  <span className="text-[10px] text-[#6B7280] mt-1 tabular-nums">
                    {formatMsgTime(msg.created_at)}
                    {isMine && msg.is_read ? ' · 읽음' : ''}
                  </span>
                </div>
              </div>
            );
          })}

          {/* AI Free-Period Timetable Matcher Card */}
          {showTimetable && (
            <div
              ref={timetableRef}
              className="bg-white border border-[#EAE6F3] rounded-3xl p-4 md:p-5 space-y-3.5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-[#5B37B7]" />
                    <h3 className="text-sm font-bold text-[#18181B]">
                      공강 시간 직거래 약속 매칭
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    학우들의 88%가 5분 공강 번개 거래로 전달받았습니다.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold whitespace-nowrap">
                  AI 매칭
                </span>
              </div>

              {/* Weekly Timetable Grid */}
              <div className="p-3 rounded-2xl bg-[#F8F7FB] border border-[#EAE6F3]">
                <div className="grid grid-cols-6 gap-1.5 text-center text-[11px] font-bold text-[#6B7280] mb-2">
                  <div />
                  {TIMETABLE_DAYS.map((day) => (
                    <div
                      key={day}
                      className={day === selectedSlot.day ? 'text-[#5B37B7]' : ''}
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {TIMETABLE_ROWS.map((timeRow) => (
                    <div
                      key={timeRow}
                      className="grid grid-cols-6 gap-1.5 items-center"
                    >
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          timeRow === selectedSlot.timeRow
                            ? 'text-[#5B37B7]'
                            : 'text-[#6B7280]'
                        }`}
                      >
                        {timeRow}
                      </span>
                      {TIMETABLE_DAYS.map((day) => {
                        const slot = TIMETABLE_SLOTS.find(
                          (s) => s.day === day && s.timeRow === timeRow
                        );
                        if (slot) {
                          const isSelected = selectedSlotId === slot.id;
                          return (
                            <button
                              key={`${day}-${timeRow}`}
                              type="button"
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-0.5 transition-all tabular-nums ${
                                isSelected
                                  ? 'bg-amber-200 text-amber-950 ring-2 ring-[#5B37B7]'
                                  : 'bg-amber-100/80 text-amber-900 hover:bg-amber-200'
                              }`}
                            >
                              <Zap className="w-3 h-3 fill-amber-600 text-amber-600 shrink-0" />
                              <span>
                                {slot.overlapLabel.replace('⚡ ', '')}
                              </span>
                            </button>
                          );
                        }
                        return (
                          <div
                            key={`${day}-${timeRow}`}
                            className="h-8 rounded-lg bg-[#EAE6F3]/60"
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommendation Box */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                <p className="text-xs font-bold text-[#18181B]">
                  ⚡ 겹치는 공강 시간 발견: {selectedSlot.detailLabel}
                </p>
                <p className="text-xs text-[#6B7280] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                  <span>{meetupPlace}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleConfirmAppointment}
                disabled={isSending}
                className="w-full h-12 rounded-2xl bg-[#B91C1C] hover:bg-[#A61B1B] text-white text-sm font-bold transition-colors active:scale-[0.99] disabled:opacity-60"
              >
                {confirmedSlotText === selectedSlot.detailLabel
                  ? '✓ 약속 확정 완료 (다시 알림 보내기)'
                  : '이 시간으로 약속 확정하기'}
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Reply Chips + Message Input */}
        <div className="sticky bottom-16 md:bottom-0 bg-white border-t border-[#EAE6F3] px-4 py-2.5 space-y-2 md:rounded-b-3xl">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {QUICK_REPLIES.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => handleSendText(reply)}
                className="px-3 py-1.5 rounded-full bg-[#EDE7FB] hover:bg-[#5B37B7] hover:text-white text-[#5B37B7] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                {reply}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendText();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 rounded-full bg-[#F8F7FB] border border-[#EAE6F3] flex items-center justify-center text-[#18181B] hover:bg-[#EDE7FB] shrink-0"
              aria-label="사진 첨부"
            >
              <Plus className="w-5 h-5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAttachPhoto}
              className="hidden"
            />

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="메시지를 입력하세요..."
              className="flex-1 h-10 px-4 rounded-full bg-[#F8F7FB] border border-[#EAE6F3] text-sm text-[#18181B] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isSending}
              className="w-10 h-10 rounded-full bg-[#4C2A9A] hover:bg-[#5B37B7] text-white flex items-center justify-center disabled:opacity-40 shrink-0 transition-colors"
              aria-label="메시지 전송"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
