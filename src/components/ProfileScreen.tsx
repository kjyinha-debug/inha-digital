import React, { useState } from 'react';
import {
  Award,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  MessageCircle,
  QrCode,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { SEED_REVIEWS } from '../data/seedData';
import { Listing, StudentProfile } from '../types/marketplace';
import { InhaCrestEmblem, SafeImage, formatKrw } from './BrandEmblem';

interface ProfileScreenProps {
  profile: StudentProfile;
  myListings: Listing[];
  likedListings: Listing[];
  onSelectListing: (listing: Listing) => void;
  onOpenVerification: () => void;
  onToast: (msg: string) => void;
}

type HistoryTab = 'sales' | 'purchases' | 'reviews';

export function ProfileScreen({
  profile,
  myListings,
  likedListings,
  onSelectListing,
  onOpenVerification,
  onToast,
}: ProfileScreenProps) {
  const [activeTab, setActiveTab] = useState<HistoryTab>('reviews');
  const [showQrModal, setShowQrModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);

  const salesCount = Math.max(12, myListings.length);
  const purchasesCount = Math.max(8, likedListings.length);
  const reviewsCount = 15;

  return (
    <div className="pb-24 md:pb-12">
      {/* Mobile Top Brand Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE6F3] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <InhaCrestEmblem className="w-7 h-7" />
          <span className="font-bold text-base text-[#18181B]">마이페이지</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToast('프로필 내 매물 검색을 이용하세요.')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC]"
            aria-label="검색"
          >
            <Search className="w-5 h-5" />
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

      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4 md:pt-6 space-y-5">
        {/* Sub-header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-lg md:text-xl font-extrabold text-[#18181B]">
              내 프로필
            </h1>
            <button
              type="button"
              onClick={onOpenVerification}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                profile.is_verified
                  ? 'bg-[#EDE7FB] text-[#5B37B7]'
                  : 'bg-[#B91C1C] text-white'
              }`}
            >
              {profile.is_verified ? '학생 인증됨' : '인증하기'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#EAE6F3] text-xs font-bold text-[#18181B] hover:border-[#5B37B7]/40 transition-colors"
            >
              <QrCode className="w-4 h-4 text-[#5B37B7]" />
              <span>학생증 QR</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="w-10 h-10 rounded-xl bg-white border border-[#EAE6F3] flex items-center justify-center text-[#18181B] hover:border-[#5B37B7]/40 transition-colors"
              aria-label="설정"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Profile Summary Card */}
        <section className="bg-white border border-[#5B37B7]/25 rounded-3xl p-4 md:p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="relative w-18 h-18 rounded-2xl overflow-hidden border border-[#EAE6F3] shrink-0">
              <SafeImage
                src={profile.avatar_url}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-[#4C2A9A] text-white flex items-center justify-center border-2 border-white">
                <GraduationCap className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg md:text-xl font-extrabold text-[#18181B]">
                  {profile.name}
                </h2>
                <button
                  type="button"
                  onClick={onOpenVerification}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#4C2A9A] text-white text-[11px] font-bold"
                >
                  <span>{profile.is_verified ? '인증완료' : '미인증'}</span>
                  <CheckCircle2 className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs md:text-sm font-semibold text-[#5B37B7]">
                인하공업전문대학 {profile.department} {profile.admission_year}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#F5F2FC] text-xs text-[#6B7280]">
            <ShieldCheck className="w-4 h-4 text-[#5B37B7] shrink-0" />
            <span>{profile.verification_note}</span>
          </div>
        </section>

        {/* Campus Trust & Manner Grade */}
        <section className="bg-white border border-[#EAE6F3] rounded-3xl p-4 md:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-bold text-[#18181B]">
                캠퍼스 신뢰도 · 매너학점
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold tabular-nums">
              {profile.manner_percentile}
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-[#18181B]">매너학점:</span>
            <span className="text-2xl font-extrabold text-amber-700">
              {profile.manner_grade}
            </span>
            <span className="text-sm font-bold text-[#18181B] tabular-nums">
              ({profile.manner_score} / 4.5)
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#F5F2FC] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4C2A9A] via-[#7C3AED] to-amber-500"
              style={{
                width: `${Math.min(100, (profile.manner_score / 4.5) * 100)}%`,
              }}
            />
          </div>

          <p className="text-xs text-[#6B7280] leading-relaxed">
            <strong className="text-[#18181B]">
              상위 2% 매너 우수 장학생
            </strong>{' '}
            학우입니다. {profile.completed_trades}번의 캠퍼스 거래 동안 노쇼가
            한 번도 없었습니다.
          </p>
        </section>

        {/* Received Manner Compliments */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm md:text-base font-extrabold text-[#18181B]">
              받은 매너 칭찬
            </h3>
            <span className="text-xs text-[#6B7280] tabular-nums">
              총 {profile.total_compliments}회 칭찬받음
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white border border-[#EAE6F3] rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <Clock className="w-5 h-5 text-[#5B37B7]" />
                <span className="px-2 py-0.5 rounded-full bg-[#EDE7FB] text-[#5B37B7] text-[11px] font-bold tabular-nums">
                  {profile.compliment_punctual}회
                </span>
              </div>
              <p className="text-xs font-bold text-[#18181B]">
                공강 시간 칼약속
              </p>
            </div>

            <div className="bg-white border border-[#EAE6F3] rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <BookOpen className="w-5 h-5 text-[#B91C1C]" />
                <span className="px-2 py-0.5 rounded-full bg-[#EDE7FB] text-[#5B37B7] text-[11px] font-bold tabular-nums">
                  {profile.compliment_accurate}회
                </span>
              </div>
              <p className="text-xs font-bold text-[#18181B]">
                서적/기자재 설명 일치
              </p>
            </div>

            <div className="bg-white border border-[#EAE6F3] rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <MessageCircle className="w-5 h-5 text-[#5B37B7]" />
                <span className="px-2 py-0.5 rounded-full bg-[#EDE7FB] text-[#5B37B7] text-[11px] font-bold tabular-nums">
                  {profile.compliment_kind}회
                </span>
              </div>
              <p className="text-xs font-bold text-[#18181B]">
                빠르고 친절한 답변
              </p>
            </div>

            <div className="bg-white border border-[#EAE6F3] rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <Shield className="w-5 h-5 text-emerald-700" />
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                  인증
                </span>
              </div>
              <p className="text-xs font-bold text-[#18181B]">
                안심거래 모범 학우
              </p>
            </div>
          </div>
        </section>

        {/* History Tabs: 판매 내역 / 구매 내역 / 받은 후기 */}
        <section className="space-y-3">
          <div className="grid grid-cols-3 p-1 rounded-2xl bg-white border border-[#EAE6F3]">
            <button
              type="button"
              onClick={() => setActiveTab('sales')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-colors tabular-nums ${
                activeTab === 'sales'
                  ? 'bg-[#4C2A9A] text-white'
                  : 'text-[#6B7280] hover:text-[#18181B]'
              }`}
            >
              판매 내역 {salesCount}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('purchases')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-colors tabular-nums ${
                activeTab === 'purchases'
                  ? 'bg-[#4C2A9A] text-white'
                  : 'text-[#6B7280] hover:text-[#18181B]'
              }`}
            >
              구매 내역 {purchasesCount}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-colors tabular-nums ${
                activeTab === 'reviews'
                  ? 'bg-[#4C2A9A] text-white'
                  : 'text-[#6B7280] hover:text-[#18181B]'
              }`}
            >
              받은 후기 {reviewsCount}
            </button>
          </div>

          {activeTab === 'reviews' && (
            <div className="space-y-3">
              {SEED_REVIEWS.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white border border-[#EAE6F3] rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-[#18181B] tabular-nums">
                        {rev.rating.toFixed(1)}
                      </span>
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <span className="text-[11px] text-[#6B7280]">
                      {rev.dateLabel}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-[#18181B] leading-relaxed">
                    {rev.quote}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#EDE7FB] text-[#5B37B7] text-[11px] font-semibold">
                      {rev.reviewerMajor}
                    </span>
                    <span className="text-[11px] text-[#6B7280]">
                      {rev.zone}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'sales' && (
            <div className="space-y-2.5">
              {myListings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectListing(item)}
                  className="w-full text-left bg-white border border-[#EAE6F3] rounded-2xl p-3 flex items-center gap-3 hover:border-[#5B37B7]/40 transition-colors"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F5F2FC] shrink-0">
                    <SafeImage
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-[#18181B] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      {item.campus_zone}
                    </p>
                    <p className="text-sm font-extrabold text-[#5B37B7] tabular-nums">
                      {formatKrw(item.price_krw)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'purchases' && (
            <div className="space-y-2.5">
              {(likedListings.length > 0 ? likedListings : myListings.slice(0, 3)).map(
                (item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectListing(item)}
                    className="w-full text-left bg-white border border-[#EAE6F3] rounded-2xl p-3 flex items-center gap-3 hover:border-[#5B37B7]/40 transition-colors"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F5F2FC] shrink-0">
                      <SafeImage
                        src={item.image_url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          직거래 완료
                        </span>
                        <span className="text-[11px] text-[#6B7280]">
                          {item.seller_name}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#18181B] truncate">
                        {item.title}
                      </p>
                      <p className="text-sm font-extrabold text-[#18181B] tabular-nums">
                        {formatKrw(item.price_krw)}
                      </p>
                    </div>
                  </button>
                )
              )}
            </div>
          )}
        </section>
      </div>

      {/* Student QR ID Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4 border border-[#EAE6F3] shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <InhaCrestEmblem className="w-6 h-6" />
                <span className="text-sm font-extrabold text-[#18181B]">
                  모바일 학생증 QR
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F5F2FC] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-[#F5F2FC] text-center space-y-3">
              {/* Deterministic crisp SVG QR pattern */}
              <svg
                viewBox="0 0 120 120"
                className="w-40 h-40 mx-auto bg-white p-3 rounded-2xl border border-[#EAE6F3]"
                aria-label="모바일 학생증 QR 코드"
              >
                <rect x="8" y="8" width="28" height="28" rx="4" fill="#18181B" />
                <rect x="14" y="14" width="16" height="16" rx="2" fill="#FFF" />
                <rect x="18" y="18" width="8" height="8" rx="1" fill="#5B37B7" />

                <rect x="84" y="8" width="28" height="28" rx="4" fill="#18181B" />
                <rect x="90" y="14" width="16" height="16" rx="2" fill="#FFF" />
                <rect x="94" y="18" width="8" height="8" rx="1" fill="#5B37B7" />

                <rect x="8" y="84" width="28" height="28" rx="4" fill="#18181B" />
                <rect x="14" y="90" width="16" height="16" rx="2" fill="#FFF" />
                <rect x="18" y="94" width="8" height="8" rx="1" fill="#5B37B7" />

                <rect x="44" y="14" width="8" height="8" fill="#18181B" />
                <rect x="56" y="14" width="12" height="8" fill="#18181B" />
                <rect x="44" y="30" width="20" height="8" fill="#5B37B7" />
                <rect x="14" y="48" width="16" height="8" fill="#18181B" />
                <rect x="38" y="48" width="16" height="16" rx="2" fill="#5B37B7" />
                <rect x="64" y="48" width="12" height="8" fill="#18181B" />
                <rect x="86" y="48" width="16" height="12" fill="#18181B" />
                <rect x="44" y="72" width="14" height="10" fill="#18181B" />
                <rect x="66" y="68" width="12" height="14" fill="#5B37B7" />
                <rect x="88" y="70" width="18" height="10" fill="#18181B" />
                <rect x="46" y="92" width="22" height="12" fill="#18181B" />
                <rect x="76" y="92" width="14" height="12" fill="#5B37B7" />
                <rect x="96" y="92" width="12" height="12" fill="#18181B" />
              </svg>

              <div>
                <p className="text-sm font-extrabold text-[#18181B]">
                  {profile.name} ({profile.student_id})
                </p>
                <p className="text-xs text-[#5B37B7] font-semibold">
                  {profile.department} · {profile.admission_year}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-[#6B7280] text-center">
              캠퍼스 안심존 직거래 시 상대 학우에게 재학생 신분을 간편하게
              증명할 수 있습니다.
            </p>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-4 border border-[#EAE6F3] shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#18181B]">
                캠퍼스 마켓 설정
              </h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F5F2FC] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F8F7FB]">
                <span className="text-xs font-semibold text-[#18181B]">
                  공강 매칭 푸시 알림
                </span>
                <button
                  type="button"
                  onClick={() => setNotifEnabled((v) => !v)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                    notifEnabled ? 'bg-[#4C2A9A]' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      notifEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowSettingsModal(false);
                  onOpenVerification();
                }}
                className="w-full p-3 rounded-2xl bg-[#EDE7FB] text-[#5B37B7] text-xs font-bold flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4" />
                  재학생 웹메일 / 학생증 재인증
                </span>
                <span>이동 →</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
