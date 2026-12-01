import { createClient } from '@supabase/supabase-js';
import {
  ChatMessage,
  Listing,
  StudentProfile,
  StudentVerification,
} from '../types/marketplace';
import {
  DEFAULT_PROFILE,
  SEED_CHAT_MESSAGES,
  SEED_LISTINGS,
} from '../data/seedData';

export const SUPABASE_URL = 'https://pfblxfyifhfgvtcfnfyx.supabase.co';
export const SUPABASE_ANON_KEY =
  'sb_publishable_WbMYL5bCWLIcFowbaJuLbQ_Kvkzg9fk';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

const STORAGE_KEYS = {
  LISTINGS: 'inhatc_market_listings_v1',
  MESSAGES: 'inhatc_market_messages_v1',
  PROFILE: 'inhatc_market_profile_v1',
  LIKED_IDS: 'inhatc_market_liked_ids_v1',
  VERIFICATIONS: 'inhatc_market_verifications_v1',
  DRAFT: 'inhatc_market_listing_draft_v1',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota failures
  }
}

export function getLikedListingIds(): string[] {
  return readLocal<string[]>(STORAGE_KEYS.LIKED_IDS, []);
}

export function saveLikedListingIds(ids: string[]): void {
  writeLocal(STORAGE_KEYS.LIKED_IDS, ids);
}

export function getDraftListing(): Record<string, unknown> | null {
  return readLocal<Record<string, unknown> | null>(STORAGE_KEYS.DRAFT, null);
}

export function saveDraftListing(draft: Record<string, unknown> | null): void {
  if (!draft) {
    localStorage.removeItem(STORAGE_KEYS.DRAFT);
  } else {
    writeLocal(STORAGE_KEYS.DRAFT, draft);
  }
}

export async function uploadListingImage(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `listings/${safeName}`;

  try {
    const { data, error } = await supabase.storage
      .from('listing-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (!error && data) {
      const { data: pubData } = supabase.storage
        .from('listing-images')
        .getPublicUrl(data.path);
      if (pubData?.publicUrl) {
        return pubData.publicUrl;
      }
    }
  } catch {
    // fallback to compressed DataURL below
  }

  return await fileToCompressedDataUrl(file);
}

function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        resolve('');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export async function fetchListings(): Promise<{
  listings: Listing[];
  fromSupabase: boolean;
}> {
  const localListings = readLocal<Listing[]>(STORAGE_KEYS.LISTINGS, SEED_LISTINGS);

  try {
    const { data, error } = await supabase
      .from('listings')
      .select(
        'id, title, price_krw, original_price_krw, category, department_tag, item_condition, no_defect, negotiable, free_period_ok, seller_name, seller_major_year, manner_grade, campus_zone, urgency_badge, image_url, image_urls, likes_count, chat_count, created_at'
      )
      .order('created_at', { ascending: false });

    if (!error && data) {
      if (data.length > 0) {
        const normalized = (data as Listing[]).map((item) => ({
          ...item,
          image_urls:
            Array.isArray(item.image_urls) && item.image_urls.length > 0
              ? item.image_urls
              : item.image_url
              ? [item.image_url]
              : [],
        }));
        writeLocal(STORAGE_KEYS.LISTINGS, normalized);
        return { listings: normalized, fromSupabase: true };
      }
      // Supabase reachable and empty -> seed or return local
      return { listings: localListings, fromSupabase: true };
    }
  } catch {
    // fallback to local
  }

  return { listings: localListings, fromSupabase: false };
}

export async function createListingRecord(
  payload: Omit<Listing, 'id' | 'created_at' | 'likes_count' | 'chat_count'>
): Promise<Listing> {
  const exactRow = {
    title: payload.title,
    price_krw: payload.price_krw,
    original_price_krw: payload.original_price_krw,
    category: payload.category,
    department_tag: payload.department_tag,
    item_condition: payload.item_condition,
    no_defect: payload.no_defect,
    negotiable: payload.negotiable,
    free_period_ok: payload.free_period_ok,
    seller_name: payload.seller_name,
    seller_major_year: payload.seller_major_year,
    manner_grade: payload.manner_grade,
    campus_zone: payload.campus_zone,
    urgency_badge: payload.urgency_badge,
    image_url: payload.image_url,
    image_urls: payload.image_urls,
    likes_count: 0,
    chat_count: 0,
  };

  let created: Listing = {
    ...exactRow,
    id: crypto.randomUUID ? crypto.randomUUID() : `local-${Date.now()}`,
    created_at: new Date().toISOString(),
    description: payload.description,
  };

  try {
    const { data, error } = await supabase
      .from('listings')
      .insert(exactRow)
      .select(
        'id, title, price_krw, original_price_krw, category, department_tag, item_condition, no_defect, negotiable, free_period_ok, seller_name, seller_major_year, manner_grade, campus_zone, urgency_badge, image_url, image_urls, likes_count, chat_count, created_at'
      )
      .single();

    if (!error && data) {
      created = { ...(data as Listing), description: payload.description };
    }
  } catch {
    // keep local created item
  }

  const current = readLocal<Listing[]>(STORAGE_KEYS.LISTINGS, SEED_LISTINGS);
  writeLocal(STORAGE_KEYS.LISTINGS, [created, ...current.filter((i) => i.id !== created.id)]);
  return created;
}

