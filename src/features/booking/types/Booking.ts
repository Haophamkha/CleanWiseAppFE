import type { FavoriteWorker } from "@/features/favorite-worker/types/FavoriteWorker";

export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "WALLET";

export type PaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export type CreateBookingRequest = {
  duplicate_confirmation_token?: string;
  service_id: number;
  address_id: number;
  delivery_address_id?: number;
  service_data: Record<string, any>;
  note?: string;
  voucher_code?: string;
  payment_method: PaymentMethod;
  preferred_worker_id?: number | null;
};

export type DuplicateBookingWarning = {
  confirmation_token: string;
  conflicts: { booking_id: number; booking_code: string; service_name: string;
    address: string; scheduled_start: string; scheduled_end: string }[];
};

export type FavoriteWorkerAvailabilityRequest = Pick<
  CreateBookingRequest,
  "service_id" | "address_id" | "service_data"
>;

export type BookingFavoriteWorker = FavoriteWorker & {
  availability: "AVAILABLE" | "BUSY" | "UNAVAILABLE";
};

export type FavoriteWorkerAvailabilityResponse = {
  results: BookingFavoriteWorker[];
  first_schedule: { scheduled_start: string; scheduled_end: string };
  session_count: number;
};

export type BookingWorker = {
  worker_id: number;
  first_name: string;
  last_name: string;
  avatar: string | null;
  bio: string | null;
  experience_years: number;
  average_rating: string;
  total_completed_jobs: number;
  is_favorite: boolean;
};

export type BookingScheduleImage = {
  id: number;
  image: string;
  image_type: "BEFORE" | "AFTER" | "ISSUE" | "OTHER";
  note: string | null;
  created_at: string;
};

export type BookingScheduleDetail = {
  id: number;
  assignment_id: number | null;
  conversation_id: number | null;
  sequence_no: number;
  scheduled_start: string;
  scheduled_end: string;
  actual_start: string | null;
  actual_end: string | null;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "MISSED";
  note: string | null;
  cancel_reason?: string | null;
  worker: BookingWorker | null;
  images?: BookingScheduleImage[];
};

export type BookingStatus =
  | "PENDING"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export type BookingPayment = {
  id: number;
  amount: string;
  method: PaymentMethod | string;
  method_display: string;
  status: PaymentStatus | string;
  status_display: string;
  transaction_code: string | null;
  paid_at: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type BookingListItem = {
  id: number;
  next_schedule_start?: string | null;
  booking_code: string;
  service_name: string;
  status: BookingStatus;
  payment_status: string;
  subtotal_amount: string | null;
  discount_amount: string;
  total_amount: string | null;
  created_at: string;
};

export type BookingListResponse = {
  results: BookingListItem[];
  count: number;
  page: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
  page_size: number;
};

export type BookingAddress = {
  id: number;
  label: string | null;
  address_line: string;
  ward: string | null;
  city: string;
  receiver_name: string;
  receiver_phone: string;
  latitude: string | null;
  longitude: string | null;
};

export type BookingDetail = {
  id: number;
  booking_code: string;
  service_name: string;
  form_schema: Record<string, any>;
  pricing_config: Record<string, any>;
  service_data: Record<string, any>;
  address: BookingAddress;
  // ĐỔI: thêm delivery_address — null với dịch vụ 1 địa chỉ,
  // có giá trị với dịch vụ cần 2 địa chỉ (vd chuyển nhà).
  delivery_address: BookingAddress | null;
  note: string | null;
  status: BookingStatus;
  payment_status: string;
  payment: BookingPayment | null;
  preferred_worker?: number | null;
  preferred_worker_expires_at?: string | null;
  price_breakdown: {
    subtotal_amount: string | null;
    discount_amount: string;
    total_amount: string | null;
    pricing_config_snapshot?: Record<string, any>;
    voucher?: {
      code: string;
      name: string;
    } | null;
  } | null;
  subtotal_amount: string | null;
  discount_amount: string;
  total_amount: string | null;
  schedules: BookingScheduleDetail[];
  refunded_amount: string;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type CancelScheduleResult = {
  schedule_id: number;
  schedule_status: BookingScheduleDetail["status"];
  booking_status: BookingStatus;
  payment_status: string;
  refunded_amount: string;
};
