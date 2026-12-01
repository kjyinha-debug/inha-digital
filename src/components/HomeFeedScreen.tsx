import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  BookOpen,
  ChevronDown,
  Flame,
  Heart,
  Home as HomeIcon,
  Laptop,
  MapPin,
  Plus,
  Search,
  Shirt,
  Zap,
} from 'lucide-react';
import { Listing, StudentProfile } from '../types/marketplace';
import {
  InhaCrestEmblem,
  SafeImage,
  calcDiscountPercent,
  formatKrw,
  formatRelativeTime,
} from './BrandEmblem';

interface HomeFeedScreenProps {
  listings: Listing[];
  likedIds: string[];
  profile: StudentProfile;
  onToggleLike: (listing: Listing) => void;
  onSelectListing: (listing: Listing) => void;
  onOpenCreate: () => void;
  onOpenProfile: () => void;
  onOpenVerification: () => void;
}

type SortMode = 'latest' | 'price_asc' | 'popular';

const CATEGORIES = [
  { id: '전체', label: '전체', icon: null },
  { id: '전공서적', label: '전공서적', icon: BookOpen },
  { id: '실습 기자재', label: '실습 기자재/노트북', icon: Laptop },
  { id: '자취/생활', label: '자취/원룸', icon: HomeIcon },
  { id: '과잠/의류', label: '과잠/의류', icon: Shirt },
];

const CAMPUS_LOCATIONS = [
  '인천 미추홀구 인하공전 캠퍼스',
  '7호관 · 항공/기계 실습동',
  '학생회관 · 중앙 광장',
  '학술정보관 · 도서관',
  '정문 · 인경호 주변',
];