export async function toggleListingLike(
  listingId: string,
  newLikesCount: number
): Promise<void> {
  const current = readLocal<Listing[]>(STORAGE_KEYS.LISTINGS, SEED_LISTINGS);
  writeLocal(
    STORAGE_KEYS.LISTINGS,
    current.map((item) =>
      item.id === listingId ? { ...item, likes_count: newLikesCount } : item
    )
  );

  try {
    await supabase
      .from('listings')
      .update({ likes_count: newLikesCount })
      .eq('id', listingId);
  } catch {
    // local cache already updated
  }
}

export async function fetchChatMessages(listingId?: string): Promise<ChatMessage[]> {
  const localMessages = readLocal<ChatMessage[]>(
    STORAGE_KEYS.MESSAGES,
    SEED_CHAT_MESSAGES
  );

  try {
    let query = supabase
      .from('chat_messages')
      .select('*')
      .order('created_at', { ascending: true });

    if (listingId) {
      query = query.eq('listing_id', listingId);
    }

    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      return data as ChatMessage[];
    }
  } catch {
    // fallback to local
  }

  if (listingId) {
    const filtered = localMessages.filter((m) => m.listing_id === listingId);
    return filtered.length > 0 ? filtered : localMessages;
  }
  return localMessages;
}

export async function sendChatMessage(
  msg: Omit<ChatMessage, 'id' | 'created_at'>
): Promise<ChatMessage> {
  let saved: ChatMessage = {
    ...msg,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        listing_id: msg.listing_id,
        sender_name: msg.sender_name,
        sender_role: msg.sender_role,
        message_text: msg.message_text,
        image_url: msg.image_url ?? null,
        is_read: msg.is_read ?? true,
        appointment_slot: msg.appointment_slot ?? null,
        appointment_zone: msg.appointment_zone ?? null,
      })
      .select('*')
      .single();

    if (!error && data) {
      saved = data as ChatMessage;
    }
  } catch {
    // local persistence below
  }

  const current = readLocal<ChatMessage[]>(
    STORAGE_KEYS.MESSAGES,
    SEED_CHAT_MESSAGES
  );
  writeLocal(STORAGE_KEYS.MESSAGES, [...current, saved]);
  return saved;
}

export async function fetchStudentProfile(): Promise<StudentProfile> {
  const localProfile = readLocal<StudentProfile>(
    STORAGE_KEYS.PROFILE,
    DEFAULT_PROFILE
  );

  try {
    const { data, error } = await supabase
      .from('student_profiles')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      const merged = { ...DEFAULT_PROFILE, ...(data as Partial<StudentProfile>) };
      writeLocal(STORAGE_KEYS.PROFILE, merged);
      return merged;
    }
  } catch {
    // fallback to local
  }

  return localProfile;
}

export async function submitStudentVerification(
  verification: StudentVerification
): Promise<{ profile: StudentProfile; savedRemote: boolean }> {
  let savedRemote = false;

  try {
    const { error } = await supabase.from('student_verifications').insert({
      student_id: verification.student_id,
      webmail: verification.webmail,
      method: verification.method,
      verification_code: verification.verification_code ?? null,
      card_image_url: verification.card_image_url ?? null,
      verified: true,
    });
    if (!error) savedRemote = true;
  } catch {
    // local persistence fallback
  }

  const existing = readLocal<StudentVerification[]>(
    STORAGE_KEYS.VERIFICATIONS,
    []
  );
  writeLocal(STORAGE_KEYS.VERIFICATIONS, [
    { ...verification, created_at: new Date().toISOString() },
    ...existing,
  ]);

  const currentProfile = readLocal<StudentProfile>(
    STORAGE_KEYS.PROFILE,
    DEFAULT_PROFILE
  );
  const updatedProfile: StudentProfile = {
    ...currentProfile,
    student_id: verification.student_id || currentProfile.student_id,
    is_verified: true,
    verification_note:
      verification.method === 'webmail'
        ? `인하공전 웹메일(${verification.webmail}) 및 학생 교차 인증 완료 회원`
        : '인하공전 웹메일 및 모바일 학생증 2차 교차 인증 완료 회원',
  };
  writeLocal(STORAGE_KEYS.PROFILE, updatedProfile);

  try {
    await supabase
      .from('student_profiles')
      .update({
        student_id: updatedProfile.student_id,
        is_verified: true,
        verification_note: updatedProfile.verification_note,
      })
      .eq('id', updatedProfile.id);
  } catch {
    // ignore
  }

  return { profile: updatedProfile, savedRemote };
}
