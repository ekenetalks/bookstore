export interface Book {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string;
  category: string;
  cover_image_url: string;

  // Format 1: Instant Digital PDF (Selar)
  selar_digital_url: string | null;
  price_digital_ngn: number | null;
  price_digital_usd: number | null;

  // Format 2: Hard Copy Nigeria Delivery (Selar Physical)
  selar_nigeria_physical_url: string | null;
  price_physical_ngn: number | null;

  // Format 3: Hard Copy International Delivery (Amazon KDP)
  amazon_international_url: string | null;
  price_physical_usd: number | null;

  is_featured: boolean;
  is_published: boolean;
  created_at: string;
}

export type BookCardItem = Pick<
  Book,
  | "id"
  | "title"
  | "slug"
  | "category"
  | "cover_image_url"
  | "price_digital_ngn"
  | "price_digital_usd"
  | "price_physical_ngn"
  | "price_physical_usd"
>;

export type BookFormatType =
  | "selar_digital"
  | "selar_nigeria_physical"
  | "amazon_international";

export interface BookInsertInput {
  title: string;
  slug: string;
  subtitle?: string | null;
  description: string;
  category: string;
  cover_image_url: string;
  selar_digital_url?: string | null;
  price_digital_ngn?: number | null;
  price_digital_usd?: number | null;
  selar_nigeria_physical_url?: string | null;
  price_physical_ngn?: number | null;
  amazon_international_url?: string | null;
  price_physical_usd?: number | null;
  is_featured?: boolean;
  is_published?: boolean;
}

export type BookUpdateInput = Partial<BookInsertInput>;