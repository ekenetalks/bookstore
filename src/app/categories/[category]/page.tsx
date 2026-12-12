import type { Metadata } from "next";
import Link from "next/link";
import CategoryBar from "@/components/CategoryBar";
import BookCard from "@/components/BookCard";
import { createClient } from "@/lib/supabase/server";
import type { Book } from "@/types/book";

export const revalidate = 60;

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

const DEFAULT_CATEGORIES = [
  "Tech",
  "Lifestyle",
  "Academics",
  "Faith & Growth",
  "Memoir",
];

function formatCategoryLabel(rawSlug: string): string {
  const decoded = decodeURIComponent(rawSlug).replace(/-/g, " ").trim();
  if (!decoded) return "Category";
  return decoded
    .split(/\s+/)
    .map((word) =>
      word.toLowerCase() === "&"
        ? "&"
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(" ");
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const label = formatCategoryLabel(category);

  return {
    title: `${label} Books`,
    description: `Browse published ${label} titles with instant digital PDFs and Nigerian hard copies via Selar, or international print editions via Amazon KDP.`,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const decodedParam = decodeURIComponent(category).replace(/-/g, " ").trim();
  const displayTitle = formatCategoryLabel(category);

  const supabase = await createClient();

  const { data: publishedRows, error } = await supabase
    .from("books")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch books for category page:", error.message);
  }

  const allBooks: Book[] = (publishedRows ?? []) as Book[];

  // Match case-insensitively and resolve canonical category casing from DB if present
  const matchedBook = allBooks.find(
    (b) => b.category.toLowerCase() === decodedParam.toLowerCase()
  );
  const canonicalCategory = matchedBook ? matchedBook.category : displayTitle;

  const filteredBooks = allBooks.filter(
    (b) => b.category.toLowerCase() === canonicalCategory.toLowerCase()
  );

  const categories = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...allBooks.map((b) => b.category).filter((c): c is string => Boolean(c)),
    ])
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-2 text-xs text-[#57534E]"
      >
        <Link href="/" className="hover:text-[#1C1917] transition-colors">
          All Titles
        </Link>
        <span>/</span>
        <span className="font-medium text-[#9A3412]">{canonicalCategory}</span>
      </nav>

      {/* Genre Shelf Header */}
      <section className="border-b border-[#E7E0D5] pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
          Category Shelf
        </p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
            {canonicalCategory}
          </h1>
          <p className="text-xs text-[#57534E]">
            {filteredBooks.length}{" "}
            {filteredBooks.length === 1 ? "title available" : "titles available"}
          </p>
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57534E] sm:text-base">
          Explore {canonicalCategory.toLowerCase()} editions available as instant digital PDFs or
          Nigerian hard copies via Selar, and international hard copies via Amazon KDP.
        </p>
      </section>

      {/* Horizontal Category Filter Pills */}
      <div className="mt-8">
        <CategoryBar
          categories={categories}
          activeCategory={canonicalCategory}
        />
      </div>

      {/* Filtered Shelf Grid */}
      <section aria-label={`${canonicalCategory} books`} className="mt-8">
        {filteredBooks.length === 0 ? (
          <div className="rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/60 px-6 py-12 text-center">
            <p className="font-serif text-lg text-[#1C1917]">
              No published books in {canonicalCategory} yet.
            </p>
            <p className="mt-1 text-sm text-[#57534E]">
              Check another genre above or return to the full author catalog.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-md bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#292524] transition-colors"
            >
              Browse All Books
            </Link>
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