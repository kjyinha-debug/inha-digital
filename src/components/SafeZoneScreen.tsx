import React from 'react';
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  DoorOpen,
  Landmark,
  MapPin,
  ShieldCheck,
  Trees,
} from 'lucide-react';
import { CAMPUS_SAFE_SPOTS } from '../data/seedData';
import { StudentProfile } from '../types/marketplace';
import { InhaCrestEmblem } from './BrandEmblem';

interface SafeZoneScreenProps {
  profile: StudentProfile;
  selectedSpotId: string;
  onSelectSpotId: (spotId: string) => void;
  onOpenVerification: () => void;
  onBrowseZoneListings: () => void;
}

const SPOT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'library-plaza': Landmark,
  'student-hall': DoorOpen,
  'building-7': Building2,
  'main-gate': Trees,
};

export function SafeZoneScreen({
  profile,
  selectedSpotId,
  onSelectSpotId,
  onOpenVerification,
  onBrowseZoneListings,
}: SafeZoneScreenProps) {
  return (
    <div className="pb-24 md:pb-12">
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE6F3] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <InhaCrestEmblem className="w-7 h-7" />
          <span className="font-bold text-base text-[#18181B]">
            캠퍼스 안심거래존
          </span>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#EDE7FB] text-[#5B37B7] text-[11px] font-bold">
          CCTV 28대 가동
        </span>
      </header>

      <div className="max-w-5xl mx-auto px-4 md:px-6 pt-4 md:pt-6 space-y-5">
        {/* Verification Status Banner -> Screen 5 */}
        <section className="rounded-3xl bg-gradient-to-br from-[#4C2A9A] to-[#5B37B7] text-white p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg shadow-[#5B37B7]/20">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>인하공전 100% 재학생 안전 인증</span>
            </div>
            <h1 className="text-lg md:text-2xl font-extrabold">
              {profile.is_verified
                ? `${profile.name}님은 교내 안심거래 인증 완료 학우입니다`
                : '재학생 인증을 완료하고 안전하게 공강 직거래하세요'}
            </h1>
            <p className="text-xs md:text-sm text-white/85">
              교내 청원경찰 순찰 구역과 고화질 CCTV 사각지대 없는 4대 안심 스팟에서
              안심하고 거래하세요.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenVerification}
            className="px-5 py-3 rounded-2xl bg-[#B91C1C] hover:bg-[#A61B1B] text-white text-xs md:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <span>
              {profile.is_verified ? '학생 인증 정보 확인/재인증' : '재학생 인증하기'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* Interactive Safe Spots Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base md:text-lg font-extrabold text-[#18181B]">
              교내 지정 안심거래 스팟 4곳
            </h2>
            <span className="text-xs text-[#6B7280]">
              선호 거래 장소를 탭해 선택하세요
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CAMPUS_SAFE_SPOTS.map((spot) => {
              const Icon = SPOT_ICONS[spot.id] || Building2;
              const isSelected = selectedSpotId === spot.id;

              return (
                <div
                  key={spot.id}
                  onClick={() => onSelectSpotId(spot.id)}
                  className={`cursor-pointer rounded-3xl p-5 border transition-all space-y-3 ${
                    isSelected
                      ? 'bg-[#EDE7FB]/70 border-[#5B37B7]'
                      : 'bg-white border-[#EAE6F3] hover:border-[#5B37B7]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#4C2A9A] text-white'
                            : 'bg-[#F5F2FC] text-[#5B37B7]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm md:text-base font-extrabold text-[#18181B]">
                          {spot.name}
                        </h3>
                        <p className="text-xs text-[#6B7280]">{spot.sublabel}</p>
                      </div>
                    </div>

                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#4C2A9A] text-white text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        기본 스팟
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-[#F8F7FB] text-[#6B7280] text-[11px] font-semibold">
                        선택하기
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#18181B] leading-relaxed">
                    {spot.securityNote}
                  </p>

                  <div className="flex items-center gap-4 pt-2 border-t border-[#EAE6F3]/80 text-[11px] text-[#6B7280] tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#5B37B7]">
                      <Camera className="w-3.5 h-3.5" />
                      CCTV {spot.cctvCount}대 상시 녹화
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      공강 피크 {spot.popularTimes}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onBrowseZoneListings}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white border border-[#EAE6F3] hover:border-[#5B37B7] text-sm font-bold text-[#18181B] transition-colors"
          >
            <MapPin className="w-4 h-4 text-[#5B37B7]" />
            <span>안심존 직거래 매물 보러가기</span>
          </button>
        </div>
      </div>
    </div>
  );
}
