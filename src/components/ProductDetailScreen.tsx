import React, { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Flame,
  Heart,
  Landmark,
  MessageSquare,
  Share2,
  ShieldCheck,
  Smile,
  Star,
  Trees,
} from 'lucide-react';
import { CAMPUS_SAFE_SPOTS } from '../data/seedData';
import { Listing, StudentProfile } from '../types/marketplace';
import {
  SafeImage,
  calcDiscountPercent,
  formatKrw,
  formatRelativeTime,
} from './BrandEmblem';

interface ProductDetailScreenProps {
  listing: Listing;
  isLiked: boolean;
  profile: StudentProfile;
  selectedSpotId: string;
  onSelectSpotId: (spotId: string) => void;
  onBack: () => void;
  onToggleLike: (listing: Listing) => void;
  onStartChat: (listing: Listing, spotName: string) => void;
  onToast: (msg: string) => void;
}

const SPOT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'library-plaza': Landmark,
  'student-hall': DoorOpen,
  'building-7': Building2,
  'main-gate': Trees,
};

export function ProductDetailScreen({
  listing,
  isLiked,
  profile,
  selectedSpotId,
  onSelectSpotId,
  onBack,
  onToggleLike,
  onStartChat,
  onToast,
}: ProductDetailScreenProps) {
  const images =
    listing.image_urls && listing.image_urls.length > 0
      ? listing.image_urls
      : [listing.image_url];
  const [slideIndex, setSlideIndex] = useState(0);

  const discount = calcDiscountPercent(
    listing.price_krw,
    listing.original_price_krw
  );

  const selectedSpot =
    CAMPUS_SAFE_SPOTS.find((s) => s.id === selectedSpotId) ||
    CAMPUS_SAFE_SPOTS[1];

  function handleShare() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    onToast('상품 링크가 클립보드에 복사되었습니다.');
  }

  return (
    <div className="min-h-screen bg-[#F8F7FB] pb-24 md:pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE6F3] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC] text-[#18181B] shrink-0"
            aria-label="뒤로가기"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-[#18181B] truncate">
            {listing.title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC] text-[#18181B]"
            aria-label="상품 공유"
          >
            <Share2 className="w-5 h-5" />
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

      <div className="max-w-5xl mx-auto md:px-6 md:pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Photo Slider */}
          <div className="lg:col-span-6 lg:sticky lg:top-20">
            <div className="relative aspect-[4/3] bg-[#EDE7FB] md:rounded-3xl overflow-hidden border-b md:border border-[#EAE6F3]">
              <SafeImage
                src={images[slideIndex]}
                alt={`${listing.title} 사진 ${slideIndex + 1}`}
                className="w-full h-full object-cover"
              />

              {/* Top-left Status Tags */}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#4C2A9A] text-white text-[11px] font-bold shadow-sm">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  인증 학생 매물
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#5B37B7] text-[11px] font-bold shadow-sm">
                  {listing.item_condition === '거의 새것' ||
                  listing.item_condition === '새 상품'
                    ? 'S급 최상급'
                    : listing.item_condition}
                </span>
              </div>

              {/* Prev / Next Arrows */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIndex((i) =>
                        i === 0 ? images.length - 1 : i - 1
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/65 transition-colors"
                    aria-label="이전 사진"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIndex((i) => (i + 1) % images.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/65 transition-colors"
                    aria-label="다음 사진"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Counter Indicator */}
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-xs font-semibold tabular-nums">
                {slideIndex + 1} / {images.length}
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2 px-4 md:px-0 pt-3 overflow-x-auto no-scrollbar">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                      slideIndex === idx
                        ? 'border-[#5B37B7]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img}
                      alt={`미리보기 ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Seller Info, Details, Safe Spots */}
          <div className="lg:col-span-6 px-4 md:px-0 space-y-5 pt-4 lg:pt-0">
            {/* Seller Profile Card */}
            <div className="bg-white border border-[#EAE6F3] rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[#EAE6F3] shrink-0">
                  <SafeImage
                    src={profile.avatar_url}
                    alt={listing.seller_name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#5B37B7] text-white flex items-center justify-center border-2 border-white">
                    <BadgeCheck className="w-3 h-3" />
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#18181B] truncate">
                      {listing.seller_name}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#EDE7FB] text-[#5B37B7] text-[10px] font-bold whitespace-nowrap">
                      모범학우
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] truncate mt-0.5">
                    {listing.seller_major_year}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0 space-y-1">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[11px] font-bold tabular-nums">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  <span>{listing.manner_grade}</span>
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <div className="w-16 h-1.5 rounded-full bg-[#EDE7FB] overflow-hidden">
                    <div className="h-full w-4/5 rounded-full bg-[#4C2A9A]" />
                  </div>
                  <span className="text-xs font-bold text-[#4C2A9A] tabular-nums">
                    42.8°C
                  </span>
                </div>
              </div>
            </div>

            {/* Product Header & Price */}
            <div className="space-y-3">
              <h1 className="text-xl md:text-2xl font-extrabold text-[#18181B] leading-snug">
                {listing.title}
              </h1>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                <span>{formatRelativeTime(listing.created_at)} 등록</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">조회 64</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">찜 {listing.likes_count}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-[#B91C1C] font-semibold">
                  <Flame className="w-3 h-3" />
                  현재 {Math.max(1, listing.chat_count)}명이 채팅 중
                </span>
              </div>

              <div className="flex items-baseline gap-2.5 flex-wrap pt-1">
                <span className="text-2xl md:text-3xl font-extrabold text-[#18181B] tabular-nums">
                  {formatKrw(listing.price_krw)}
                </span>
                {discount && (
                  <span className="px-2 py-0.5 rounded-md bg-[#B91C1C] text-white text-xs font-bold tabular-nums">
                    {discount}% 절감
                  </span>
                )}
                {listing.original_price_krw &&
                  listing.original_price_krw > listing.price_krw && (
                    <span className="text-sm text-[#6B7280] line-through tabular-nums">
                      정가 {formatKrw(listing.original_price_krw)}
                    </span>
                  )}
              </div>
            </div>

            {/* Description Box */}
            <div className="p-4 rounded-2xl bg-[#F5F2FC]/80 border border-[#EAE6F3] text-sm text-[#18181B] leading-relaxed">
              {listing.description ||
                '인하공전 재학생 간 직거래 상품입니다. 파손 및 작동 불량 없이 깨끗하게 관리되었으며 공강 시간 직거래가 가능합니다.'}
            </div>

            {/* Campus Safe Spot Selection */}
            <section className="bg-white border border-[#EAE6F3] rounded-3xl p-4 md:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#5B37B7]" />
                  <h2 className="text-sm font-bold text-[#18181B]">
                    인하공전 캠퍼스 안심거래 스팟
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#EDE7FB] text-[#5B37B7] text-[11px] font-bold whitespace-nowrap">
                  CCTV 상시 녹화
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {CAMPUS_SAFE_SPOTS.map((spot) => {
                  const Icon = SPOT_ICONS[spot.id] || Building2;
                  const active = selectedSpotId === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => onSelectSpotId(spot.id)}
                      className={`text-left p-3 rounded-2xl border transition-all relative ${
                        active
                          ? 'bg-[#EDE7FB] border-[#5B37B7]'
                          : 'bg-[#F8F7FB] border-[#EAE6F3] hover:border-[#5B37B7]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <Icon
                          className={`w-4 h-4 ${
                            active ? 'text-[#5B37B7]' : 'text-[#6B7280]'
                          }`}
                        />
                        {active && (
                          <span className="px-2 py-0.5 rounded-md bg-[#4C2A9A] text-white text-[10px] font-bold">
                            선택됨
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#18181B] leading-snug">
                        {spot.name}
                      </p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">
                        {spot.sublabel}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#F8F7FB] text-xs text-[#6B7280] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#5B37B7] shrink-0 mt-0.5" />
                <p>
                  외부 어두운 골목 대신 교내 청원경찰 및 CCTV가 감시하는
                  안심존에서 안전하게 직거래할 수 있어요.
                </p>
              </div>
            </section>

            {/* Desktop Inline Action Bar */}
            <div className="hidden md:flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onToggleLike(listing)}
                className="h-12 px-4 rounded-2xl border border-[#EAE6F3] bg-white hover:border-[#B91C1C]/40 flex items-center gap-2 text-sm font-bold text-[#18181B] transition-colors"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isLiked
                      ? 'fill-[#B91C1C] text-[#B91C1C]'
                      : 'text-[#B91C1C]'
                  }`}
                />
                <span className="tabular-nums">{listing.likes_count}</span>
              </button>
              <button
                type="button"
                onClick={() => onStartChat(listing, selectedSpot.name)}
                className="flex-1 h-12 rounded-2xl bg-[#4C2A9A] hover:bg-[#5B37B7] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#5B37B7]/20 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span>공강 직거래 예약 &amp; 채팅</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Purchase Bar (<= 15% mobile viewport height) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE6F3] px-4 py-2.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onToggleLike(listing)}
          className="w-12 h-11 rounded-xl border border-[#EAE6F3] bg-white flex flex-col items-center justify-center shrink-0"
          aria-label="찜하기"
        >
          <Heart
            className={`w-4 h-4 ${
              isLiked ? 'fill-[#B91C1C] text-[#B91C1C]' : 'text-[#B91C1C]'
            }`}
          />
          <span className="text-[10px] font-bold text-[#B91C1C] tabular-nums">
            {listing.likes_count}
          </span>
        </button>

        <div className="min-w-0 shrink-0">
          <p className="text-[10px] text-[#6B7280]">직거래 판매가</p>
          <p className="text-base font-extrabold text-[#18181B] tabular-nums">
            {formatKrw(listing.price_krw)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartChat(listing, selectedSpot.name)}
          className="flex-1 h-11 rounded-xl bg-[#4C2A9A] hover:bg-[#5B37B7] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>공강 직거래 예약 &amp; 채팅</span>
        </button>
      </div>
    </div>
  );
}
