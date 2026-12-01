import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  MapPin,
  ScanBarcode,
  X,
} from 'lucide-react';
import {
  ASSETS,
  BARCODE_BOOK_PRESETS,
  DEPARTMENTS,
} from '../data/seedData';
import {
  createListingRecord,
  getDraftListing,
  saveDraftListing,
  uploadListingImage,
} from '../lib/supabase';
import { Listing, StudentProfile } from '../types/marketplace';
import { CameraCaptureModal } from './CameraCaptureModal';
import { SafeImage } from './BrandEmblem';

interface PhotoItem {
  id: string;
  previewUrl: string;
  file?: File;
}

interface CreateListingScreenProps {
  profile: StudentProfile;
  onBack: () => void;
  onCreated: (listing: Listing) => void;
  onToast: (msg: string) => void;
}

const CATEGORY_OPTIONS = ['전공서적', '실습 기자재', '자취/생활', '과잠/의류'];
const CONDITION_OPTIONS = ['새 상품', '거의 새것', '사용감 있음'];
const ZONE_OPTIONS = [
  '학생회관 로비',
  '7호관 앞',
  '종합관 앞',
  '도서관 앞 광장',
  '정문 인경호',
];

export function CreateListingScreen({
  profile,
  onBack,
  onCreated,
  onToast,
}: CreateListingScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isScanningBarcode, setIsScanningBarcode] = useState(false);
  const [presetIndex, setPresetIndex] = useState(0);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('실습 기자재');
  const [departmentTag, setDepartmentTag] = useState(DEPARTMENTS[0]);
  const [itemCondition, setItemCondition] = useState('거의 새것');
  const [noDefect, setNoDefect] = useState(true);
  const [priceText, setPriceText] = useState('');
  const [originalPriceText, setOriginalPriceText] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [campusZone, setCampusZone] = useState('학생회관 로비');
  const [freePeriodOk, setFreePeriodOk] = useState(true);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const draft = getDraftListing();
    if (draft) {
      if (typeof draft.title === 'string') setTitle(draft.title);
      if (typeof draft.category === 'string') setCategory(draft.category);
      if (typeof draft.departmentTag === 'string')
        setDepartmentTag(draft.departmentTag);
      if (typeof draft.itemCondition === 'string')
        setItemCondition(draft.itemCondition);
      if (typeof draft.priceText === 'string') setPriceText(draft.priceText);
      if (typeof draft.originalPriceText === 'string')
        setOriginalPriceText(draft.originalPriceText);
      if (typeof draft.campusZone === 'string') setCampusZone(draft.campusZone);
      if (typeof draft.description === 'string')
        setDescription(draft.description);
    }
  }, []);

  function handleSaveDraft() {
    saveDraftListing({
      title,
      category,
      departmentTag,
      itemCondition,
      priceText,
      originalPriceText,
      campusZone,
      description,
    });
    onToast('작성 중인 물품 정보가 임시저장되었습니다.');
  }

  function handleSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 10 - photos.length;
    const toAdd = files.slice(0, remaining).map((file) => ({
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      previewUrl: URL.createObjectURL(file),
      file,
    }));

    setPhotos((prev) => [...prev, ...toAdd]);
    setShowPhotoMenu(false);
    e.target.value = '';
  }

  function handleCameraCaptured(file: File, previewUrl: string) {
    if (photos.length >= 10) {
      onToast('사진은 최대 10장까지 첨부할 수 있습니다.');
      return;
    }
    setPhotos((prev) => [
      ...prev,
      {
        id: `cam-${Date.now()}`,
        previewUrl,
        file,
      },
    ]);
    onToast('카메라 사진이 추가되었습니다.');
  }

  function handleRemovePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  function handleBarcodeScan() {
    setIsScanningBarcode(true);
    setTimeout(() => {
      const preset = BARCODE_BOOK_PRESETS[presetIndex % BARCODE_BOOK_PRESETS.length];
      setPresetIndex((i) => i + 1);
      setTitle(preset.title);
      setCategory(preset.category);
      setDepartmentTag(preset.department_tag);
      setPriceText(String(preset.price_krw));
      setOriginalPriceText(String(preset.original_price_krw));
      setItemCondition('거의 새것');
      setDescription(preset.description);
      if (photos.length === 0) {
        setPhotos([
          {
            id: `preset-${Date.now()}`,
            previewUrl: ASSETS.textbook,
          },
        ]);
      }
      setIsScanningBarcode(false);
      onToast(`바코드(${preset.barcode}) 인식 완료! 도서 정보가 자동 입력되었습니다.`);
    }, 650);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = parseInt(priceText.replace(/[^0-9]/g, ''), 10);
    const numericOriginal = parseInt(
      originalPriceText.replace(/[^0-9]/g, ''),
      10
    );

    if (!title.trim()) {
      onToast('상품 제목을 입력해 주세요.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      onToast('올바른 판매 가격을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const p of photos) {
        if (p.file) {
          const url = await uploadListingImage(p.file);
          if (url) uploadedUrls.push(url);
        } else if (p.previewUrl) {
          uploadedUrls.push(p.previewUrl);
        }
      }

      if (uploadedUrls.length === 0) {
        const fallbackImg =
          category === '전공서적'
            ? ASSETS.textbook
            : category === '과잠/의류'
            ? ASSETS.varsity
            : ASSETS.toolbox;
        uploadedUrls.push(fallbackImg);
      }

      const discount =
        !Number.isNaN(numericOriginal) && numericOriginal > numericPrice
          ? `-${Math.round(((numericOriginal - numericPrice) / numericOriginal) * 100)}%`
          : null;

      const shortDept = departmentTag.includes('>')
        ? departmentTag.split('>')[1].trim()
        : departmentTag;

      const created = await createListingRecord({
        title: title.trim(),
        price_krw: numericPrice,
        original_price_krw:
          !Number.isNaN(numericOriginal) && numericOriginal > numericPrice
            ? numericOriginal
            : null,
        category,
        department_tag: `${shortDept} ${profile.admission_year} 인증`,
        item_condition: itemCondition,
        no_defect: noDefect,
        negotiable,
        free_period_ok: freePeriodOk,
        seller_name: profile.name,
        seller_major_year: `${profile.department} ${profile.admission_year} · ${
          profile.is_verified ? '학생증 인증 완료' : '미인증'
        }`,
        manner_grade: `${profile.manner_grade} ${profile.manner_score} / 4.5`,
        campus_zone: `${campusZone} 직거래`,
        urgency_badge: discount,
        image_url: uploadedUrls[0],
        image_urls: uploadedUrls,
        description:
          description.trim() ||
          `${campusZone}에서 공강 시간에 빠르고 안전하게 직거래 가능합니다.`,
      });

      saveDraftListing(null);
      onToast('물품이 등록되어 학우들에게 공유되었습니다!');
      onCreated(created);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7FB] pb-24 md:pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE6F3] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC] text-[#18181B]"
            aria-label="뒤로가기"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-[#18181B]">중고 물품 등록</h1>
        </div>
        <button
          type="button"
          onClick={handleSaveDraft}
          className="px-3.5 py-1.5 rounded-full bg-[#F5F2FC] text-[#5B37B7] text-xs font-semibold hover:bg-[#EDE7FB] transition-colors"
        >
          임시저장
        </button>
      </header>

      <form
        onSubmit={handleSubmit}
        className="max-w-3xl mx-auto px-4 md:px-6 pt-5 space-y-5"
      >
        {/* Photo Upload + Live Camera Strip */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
            {/* Trigger Tile */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowPhotoMenu((v) => !v)}
                className="w-24 h-24 rounded-2xl bg-white border border-dashed border-[#5B37B7]/40 hover:border-[#5B37B7] flex flex-col items-center justify-center gap-1 text-[#5B37B7] transition-colors"
              >
                <Camera className="w-6 h-6" />
                <span className="text-xs font-semibold tabular-nums">
                  사진 추가 {photos.length}/10
                </span>
              </button>
            </div>

            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="relative w-24 h-24 rounded-2xl overflow-hidden border border-[#EAE6F3] shrink-0 bg-white"
              >
                <SafeImage
                  src={photo.previewUrl}
                  alt={`업로드 사진 ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-[#B91C1C] text-white text-[10px] font-bold">
                    대표
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(photo.id)}
                  aria-label="사진 삭제"
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Explicit Quick Action Buttons for Camera & Gallery */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCameraOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EDE7FB] text-[#5B37B7] text-xs font-semibold hover:bg-[#5B37B7] hover:text-white transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span>실시간 카메라 촬영</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#EAE6F3] text-[#18181B] text-xs font-semibold hover:border-[#5B37B7]/40 transition-colors"
            >
              <ImagePlus className="w-4 h-4 text-[#5B37B7]" />
              <span>앨범에서 여러 장 선택</span>
            </button>
            {showPhotoMenu && (
              <span className="text-[11px] text-[#6B7280]">
                카메라 촬영 또는 앨범에서 최대 10장까지 첨부할 수 있어요.
              </span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleSelectFiles}
            className="hidden"
          />
        </section>

        {/* Barcode Auto-Fill Card */}
        <button
          type="button"
          onClick={handleBarcodeScan}
          disabled={isScanningBarcode}
          className="w-full text-left p-4 rounded-2xl bg-[#EDE7FB] border border-[#5B37B7]/20 hover:border-[#5B37B7] transition-all flex items-center gap-3.5"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#5B37B7] text-white flex items-center justify-center shrink-0">
            <ScanBarcode className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#18181B]">
                {isScanningBarcode
                  ? '전공 서적 바코드 인식 중...'
                  : '전공 서적 바코드 스캔하기'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#4C2A9A] text-white text-[11px] font-bold">
                1초 자동완성
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
              바코드만 찍으면 도서명, 출판사, 정가, 해당 학과 전공명이 1초 만에
              자동 입력됩니다.
            </p>
          </div>
        </button>

        {/* Form Fields */}
        <div className="bg-white border border-[#EAE6F3] rounded-3xl p-4 md:p-6 space-y-5">
          {/* Title */}
          <div className="space-y-1.5">
            <label
              htmlFor="listing-title"
              className="block text-xs font-bold text-[#18181B]"
            >
              상품 제목
            </label>
            <input
              id="listing-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="상품 제목을 입력하세요 (예: 2학년 기계설계 실습 공구 세트)"
              className="w-full h-11 px-4 rounded-xl bg-[#F8F7FB] border border-[#EAE6F3] text-sm text-[#18181B] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30 focus:border-[#5B37B7]"
            />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-[#18181B]">
              카테고리
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    category === cat
                      ? 'bg-[#4C2A9A] text-white'
                      : 'bg-[#F8F7FB] text-[#18181B] border border-[#EAE6F3] hover:border-[#5B37B7]/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Department Tag */}
          <div className="space-y-1.5">
            <label
              htmlFor="listing-dept"
              className="block text-xs font-bold text-[#18181B]"
            >
              학과 태그
            </label>
            <select
              id="listing-dept"
              value={departmentTag}
              onChange={(e) => setDepartmentTag(e.target.value)}
              className="w-full h-11 px-4 rounded-xl bg-[#F8F7FB] border border-[#EAE6F3] text-sm font-medium text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30 focus:border-[#5B37B7]"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Condition */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold text-[#18181B]">
              상품 상태
            </span>
            <div className="flex flex-wrap gap-2">
              {CONDITION_OPTIONS.map((cond) => (
                <button
                  key={cond}
                  type="button"
                  onClick={() => setItemCondition(cond)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    itemCondition === cond
                      ? 'bg-[#4C2A9A] text-white'
                      : 'bg-[#F8F7FB] text-[#18181B] border border-[#EAE6F3] hover:border-[#5B37B7]/40'
                  }`}
                >
                  {cond}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8F7FB] cursor-pointer">
              <button
                type="button"
                role="checkbox"
                aria-checked={noDefect}
                onClick={() => setNoDefect((v) => !v)}
                className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
                  noDefect
                    ? 'bg-[#4C2A9A] text-white'
                    : 'bg-white border border-[#EAE6F3]'
                }`}
              >
                {noDefect && <Check className="w-3.5 h-3.5" />}
              </button>
              <span className="text-xs font-medium text-[#18181B]">
                파손/작동 불량 없음
              </span>
            </label>
          </div>

          {/* Price & Negotiable */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="listing-price"
                className="block text-xs font-bold text-[#18181B]"
              >
                판매 가격
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#5B37B7]">
                  ₩
                </span>
                <input
                  id="listing-price"
                  type="number"
                  inputMode="numeric"
                  value={priceText}
                  onChange={(e) => setPriceText(e.target.value)}
                  placeholder="판매 가격 입력"
                  className="w-full h-11 pl-9 pr-10 rounded-xl bg-[#F8F7FB] border border-[#EAE6F3] text-sm font-semibold tabular-nums text-[#18181B] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30 focus:border-[#5B37B7]"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#6B7280]">
                  원
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="listing-orig-price"
                className="block text-xs font-bold text-[#18181B]"
              >
                정가 (선택 · 할인율 자동 표시)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B7280]">
                  ₩
                </span>
                <input
                  id="listing-orig-price"
                  type="number"
                  inputMode="numeric"
                  value={originalPriceText}
                  onChange={(e) => setOriginalPriceText(e.target.value)}
                  placeholder="예: 52000"
                  className="w-full h-11 pl-9 pr-10 rounded-xl bg-[#F8F7FB] border border-[#EAE6F3] text-sm tabular-nums text-[#18181B] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30 focus:border-[#5B37B7]"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#6B7280]">
                  원
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8F7FB]">
            <span className="text-xs font-semibold text-[#18181B]">
              가격 제안(네고) 받기
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={negotiable}
              onClick={() => setNegotiable((v) => !v)}
              className={`w-12 h-7 rounded-full p-1 transition-colors ${
                negotiable ? 'bg-[#4C2A9A]' : 'bg-gray-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  negotiable ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Meetup Zone */}
          <div className="space-y-2.5 p-4 rounded-2xl bg-[#F5F2FC]/70 border border-[#EAE6F3]">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
              <MapPin className="w-4 h-4 text-[#5B37B7]" />
              <span>선호 직거래 장소 선택</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ZONE_OPTIONS.map((zone) => (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setCampusZone(zone)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    campusZone === zone
                      ? 'bg-[#4C2A9A] text-white'
                      : 'bg-white text-[#18181B] border border-[#EAE6F3] hover:border-[#5B37B7]/40'
                  }`}
                >
                  {zone}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <button
                type="button"
                role="checkbox"
                aria-checked={freePeriodOk}
                onClick={() => setFreePeriodOk((v) => !v)}
                className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
                  freePeriodOk
                    ? 'bg-[#4C2A9A] text-white'
                    : 'bg-white border border-[#EAE6F3]'
                }`}
              >
                {freePeriodOk && <Check className="w-3.5 h-3.5" />}
              </button>
              <span className="text-xs font-semibold text-[#5B37B7]">
                공강 시간 빠른 직거래 환영
              </span>
            </label>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label
              htmlFor="listing-desc"
              className="block text-xs font-bold text-[#18181B]"
            >
              상세 설명 (선택)
            </label>
            <textarea
              id="listing-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="필기 여부, 사용 기간, 직거래 가능한 공강 요일 등을 적어주세요."
              className="w-full p-3.5 rounded-xl bg-[#F8F7FB] border border-[#EAE6F3] text-sm text-[#18181B] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30 focus:border-[#5B37B7]"
            />
          </div>
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-14 rounded-2xl bg-[#4C2A9A] hover:bg-[#5B37B7] text-white text-sm md:text-base font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#5B37B7]/25 disabled:opacity-60 active:scale-[0.99] transition-all"
        >
          <span>
            {isSubmitting
              ? '사진 업로드 및 물품 등록 중...'
              : '물품 등록 완료하고 학우들에게 알리기'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <CameraCaptureModal
        isOpen={isCameraOpen}
        title="중고 물품 실시간 촬영"
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraCaptured}
      />
    </div>
  );
}
