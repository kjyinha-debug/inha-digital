import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Plus,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import {
  CAMPUS_SAFE_SPOTS,
  DEFAULT_PROFILE,
  SEED_LISTINGS,
} from './data/seedData';
import {
  fetchListings,
  fetchStudentProfile,
  getLikedListingIds,
  saveLikedListingIds,
  supabase,
  toggleListingLike,
} from './lib/supabase';
import {
  BottomTab,
  Listing,
  ScreenRoute,
  StudentProfile,
} from './types/marketplace';
import { InhaCrestEmblem } from './components/BrandEmblem';
import { ChatScreen } from './components/ChatScreen';
import { CreateListingScreen } from './components/CreateListingScreen';
import { HomeFeedScreen } from './components/HomeFeedScreen';
import { ProductDetailScreen } from './components/ProductDetailScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { SafeZoneScreen } from './components/SafeZoneScreen';
import { VerificationScreen } from './components/VerificationScreen';

export default function App() {
  const [route, setRoute] = useState<ScreenRoute>('home');
  const [previousRoute, setPreviousRoute] = useState<ScreenRoute>('home');
  const [listings, setListings] = useState<Listing[]>(SEED_LISTINGS);
  const [selectedListingId, setSelectedListingId] = useState<string>(
    SEED_LISTINGS[0].id
  );
  const [likedIds, setLikedIds] = useState<string[]>(() =>
    getLikedListingIds()
  );
  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [selectedSpotId, setSelectedSpotId] = useState<string>('student-hall');
  const [chatZoneOverride, setChatZoneOverride] = useState<string>(
    '7호관 1층 종합안내데스크 앞'
  );
  const [unreadChatCount, setUnreadChatCount] = useState<number>(2);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    let active = true;

    fetchListings().then(({ listings: loaded }) => {
      if (active && loaded.length > 0) {
        setListings(loaded);
      }
    });

    fetchStudentProfile().then((loadedProfile) => {
      if (active) setProfile(loadedProfile);
    });

    const channel = supabase
      .channel('listings-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'listings' },
        () => {
          fetchListings().then(({ listings: refreshed }) => {
            if (active && refreshed.length > 0) {
              setListings(refreshed);
            }
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const selectedListing = useMemo(() => {
    return (
      listings.find((item) => item.id === selectedListingId) ||
      listings[0] ||
      SEED_LISTINGS[0]
    );
  }, [listings, selectedListingId]);

  const likedListings = useMemo(() => {
    return listings.filter((item) => likedIds.includes(item.id));
  }, [listings, likedIds]);

  const myListings = useMemo(() => {
    const mine = listings.filter((item) => item.seller_name === profile.name);
    return mine.length > 0 ? mine : listings.slice(0, 4);
  }, [listings, profile.name]);

  function navigateTo(next: ScreenRoute) {
    setPreviousRoute(route);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  function handleBottomTabChange(tab: BottomTab) {
    if (tab === 'chat') {
      setUnreadChatCount(0);
    }
    navigateTo(tab);
  }

  async function handleToggleLike(listing: Listing) {
    const currentlyLiked = likedIds.includes(listing.id);
    const nextLikedIds = currentlyLiked
      ? likedIds.filter((id) => id !== listing.id)
      : [...likedIds, listing.id];
    const nextLikesCount = Math.max(
      0,
      listing.likes_count + (currentlyLiked ? -1 : 1)
    );

    setLikedIds(nextLikedIds);
    saveLikedListingIds(nextLikedIds);
    setListings((prev) =>
      prev.map((item) =>
        item.id === listing.id ? { ...item, likes_count: nextLikesCount } : item
      )
    );

    await toggleListingLike(listing.id, nextLikesCount);
  }

  function handleSelectListing(listing: Listing) {
    setSelectedListingId(listing.id);
    navigateTo('detail');
  }

  function handleCreatedListing(created: Listing) {
    setListings((prev) => [
      created,
      ...prev.filter((item) => item.id !== created.id),
    ]);
    setSelectedListingId(created.id);
    navigateTo('home');
  }

  function handleStartChat(listing: Listing, spotName: string) {
    setSelectedListingId(listing.id);
    setChatZoneOverride(spotName);
    setUnreadChatCount(0);
    navigateTo('chat');
  }

  const activeBottomTab: BottomTab | null =
    route === 'home' ||
    route === 'chat' ||
    route === 'safezone' ||
    route === 'profile'
      ? route
      : route === 'verification'
      ? 'safezone'
      : 'home';

  const showMobileBottomNav =
    route === 'home' ||
    route === 'chat' ||
    route === 'safezone' ||
    route === 'profile';

  return (
    <div className="min-h-screen bg-[#F8F7FB] text-[#18181B]">
      {/* Desktop Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="hidden md:flex sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#EAE6F3]">
        <div className="max-w-6xl w-full mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            <InhaCrestEmblem className="w-7 h-7" />
            <span>인하공전 안전마켓</span>
          </button>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav className="flex items-center gap-6 text-sm font-semibold text-[#6B7280]">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                route === 'home' || route === 'detail'
                  ? 'text-[#5B37B7] border-[#5B37B7]'
                  : 'border-transparent hover:text-[#18181B]'
              }`}
            >
              홈
            </button>
            <button
              type="button"
              onClick={() => handleBottomTabChange('chat')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1.5 ${
                route === 'chat'
                  ? 'text-[#5B37B7] border-[#5B37B7]'
                  : 'border-transparent hover:text-[#18181B]'
              }`}
            >
              <span>채팅</span>
              {unreadChatCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-[#B91C1C]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('safezone')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                route === 'safezone'
                  ? 'text-[#5B37B7] border-[#5B37B7]'
                  : 'border-transparent hover:text-[#18181B]'
              }`}
            >
              안심거래존
            </button>
            <button
              type="button"
              onClick={() => navigateTo('verification')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                route === 'verification'
                  ? 'text-[#5B37B7] border-[#5B37B7]'
                  : 'border-transparent hover:text-[#18181B]'
              }`}
            >
              재학생 인증
            </button>
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                route === 'profile'
                  ? 'text-[#5B37B7] border-[#5B37B7]'
                  : 'border-transparent hover:text-[#18181B]'
              }`}
            >
              마이페이지
            </button>
          </nav>

          {/* Zone 3: Single Primary Action CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('create')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4C2A9A] hover:bg-[#5B37B7] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>물품 등록</span>
            </button>
          </div>
        </div>
      </header>

      {/* Active Screen */}
      <main>
        {route === 'home' && (
          <HomeFeedScreen
            listings={listings}
            likedIds={likedIds}
            profile={profile}
            onToggleLike={handleToggleLike}
            onSelectListing={handleSelectListing}
            onOpenCreate={() => navigateTo('create')}
            onOpenProfile={() => navigateTo('profile')}
            onOpenVerification={() => navigateTo('verification')}
          />
        )}

        {route === 'create' && (
          <CreateListingScreen
            profile={profile}
            onBack={() => navigateTo('home')}
            onCreated={handleCreatedListing}
            onToast={showToast}
          />
        )}

        {route === 'detail' && (
          <ProductDetailScreen
            listing={selectedListing}
            isLiked={likedIds.includes(selectedListing.id)}
            profile={profile}
            selectedSpotId={selectedSpotId}
            onSelectSpotId={(spotId) => {
              setSelectedSpotId(spotId);
              const found = CAMPUS_SAFE_SPOTS.find((s) => s.id === spotId);
              if (found) {
                setChatZoneOverride(found.name);
                showToast(`안심거래 스팟이 '${found.name}'(으)로 선택되었습니다.`);
              }
            }}
            onBack={() =>
              navigateTo(previousRoute === 'profile' ? 'profile' : 'home')
            }
            onToggleLike={handleToggleLike}
            onStartChat={handleStartChat}
            onToast={showToast}
          />
        )}

        {route === 'chat' && (
          <ChatScreen
            listing={selectedListing}
            profile={profile}
            preferredZone={chatZoneOverride}
            onBack={() => navigateTo('detail')}
            onToast={showToast}
          />
        )}

        {route === 'safezone' && (
          <SafeZoneScreen
            profile={profile}
            selectedSpotId={selectedSpotId}
            onSelectSpotId={(id) => {
              setSelectedSpotId(id);
              const found = CAMPUS_SAFE_SPOTS.find((s) => s.id === id);
              if (found) {
                setChatZoneOverride(found.name);
                showToast(`기본 안심거래 스팟: ${found.name}`);
              }
            }}
            onOpenVerification={() => navigateTo('verification')}
            onBrowseZoneListings={() => navigateTo('home')}
          />
        )}

        {route === 'verification' && (
          <VerificationScreen
            profile={profile}
            onBack={() =>
              navigateTo(
                previousRoute === 'profile' ? 'profile' : 'safezone'
              )
            }
            onVerified={(updated) => {
              setProfile(updated);
              navigateTo('profile');
            }}
            onToast={showToast}
          />
        )}

        {route === 'profile' && (
          <ProfileScreen
            profile={profile}
            myListings={myListings}
            likedListings={likedListings}
            onSelectListing={handleSelectListing}
            onOpenVerification={() => navigateTo('verification')}
            onToast={showToast}
          />
        )}
      </main>

      {/* Mobile Fixed 4-Tab Bottom Navigation */}
      {showMobileBottomNav && (
        <nav
          aria-label="하단 내비게이션"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE6F3]"
        >
          <div className="grid grid-cols-4 h-16 items-center">
            <button
              type="button"
              onClick={() => handleBottomTabChange('home')}
              className={`flex flex-col items-center justify-center gap-1 h-full transition-colors ${
                activeBottomTab === 'home'
                  ? 'text-[#5B37B7]'
                  : 'text-[#6B7280]'
              }`}
            >
              <Store className="w-5 h-5" />
              <span className="text-[11px] font-bold">홈</span>
            </button>

            <button
              type="button"
              onClick={() => handleBottomTabChange('chat')}
              className={`relative flex flex-col items-center justify-center gap-1 h-full transition-colors ${
                activeBottomTab === 'chat'
                  ? 'text-[#5B37B7]'
                  : 'text-[#6B7280]'
              }`}
            >
              <div className="relative">
                <MessageSquare className="w-5 h-5" />
                {unreadChatCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#B91C1C] border border-white" />
                )}
              </div>
              <span className="text-[11px] font-bold">채팅</span>
            </button>

            <button
              type="button"
              onClick={() => handleBottomTabChange('safezone')}
              className={`flex flex-col items-center justify-center gap-1 h-full transition-colors ${
                activeBottomTab === 'safezone'
                  ? 'text-[#5B37B7]'
                  : 'text-[#6B7280]'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="text-[11px] font-bold">안심거래존</span>
            </button>

            <button
              type="button"
              onClick={() => handleBottomTabChange('profile')}
              className={`flex flex-col items-center justify-center gap-1 h-full transition-colors ${
                activeBottomTab === 'profile'
                  ? 'text-[#5B37B7]'
                  : 'text-[#6B7280]'
              }`}
            >
              <User className="w-5 h-5" />
              <span className="text-[11px] font-bold">마이페이지</span>
            </button>
          </div>
        </nav>
      )}

      {/* Clean Non-Blocking Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#18181B] text-white text-xs font-semibold shadow-xl max-w-[90vw] text-center"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
