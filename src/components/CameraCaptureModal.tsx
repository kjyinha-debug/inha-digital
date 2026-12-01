import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, X } from 'lucide-react';

interface CameraCaptureModalProps {
  isOpen: boolean;
  title?: string;
  onClose: () => void;
  onCapture: (file: File, previewUrl: string) => void;
}

export function CameraCaptureModal({
  isOpen,
  title = '실시간 카메라 촬영',
  onClose,
  onCapture,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    async function startCamera() {
      setIsStarting(true);
      setCameraError(null);
      stopStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          '이 브라우저에서는 실시간 카메라 스트림이 지원되지 않습니다. 아래 버튼으로 사진을 촬영하거나 업로드해 주세요.'
        );
        setIsStarting(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setCameraError(
          '카메라 접근 권한이 거부되었거나 연결된 카메라가 없습니다. 기기 카메라/앨범에서 직접 촬영·선택할 수 있습니다.'
        );
      } finally {
        if (!cancelled) setIsStarting(false);
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode]);

  function stopStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  function handleTakePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const previewUrl = URL.createObjectURL(blob);
        onCapture(file, previewUrl);
        onClose();
      },
      'image/jpeg',
      0.9
    );
  }

  function handleFallbackFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    onCapture(file, previewUrl);
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md bg-[#18181B] text-white rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#EDE7FB]" />
            <span className="text-sm font-semibold">{title}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) =>
                  prev === 'environment' ? 'user' : 'environment'
                )
              }
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
              aria-label="전/후면 카메라 전환"
              title="카메라 전환"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
              aria-label="카메라 닫기"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="relative aspect-[4/3] bg-black flex items-center justify-center overflow-hidden">
          {!cameraError ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {isStarting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs text-white/80">
                  카메라를 연결하는 중...
                </div>
              )}
              {/* Viewfinder framing guides */}
              <div className="pointer-events-none absolute inset-6 border border-white/25 rounded-2xl" />
            </>
          ) : (
            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6 text-[#EDE7FB]" />
              </div>
              <p className="text-xs leading-relaxed text-white/80">
                {cameraError}
              </p>
              <button
                type="button"
                onClick={() => fallbackInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B37B7] hover:bg-[#4C2A9A] text-white text-xs font-semibold transition-colors"
              >
                <Upload className="w-4 h-4" />
                기기 카메라 / 사진 파일 선택
              </button>
            </div>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />
        <input
          ref={fallbackInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFallbackFile}
          className="hidden"
        />

        <div className="px-5 py-4 flex items-center justify-between bg-[#18181B]">
          <button
            type="button"
            onClick={() => fallbackInputRef.current?.click()}
            className="text-xs text-white/80 hover:text-white underline underline-offset-4 whitespace-nowrap"
          >
            파일에서 선택
          </button>

          <button
            type="button"
            disabled={!!cameraError || isStarting}
            onClick={handleTakePhoto}
            className="w-16 h-16 rounded-full bg-white p-1 flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
            aria-label="사진 촬영"
          >
            <span className="w-full h-full rounded-full border-2 border-[#18181B] bg-white block" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="text-xs text-white/70 hover:text-white whitespace-nowrap"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
