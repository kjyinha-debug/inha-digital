import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  CreditCard,
  Flame,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  Timer,
  Upload,
} from 'lucide-react';
import { submitStudentVerification, uploadListingImage } from '../lib/supabase';
import { StudentProfile } from '../types/marketplace';
import { InhaCrestEmblem, SafeImage } from './BrandEmblem';
import { CameraCaptureModal } from './CameraCaptureModal';

interface VerificationScreenProps {
  profile: StudentProfile;
  onBack: () => void;
  onVerified: (updatedProfile: StudentProfile) => void;
  onToast: (msg: string) => void;
}

export function VerificationScreen({
  profile,
  onBack,
  onVerified,
  onToast,
}: VerificationScreenProps) {
  const [method, setMethod] = useState<'webmail' | 'student_card'>('webmail');
  const [studentId, setStudentId] = useState(profile.student_id || '202328014');
  const [otpDigits, setOtpDigits] = useState(['4', '8', '2', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(178); // 02:58
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [cardFile, setCardFile] = useState<File | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(
    2,
    '0'
  )}:${String(secondsLeft % 60).padStart(2, '0')}`;

  function handleOtpChange(index: number, val: string) {
    const clean = val.replace(/[^0-9]/g, '');
    if (!clean) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      const next = [...otpDigits];
      chars.forEach((c, i) => {
        if (index + i < 6) next[index + i] = c;
      });
      setOtpDigits(next);
      const nextFocus = Math.min(5, index + chars.length);
      otpRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleResendCode() {
    setSecondsLeft(180);
    setOtpDigits(['4', '8', '2', '9', '1', '5']);
    onToast(`${studentId || '202328014'}@itc.ac.kr로 새 인증번호를 발송했습니다.`);
  }

  function handleCardFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCardFile(file);
    setCardPreviewUrl(URL.createObjectURL(file));
    e.target.value = '';
  }

  async function handleCompleteVerification(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId.trim()) {
      onToast('학번을 입력해 주세요.');
      return;
    }

    if (method === 'webmail') {
      const code = otpDigits.join('');
      if (code.length < 6) {
        onToast('6자리 인증번호를 모두 입력해 주세요.');
        return;
      }
    } else if (!cardPreviewUrl) {
      onToast('모바일 학생증을 촬영하거나 이미지를 업로드해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      let uploadedCardUrl: string | null = null;
      if (method === 'student_card' && cardFile) {
        uploadedCardUrl = await uploadListingImage(cardFile);
      }

      const { profile: updated } = await submitStudentVerification({
        student_id: studentId.trim(),
        webmail: `${studentId.trim()}@itc.ac.kr`,
        method,
        verification_code: method === 'webmail' ? otpDigits.join('') : undefined,
        card_image_url: uploadedCardUrl,
        verified: true,
      });

      onToast('인하공전 재학생 인증이 완료되었습니다!');
      onVerified(updated);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7FB] pb-14">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE6F3] px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#F5F2FC] text-[#18181B]"
          aria-label="뒤로가기"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#EAE6F3] shadow-xs">
          <InhaCrestEmblem className="w-5 h-5" />
          <span className="text-xs font-bold text-[#18181B]">
            인하공업전문대학
          </span>
        </div>

        <div className="w-10" />
      </header>

      <form
        onSubmit={handleCompleteVerification}
        className="max-w-xl mx-auto px-4 md:px-6 pt-5 space-y-5"
      >
        {/* Hero Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F5F2FC] to-[#EDE7FB] border border-[#EAE6F3] p-5 md:p-6 flex items-center justify-between gap-4">
          <div className="space-y-2 z-10">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[#5B37B7] text-[11px] font-bold border border-[#EAE6F3]">
              <ShieldCheck className="w-3.5 h-3.5" />
              캠퍼스 안전마켓
            </span>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#18181B] leading-tight">
              인하공전 학우들만의
              <br />
              안전한 캠퍼스 마켓
            </h1>
            <p className="text-xs text-[#6B7280] leading-relaxed max-w-xs">
              외부인 없는 100% 재학생 안심 직거래, 지금 인증하고 시작하세요.
            </p>
          </div>

          {/* Crisp Building Emblem Illustration */}
          <div className="w-24 h-24 rounded-2xl bg-[#5B37B7]/10 flex items-center justify-center shrink-0 relative">
            <div className="w-16 h-20 rounded-xl bg-[#4C2A9A]/85 flex flex-col items-center justify-center gap-1.5 p-2 shadow-sm">
              <div className="grid grid-cols-2 gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-white/80" />
                <span className="w-2.5 h-2.5 rounded-xs bg-white/80" />
                <span className="w-2.5 h-2.5 rounded-xs bg-white/80" />
                <span className="w-2.5 h-2.5 rounded-xs bg-white/80" />
              </div>
              <span className="w-4 h-4 rounded-t-md bg-white/90 mt-1" />
            </div>
            <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#B91C1C] text-white flex items-center justify-center border-2 border-white shadow">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Social Proof Pill */}
        <div className="rounded-2xl bg-[#EDE7FB]/70 border border-[#EAE6F3] py-3 px-4 text-center">
          <p className="text-xs md:text-sm font-bold text-[#18181B] inline-flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#B91C1C]" />
            <span>
              현재 재학생{' '}
              <span className="text-[#5B37B7] underline underline-offset-2 tabular-nums">
                7,420명
              </span>
              이 인증을 마쳤습니다
            </span>
          </p>
        </div>

        {/* Verification Method Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#EDE7FB]/70 border border-[#EAE6F3]">
          <button
            type="button"
            onClick={() => setMethod('webmail')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              method === 'webmail'
                ? 'bg-[#4C2A9A] text-white shadow-sm'
                : 'text-[#6B7280] hover:text-[#18181B]'
            }`}
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>웹메일 인증 (@itc.ac.kr)</span>
          </button>
          <button
            type="button"
            onClick={() => setMethod('student_card')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              method === 'student_card'
                ? 'bg-[#4C2A9A] text-white shadow-sm'
                : 'text-[#6B7280] hover:text-[#18181B]'
            }`}
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>모바일 학생증 촬영</span>
          </button>
        </div>

        {/* Method 1: Webmail Verification */}
        {method === 'webmail' ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="student-webmail-id"
                className="block text-xs font-bold text-[#18181B]"
              >
                인하공전 웹메일 계정
              </label>
              <div className="flex items-stretch rounded-2xl overflow-hidden bg-white border border-[#EAE6F3] focus-within:ring-2 focus-within:ring-[#5B37B7]/30">
                <div className="flex items-center pl-3.5 text-[#6B7280]">
                  <CreditCard className="w-4 h-4" />
                </div>
                <input
                  id="student-webmail-id"
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="학번 입력 (예: 202328014)"
                  className="flex-1 h-12 px-3 text-sm font-semibold tabular-nums text-[#18181B] focus:outline-none"
                />
                <span className="px-3.5 flex items-center bg-[#F5F2FC] text-xs font-bold text-[#5B37B7] border-l border-[#EAE6F3]">
                  @itc.ac.kr
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280]">
                학교 이메일로 발송된 6자리 인증번호를 입력해주세요.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#18181B]">
                  인증번호 6자리
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-[#B91C1C] tabular-nums">
                    <Timer className="w-3.5 h-3.5" />
                    {formattedTimer}
                  </span>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="font-bold text-[#5B37B7] underline underline-offset-2"
                  >
                    재발송
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className={`h-14 rounded-2xl bg-white border text-center text-lg font-extrabold tabular-nums text-[#18181B] focus:outline-none transition-all ${
                      digit
                        ? 'border-[#5B37B7] ring-1 ring-[#5B37B7]/20'
                        : 'border-[#EAE6F3] focus:border-[#5B37B7] focus:ring-2 focus:ring-[#5B37B7]/30'
                    }`}
                    aria-label={`인증번호 ${idx + 1}번째 자리`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#F5F2FC]/80 border border-[#EAE6F3] text-xs text-[#6B7280] leading-relaxed">
              <Info className="w-4 h-4 text-[#5B37B7] shrink-0 mt-0.5" />
              <p>
                인증 메일 수신이 늦어질 경우 스팸 메일함을 확인하시거나 웹메일
                포털(mail.itc.ac.kr)에 직접 로그인해 주세요.
              </p>
            </div>
          </div>
        ) : (
          /* Method 2: Mobile Student Card Camera / Upload */
          <div className="bg-white border border-[#EAE6F3] rounded-3xl p-5 space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="student-card-id"
                className="block text-xs font-bold text-[#18181B]"
              >
                학번 확인
              </label>
              <input
                id="student-card-id"
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="학번 입력 (예: 202328014)"
                className="w-full h-11 px-4 rounded-xl bg-[#F8F7FB] border border-[#EAE6F3] text-sm font-semibold tabular-nums text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#5B37B7]/30"
              />
            </div>

            <div className="rounded-2xl border border-dashed border-[#5B37B7]/40 bg-[#F8F7FB] p-5 text-center space-y-3">
              {cardPreviewUrl ? (
                <div className="space-y-3">
                  <div className="aspect-[16/10] max-w-xs mx-auto rounded-2xl overflow-hidden border border-[#EAE6F3]">
                    <SafeImage
                      src={cardPreviewUrl}
                      alt="모바일 학생증 미리보기"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs font-semibold text-emerald-700">
                    학생증 이미지가 준비되었습니다. 아래 인증 완료 버튼을 눌러주세요.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 py-3">
                  <Camera className="w-8 h-8 text-[#5B37B7] mx-auto" />
                  <p className="text-xs font-bold text-[#18181B]">
                    인하공전 모바일 학생증 또는 실물 학생증 촬영
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    학번과 학과가 보이도록 촬영하거나 스크린샷을 올려주세요.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4C2A9A] text-white text-xs font-bold hover:bg-[#5B37B7]"
                >
                  <Camera className="w-4 h-4" />
                  <span>카메라로 학생증 촬영</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#EAE6F3] text-[#18181B] text-xs font-bold hover:border-[#5B37B7]/40"
                >
                  <Upload className="w-4 h-4 text-[#5B37B7]" />
                  <span>캡처 이미지 업로드</span>
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleCardFileChange}
                className="hidden"
              />
            </div>
          </div>
        )}

        {/* Crimson Red Submit CTA */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-14 rounded-2xl bg-[#B91C1C] hover:bg-[#A61B1B] text-white text-sm md:text-base font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#B91C1C]/20 active:scale-[0.99] transition-all disabled:opacity-60"
        >
          <span>
            {isSubmitting
              ? '재학생 인증 처리 중...'
              : '인하공전 재학생 인증 완료하기'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#6B7280] text-center">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>
            제출된 정보는 재학생 인증 후 즉시 마스킹 처리되어 안전하게
            보관됩니다.
          </span>
        </p>
      </form>

      <CameraCaptureModal
        isOpen={isCameraOpen}
        title="모바일/실물 학생증 촬영"
        onClose={() => setIsCameraOpen(false)}
        onCapture={(file, previewUrl) => {
          setCardFile(file);
          setCardPreviewUrl(previewUrl);
        }}
      />
    </div>
  );
}
