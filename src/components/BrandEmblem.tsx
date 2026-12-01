import React, { useState } from 'react';
import { Package } from 'lucide-react';

export function InhaCrestEmblem({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="인하공전 엠블럼"
    >
      <path
        d="M20 3L34 8.5V19.5C34 28.2 27.9 34.8 20 37.5C12.1 34.8 6 28.2 6 19.5V8.5L20 3Z"
        fill="#5B37B7"
      />
      <path
        d="M20 5.5L31.5 10V19.2C31.5 26.6 26.5 32.1 20 34.6C13.5 32.1 8.5 26.6 8.5 19.2V10L20 5.5Z"
        fill="#4C2A9A"
        stroke="#EDE7FB"
        strokeWidth="1.2"
      />
      <path
        d="M12.5 17.5L20 12.5L27.5 17.5L20 20.5L12.5 17.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M14.5 20.8V24.8C14.5 26.2 17 27.5 20 27.5C23 27.5 25.5 26.2 25.5 24.8V20.8L20 23L14.5 20.8Z"
        fill="#EDE7FB"
      />
      <circle cx="28.5" cy="12" r="2.2" fill="#FBBF24" />
    </svg>
  );
}

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F5F2FC] to-[#EDE7FB] text-[#5B37B7] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8 opacity-60 mb-1" />
        <span className="text-[11px] font-medium text-[#6B7280] px-2 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function formatKrw(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}

export function calcDiscountPercent(
  price: number,
  original: number | null
): number | null {
  if (!original || original <= price) return null;
  return Math.round(((original - price) / original) * 100);
}
