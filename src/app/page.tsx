import Link from "next/link";
import BookCard from "@/components/BookCard";
import CategoryBar from "@/components/CategoryBar";
import { createClient } from "@/lib/supabase/server";
import type { Book } from "@/types/book";

export const revalidate = 60;

interface HomePageProps {
  searchParams: Promise<{ category?: string }>;
}

const DEFAULT_CATEGORIES = [
  "Fiction",
  "Essays",
  "Business",
  "Faith & Growth",
  "Memoir",
];

export default async function HomePage({ searchParams }: HomePageProps) {
  const { category } = await searchParams;
  const activeCategory = category?.trim() || "";

  const supabase = await createClient();

  const { data: allPublished, error } = await supabase
    .from("books")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch published books:", error.message);
  }

  const books: Book[] = (allPublished ?? []) as Book[];

  const dynamicCategories = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...books.map((b) => b.category).filter((c): c is string => Boolean(c)),
    ])
  );

  const featuredBook =
    !activeCategory ? books.find((b) => b.is_featured) ?? null : null;

  const filteredBooks = activeCategory
    ? books.filter(
        (b) => b.category.toLowerCase() === activeCategory.toLowerCase()
      )
    : books;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Quiet Editorial Header */}
      <section className="border-b border-[#E7E0D5] pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
          Author Catalog &amp; Reading Room
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
          Stories, Essays &amp; Practical Guides
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57534E] sm:text-base">
          Browse published titles with instant digital PDFs and Nigerian hard copies via Selar, or
          order international print editions via Amazon KDP.
        </p>
      </section>

      {/* Featured Book Spotlight (shown on full catalog view when marked featured) */}
      {featuredBook && (
        <section
          aria-label="Featured book"
          className="mt-8 rounded-lg border border-[#E7E0D5] bg-[#F3EDE2] p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8">
            <div className="mx-auto w-40 sm:w-48 md:col-span-3 md:w-full">
              <Link href={`/books/${featuredBook.slug}`} className="block group">
                <div className="aspect-[2/3] overflow-hidden rounded-sm bg-[#FAF7F2] shadow-md">
                  <img
                    src={featuredBook.cover_image_url}
                    alt={featuredBook.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
              </Link>
            </div>

            <div className="md:col-span-9 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#3F6212]/10 px-2.5 py-0.5 text-xs font-medium text-[#3F6212]">
                  Featured Title
                </span>
                <span className="text-xs font-medium text-[#57534E]">
                  {featuredBook.category}
                </span>
              </div>

              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                <Link
                  href={`/books/${featuredBook.slug}`}
                  className="hover:text-[#9A3412] transition-colors"
                >
                  {featuredBook.title}
                </Link>
              </h2>

              {featuredBook.subtitle && (
                <p className="font-serif italic text-sm text-[#57534E] sm:text-base">
                  {featuredBook.subtitle}
                </p>
              )}

              <p className="max-w-prose text-sm leading-relaxed text-[#57534E] line-clamp-3">
                {featuredBook.description}
              </p>

              <div className="pt-2">
                <Link
                  href={`/books/${featuredBook.slug}`}
                  className="inline-flex items-center rounded-md bg-[#1C1917] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#292524] transition-colors"
                >
                  Place an Order
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Horizontal Category Filter Bar */}
      <div className="mt-8">
        <CategoryBar
          categories={dynamicCategories}
          activeCategory={activeCategory}
        />
      </div>

      {/* Catalog Grid */}
      <section aria-label="Book catalog" className="mt-8">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
            {activeCategory ? activeCategory : "All Published Titles"}
          </h2>
          <span className="text-xs text-[#57534E]">
            {filteredBooks.length} {filteredBooks.length === 1 ? "book" : "books"}
          </span>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/60 px-6 py-12 text-center">
            <p className="font-serif text-lg text-[#1C1917]">
              No published books in this category yet.
            </p>
            <p className="mt-1 text-sm text-[#57534E]">
              Try selecting another genre pill or view the full catalog.
            </p>
            {activeCategory && (
              <Link
                href="/"
                className="mt-4 inline-block rounded-md border border-[#1C1917] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EDE2]"
              >
                Show All Titles
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}