export function HomeFeedScreen({
  listings,
  likedIds,
  profile,
  onToggleLike,
  onSelectListing,
  onOpenCreate,
  onOpenProfile,
  onOpenVerification,
}: HomeFeedScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('전체');
  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [selectedCampus, setSelectedCampus] = useState(CAMPUS_LOCATIONS[0]);
  const [showLocationMenu, setShowLocationMenu] = useState(false);
  const [showNotifPopover, setShowNotifPopover] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(2);
  const [deptHighlightFilter, setDeptHighlightFilter] = useState(false);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (activeCategory !== '전체' && item.category !== activeCategory) {
        return false;
      }
      if (deptHighlightFilter && !item.department_tag.includes('컴퓨터')) {
        return false;
      }
      if (selectedCampus !== CAMPUS_LOCATIONS[0]) {
        const keyword = selectedCampus.split(' ')[0].replace('·', '');
        if (!item.campus_zone.includes(keyword)) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.department_tag.toLowerCase().includes(q) ||
        item.campus_zone.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortMode === 'price_asc') {
      sorted.sort((a, b) => a.price_krw - b.price_krw);
    } else if (sortMode === 'popular') {
      sorted.sort((a, b) => b.likes_count - a.likes_count);
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    return sorted;
  }, [
    listings,
    activeCategory,
    searchQuery,
    sortMode,
    selectedCampus,
    deptHighlightFilter,
  ]);

  const cycleSort = () => {
    setSortMode((prev) =>
      prev === 'latest'
        ? 'price_asc'
        : prev === 'price_asc'
        ? 'popular'
        : 'latest'
    );
  };

  const sortLabel =
    sortMode === 'latest'
      ? '최신순'
      : sortMode === 'price_asc'
      ? '낮은가격순'
      : '인기순';

  return (
    <div className="pb-24 md:pb-12">
      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE6F3] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <InhaCrestEmblem className="w-7 h-7 shrink-0" />
          <span className="font-bold text-base tracking-tight text-[#18181B] whitespace-nowrap">
            인하공전 안전마켓
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!profile.is_verified && (
            <button
              type="button"
              onClick={onOpenVerification}
              className="px-2.5 py-1 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold whitespace-nowrap"
            >
              학생인증
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('home-search-input');
              el?.focus();
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#18181B] rounded-full hover:bg-[#F5F2FC]"
            aria-label="검색창으로 이동"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-9 h-9 rounded-full overflow-hidden border border-[#EAE6F3] shrink-0"
            aria-label="내 프로필"
          >
            <SafeImage
              src={profile.avatar_url}
              alt={profile.name}
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-3 md:pt-6 space-y-4">
        {/* Campus Location Selector + Notification Bell */}
        <div className="flex items-center justify-between gap-3 relative">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowLocationMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#EAE6F3] text-xs md:text-sm font-semibold text-[#18181B] hover:border-[#5B37B7]/40 transition-colors whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-[#B91C1C] shrink-0" />
              <span>{selectedCampus}</span>
              <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
            </button>

            {showLocationMenu && (
              <div className="absolute left-0 mt-1.5 w-64 bg-white border border-[#EAE6F3] rounded-2xl shadow-lg py-1.5 z-40">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setSelectedCampus(loc);
                      setShowLocationMenu(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-xs font-medium transition-colors ${
                      selectedCampus === loc
                        ? 'bg-[#EDE7FB] text-[#5B37B7] font-semibold'
                        : 'text-[#18181B] hover:bg-[#F8F7FB]'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowNotifPopover((v) => !v);
                setUnreadNotifs(0);
              }}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white border border-[#EAE6F3] text-[#18181B] hover:border-[#5B37B7]/40 transition-colors"
              aria-label="알림 보기"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifs}
                </span>
              )}
            </button>

            {showNotifPopover && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-[#EAE6F3] rounded-2xl shadow-lg p-3 z-40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#18181B]">
                    캠퍼스 알림
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNotifPopover(false)}
                    className="text-[11px] text-[#6B7280] hover:text-[#18181B]"
                  >
                    닫기
                  </button>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F5F2FC] text-xs space-y-0.5">
                  <p className="font-semibold text-[#18181B]">
                    공강 직거래 매칭 제안
                  </p>
                  <p className="text-[#6B7280]">
                    오늘 화요일 12:15 7호관 1층에서 겹치는 공강이 있어요.
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8F7FB] text-xs space-y-0.5">
                  <p className="font-semibold text-[#18181B]">
                    재학생 인증 마켓 혜택
                  </p>
                  <p className="text-[#6B7280]">
                    컴퓨터정보과 중간고사 대비 교재가 방금 등록되었습니다.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="home-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="전공서적, 실습공구, 자취방 꿀템 검색..."
            className="w-full h-11 pl-11 pr-4 rounded-2xl bg-white border border-[#EAE6F3] text-sm text-[#18181B] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30 focus:border-[#5B37B7] transition-all"
          />
        </div>

        {/* Live Campus Trade Banner + Dept Highlight (Responsive 2-col on Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#EDE7FB] border border-[#5B37B7]/15">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#5B37B7] text-white flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <p className="text-xs md:text-sm font-semibold text-[#18181B] truncate">
                오늘 성사된 공강 거래{' '}
                <span className="text-[#5B37B7] underline underline-offset-2 tabular-nums">
                  128건
                </span>{' '}
                <span className="text-[#6B7280] font-normal">
                  | 평균 4.2분 매칭
                </span>
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-white text-[#5B37B7] text-[11px] font-bold whitespace-nowrap shrink-0">
              실시간
            </span>
          </div>

          <button
            type="button"
            onClick={() => setDeptHighlightFilter((v) => !v)}
            className={`text-left px-4 py-3 rounded-2xl border transition-colors ${
              deptHighlightFilter
                ? 'bg-[#EDE7FB] border-[#5B37B7]'
                : 'bg-white border-[#EAE6F3] hover:border-[#5B37B7]/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#B91C1C]" />
                <span className="text-xs md:text-sm font-bold text-[#18181B]">
                  컴퓨터정보과 실시간 인기
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-red-50 text-[#B91C1C] text-[11px] font-semibold whitespace-nowrap">
                {deptHighlightFilter ? '필터 해제' : '마감 임박'}
              </span>
            </div>
            <p className="text-xs text-[#6B7280] leading-snug mb-2">
              이번 주 중간고사 대비 족보/교재{' '}
              <span className="font-bold text-[#B91C1C] tabular-nums">5개</span>{' '}
              남음! 학우들의 직거래 예약이 급증하고 있어요.
            </p>
            <div className="w-full h-1.5 rounded-full bg-[#F5F2FC] overflow-hidden">
              <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[#5B37B7] to-[#B91C1C]" />
            </div>
          </button>
        </div>

        {/* Category Interactive Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                  isActive
                    ? 'bg-[#5B37B7] text-white'
                    : 'bg-white text-[#18181B] border border-[#EAE6F3] hover:border-[#5B37B7]/40'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Section Header & Sort */}
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-base md:text-lg font-bold text-[#18181B]">
            캠퍼스 방금 올라온 꿀매물
            <span className="ml-2 text-xs font-medium text-[#6B7280] tabular-nums">
              {filteredListings.length}건
            </span>
          </h2>
          <button
            type="button"
            onClick={cycleSort}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B37B7] hover:bg-[#EDE7FB] transition-colors whitespace-nowrap"
          >
            <span>{sortLabel}</span>
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Product Grid: 2-col Mobile, 3-4 col Desktop */}
        {filteredListings.length === 0 ? (
          <div className="bg-white border border-[#EAE6F3] rounded-3xl p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#18181B]">
              조건에 맞는 캠퍼스 매물이 아직 없어요
            </p>
            <p className="text-xs text-[#6B7280]">
              필터를 초기화하거나 첫 번째 매물을 등록해 보세요.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('전체');
                  setSelectedCampus(CAMPUS_LOCATIONS[0]);
                  setDeptHighlightFilter(false);
                }}
                className="px-4 py-2 rounded-xl border border-[#EAE6F3] text-xs font-semibold text-[#18181B] hover:bg-[#F8F7FB]"
              >
                필터 초기화
              </button>
              <button
                type="button"
                onClick={onOpenCreate}
                className="px-4 py-2 rounded-xl bg-[#5B37B7] text-white text-xs font-semibold hover:bg-[#4C2A9A]"
              >
                + 물품 등록하기
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {filteredListings.map((item) => {
              const isLiked = likedIds.includes(item.id);
              const discount = calcDiscountPercent(
                item.price_krw,
                item.original_price_krw
              );
              const badgeText =
                item.urgency_badge || (discount ? `-${discount}%` : null);

              return (
                <article
                  key={item.id}
                  onClick={() => onSelectListing(item)}
                  className="group cursor-pointer bg-white border border-[#EAE6F3] rounded-2xl overflow-hidden hover:border-[#5B37B7]/40 hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#F5F2FC] overflow-hidden">
                    <SafeImage
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                    {badgeText && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#B91C1C] text-white text-[11px] font-bold tabular-nums">
                        {badgeText}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLike(item);
                      }}
                      aria-label={isLiked ? '찜 해제' : '찜하기'}
                      className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm border border-[#EAE6F3] flex items-center justify-center shadow-sm active:scale-90 transition-transform"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isLiked
                            ? 'fill-[#B91C1C] text-[#B91C1C]'
                            : 'text-[#6B7280]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div className="space-y-1.5">
                      <p className="inline-block px-2 py-0.5 rounded-md bg-[#EDE7FB] text-[#5B37B7] text-[11px] font-semibold truncate max-w-full">
                        {item.department_tag}
                      </p>
                      <h3 className="text-xs md:text-sm font-semibold text-[#18181B] leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-[#6B7280] flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#5B37B7] shrink-0" />
                        <span className="truncate">{item.campus_zone}</span>
                      </p>
                    </div>

                    <div className="pt-1 space-y-1">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-sm md:text-base font-extrabold text-[#18181B] tabular-nums">
                          {formatKrw(item.price_krw)}
                        </span>
                        {item.original_price_krw &&
                          item.original_price_krw > item.price_krw && (
                            <span className="text-[11px] text-[#6B7280] line-through tabular-nums">
                              {formatKrw(item.original_price_krw)}
                            </span>
                          )}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-1 border-t border-[#F5F2FC]">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Heart
                            className={`w-3 h-3 ${
                              isLiked
                                ? 'fill-[#B91C1C] text-[#B91C1C]'
                                : 'text-[#B91C1C]'
                            }`}
                          />
                          {item.likes_count}
                        </span>
                        <span>{formatRelativeTime(item.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating + 물품 등록 Button (Mobile & Quick Access) */}
      <button
        type="button"
        onClick={onOpenCreate}
        className="md:hidden fixed right-4 bottom-20 z-30 inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-[#4C2A9A] hover:bg-[#5B37B7] text-white text-sm font-bold shadow-lg shadow-[#5B37B7]/30 active:scale-95 transition-transform"
      >
        <Plus className="w-4 h-4" />
        <span>물품 등록</span>
      </button>
    </div>
  );
}
