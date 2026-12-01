export type ScreenRoute =
  | 'home'
  | 'create'
  | 'detail'
  | 'chat'
  | 'safezone'
  | 'verification'
  | 'profile';

export type BottomTab = 'home' | 'chat' | 'safezone' | 'profile';

export interface Listing {
  id: string;
  title: string;
  price_krw: number;
  original_price_krw: number | null;
  category: string;
  department_tag: string;
  item_condition: string;
  no_defect: boolean;
  negotiable: boolean;
  free_period_ok: boolean;
  seller_name: string;
  seller_major_year: string;
  manner_grade: string;
  campus_zone: string;
  urgency_badge: string | null;
  image_url: string;
  image_urls: string[];
  likes_count: number;
  chat_count: number;
  created_at: string;
  description?: string;
}

export interface ChatMessage {
  id: string;
  listing_id: string | null;
  sender_name: string;
  sender_role: 'buyer' | 'seller' | 'system';
  message_text: string;
  image_url?: string | null;
  is_read?: boolean;
  appointment_slot?: string | null;
  appointment_zone?: string | null;
  created_at: string;
}

export interface StudentVerification {
  id?: string;
  student_id: string;
  webmail: string;
  method: 'webmail' | 'student_card';
  verification_code?: string;
  card_image_url?: string | null;
  verified: boolean;
  created_at?: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  student_id: string;
  department: string;
  admission_year: string;
  avatar_url: string;
  is_verified: boolean;
  verification_note: string;
  manner_grade: string;
  manner_score: number;
  manner_percentile: string;
  no_show_count: number;
  completed_trades: number;
  total_compliments: number;
  compliment_punctual: number;
  compliment_accurate: number;
  compliment_kind: number;
}

export interface CampusSafeSpot {
  id: string;
  name: string;
  sublabel: string;
  building: string;
  cctvCount: number;
  securityNote: string;
  popularTimes: string;
}

export interface BarcodeBookPreset {
  barcode: string;
  title: string;
  publisher: string;
  original_price_krw: number;
  price_krw: number;
  category: string;
  department_tag: string;
  description: string;
}
