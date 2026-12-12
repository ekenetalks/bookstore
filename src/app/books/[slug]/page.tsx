import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FormatButtons from "@/components/FormatButtons";
import RelatedBooks from "@/components/RelatedBooks";
import { createClient } from "@/lib/supabase/server";
import type { Book } from "@/types/book";

export const revalidate = 60;

interface BookDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BookDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: book } = await supabase
    .from("books")
    .select("title, subtitle, description, cover_image_url")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (!book) {
    return {
      title: "Book Not Found",
    };
  }

  return {
    title: book.title,
    description: book.subtitle || book.description.slice(0, 160),
    openGraph: {
      title: book.title,
      description: book.subtitle || book.description.slice(0, 160),
      images: book.cover_image_url ? [book.cover_image_url] : [],
    },
  };
}

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  // Fetch the published book by slug
  const { data: bookData, error } = await supabase
    .from("books")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !bookData) {
    notFound();
  }

  const book = bookData as Book;

  // Fetch up to 4 related books in the same category for cross-book discovery
  const { data: relatedData } = await supabase
    .from("books")
    .select(
      "id, title, slug, category, cover_image_url, price_digital_ngn, price_digital_usd, price_physical_ngn, price_physical_usd"
    )
    .eq("category", book.category)
    .eq("is_published", true)
    .neq("id", book.id)
    .order("created_at", { ascending: false })
    .limit(4);

  const relatedBooks = (relatedData ?? []) as Pick<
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
  >[];

  // Format availability summary
  const availableFormats: string[] = [];
  if (book.selar_digital_url) availableFormats.push("Digital PDF");
  if (book.selar_nigeria_physical_url) availableFormats.push("Nigeria Hard Copy");
  if (book.amazon_international_url) availableFormats.push("International Hard Copy");

  return (
    <div>
      <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#57534E]"
        >
          <Link href="/" className="hover:text-[#1C1917] transition-colors">
            Catalog
          </Link>
          <span>/</span>
          <Link
            href={`/categories/${encodeURIComponent(book.category.toLowerCase())}`}
            className="text-[#9A3412] hover:underline"
          >
            {book.category}
          </Link>
          <span>/</span>
          <span className="text-[#1C1917] font-medium truncate max-w-[220px] sm:max-w-none">
            {book.title}
          </span>
        </nav>

        {/* Two-Column Editorial Layout */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14 items-start">
          {/* Left Column: Sticky Book Cover */}
          <div className="mx-auto w-60 sm:w-72 lg:col-span-5 lg:w-full lg:max-w-sm lg:sticky lg:top-24">
            <div className="aspect-[2/3] overflow-hidden rounded-sm border border-[#E7E0D5] bg-[#F3EDE2] shadow-md">
              <img
                src={book.cover_image_url}
                alt={`Cover of ${book.title}`}
                className="h-full w-full object-cover"
              />
            </div>

            {availableFormats.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 lg:justify-start">
                <span className="rounded-full bg-[#3F6212]/10 px-3 py-1 text-xs font-medium text-[#3F6212]">
                  {availableFormats.length}{" "}
                  {availableFormats.length === 1 ? "Format" : "Formats"} Available
                </span>
              </div>
            )}
          </div>

          {/* Right Column: Title, Subtitle, Format Selector & Synopsis */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/categories/${encodeURIComponent(book.category.toLowerCase())}`}
                className="rounded-full border border-[#E7E0D5] bg-[#F3EDE2] px-3 py-0.5 text-xs font-medium text-[#9A3412] hover:border-[#9A3412] transition-colors"
              >
                {book.category}
              </Link>
              {book.is_featured && (
                <span className="rounded-full bg-[#3F6212]/10 px-2.5 py-0.5 text-xs font-medium text-[#3F6212]">
                  Featured Edition
                </span>
              )}
            </div>

            <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
              {book.title}
            </h1>

            {book.subtitle && (
              <p className="mt-2.5 font-serif italic text-base text-[#57534E] sm:text-lg">
                {book.subtitle}
              </p>
            )}

            {/* Stacked 3-Format Checkout Buttons */}
            <FormatButtons
              selarDigitalUrl={book.selar_digital_url}
              priceDigitalNgn={book.price_digital_ngn}
              priceDigitalUsd={book.price_digital_usd}
              selarNigeriaPhysicalUrl={book.selar_nigeria_physical_url}
              pricePhysicalNgn={book.price_physical_ngn}
              amazonInternationalUrl={book.amazon_international_url}
              pricePhysicalUsd={book.price_physical_usd}
            />

            {/* Editorial Synopsis */}
            <section
              aria-labelledby="synopsis-heading"
              className="mt-8 border-t border-[#E7E0D5] pt-6"
            >
              <h2
                id="synopsis-heading"
                className="text-xs font-semibold uppercase tracking-widest text-[#57534E]"
              >
                About This Book
              </h2>
              <div className="mt-4 max-w-prose space-y-4 text-base leading-relaxed text-[#1C1917]/90 whitespace-pre-line">
                {book.description}
              </div>
            </section>
          </div>
        </div>
      </article>

      {/* Cross-Book Discovery Shelf ("More in [Category]") */}
      {relatedBooks.length > 0 && (
        <RelatedBooks category={book.category} books={relatedBooks} />
      )}
    </div>
  );
}