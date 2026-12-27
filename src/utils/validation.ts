import type { ContactInquiryInput, CreateRecommendationInput } from '@/src/types';

export type ValidationErrors<T> = Partial<Record<keyof T, string>>;

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates phone numbers commonly used in Indonesia (08..., 62..., +62...)
 * and international mobile numbers (9 to 15 digits).
 */
export function isValidPhoneNumber(value: string): boolean {
  const cleaned = value.trim();
  if (!/^[+\d\s()-]+$/.test(cleaned)) {
    return false;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    return false;
  }
  return true;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function validateRecommendationImage(file: File | null | undefined): string | null {
  if (!file) {
    return null;
  }
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
    return 'Format foto harus JPG, PNG, atau WebP.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Ukuran foto maksimal 5 MB.';
  }
  return null;
}

export const ACCEPTED_FAVICON_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
] as const;
export const MAX_FAVICON_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export function validateFaviconImage(file: File | null | undefined): string | null {
  if (!file) {
    return null;
  }
  if (!ACCEPTED_FAVICON_TYPES.includes(file.type as (typeof ACCEPTED_FAVICON_TYPES)[number])) {
    return 'Format ikon harus PNG, JPG, WebP, SVG, atau ICO.';
  }
  if (file.size > MAX_FAVICON_SIZE_BYTES) {
    return 'Ukuran ikon maksimal 2 MB.';
  }
  return null;
}

export function validateRecommendationInput(
  input: CreateRecommendationInput,
): ValidationErrors<CreateRecommendationInput> {
  const errors: ValidationErrors<CreateRecommendationInput> = {};

  if (!input.businessName.trim() || input.businessName.trim().length < 2) {
    errors.businessName = 'Mohon isi nama usaha atau lapak (minimal 2 karakter).';
  }

  if (!input.category) {
    errors.category = 'Mohon pilih kategori usaha.';
  }

  if (!input.fullAddress.trim() || input.fullAddress.trim().length < 10) {
    errors.fullAddress =
      'Mohon isi alamat lengkap usaha (nama jalan, area/patokan, serta kota/kabupaten).';
  }

  if (input.businessWhatsapp && input.businessWhatsapp.trim().length > 0) {
    if (!isValidPhoneNumber(input.businessWhatsapp)) {
      errors.businessWhatsapp =
        'Nomor WhatsApp tidak valid. Gunakan format seperti 0812xxxxxxxx atau +62812xxxxxxxx.';
    }
  }

  if (!input.reason.trim() || input.reason.trim().length < 20) {
    errors.reason =
      'Mohon jelaskan alasan rekomendasi secara singkat (minimal 20 karakter).';
  }

  const photoError = validateRecommendationImage(input.photoFile);
  if (photoError) {
    errors.photoFile = photoError;
  }

  if (!input.recommenderName.trim() || input.recommenderName.trim().length < 2) {
    errors.recommenderName = 'Mohon isi nama Anda sebagai perekomendasi.';
  }

  if (input.recommenderContact && input.recommenderContact.trim().length > 0) {
    const contact = input.recommenderContact.trim();
    if (!isValidEmail(contact) && !isValidPhoneNumber(contact)) {
      errors.recommenderContact =
        'Masukkan nomor WhatsApp/telepon atau alamat email yang valid.';
    }
  }

  return errors;
}

export function validateContactInquiry(
  input: ContactInquiryInput,
): ValidationErrors<ContactInquiryInput> {
  const errors: ValidationErrors<ContactInquiryInput> = {};

  if (!input.name.trim()) {
    errors.name = 'Mohon isi nama Anda.';
  }

  if (!input.email.trim() || !isValidEmail(input.email)) {
    errors.email = 'Mohon masukkan alamat email yang valid.';
  }

  if (!input.message.trim() || input.message.trim().length < 15) {
    errors.message = 'Mohon tuliskan pesan singkat (minimal 15 karakter).';
  }

  return errors;
}
