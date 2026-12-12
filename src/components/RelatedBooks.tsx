import Link from "next/link";
import BookCard from "@/components/BookCard";
import type { Book } from "@/types/book";

export type RelatedBookItem = Pick<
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

interface RelatedBooksProps {
  category: string;
  books: RelatedBookItem[];
}

export default function RelatedBooks({ category, books }: RelatedBooksProps) {
  if (!books || books.length === 0) {
    return null;
  }

  const visibleBooks = books.slice(0, 4);

  return (
    <section
      aria-labelledby="related-books-heading"
      className="mt-16 border-t border-[#E7E0D5] bg-[#F3EDE2]"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
              Cross-Book Discovery
            </p>
            <h2
              id="related-books-heading"
              className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#1C1917]"
            >
              More in {category}
            </h2>
          </div>

          <Link
            href={`/categories/${encodeURIComponent(category.toLowerCase())}`}
            className="text-xs font-medium text-[#1C1917] underline decoration-[#9A3412] underline-offset-4 hover:text-[#9A3412] transition-colors"
          >
            View all in {category} →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {visibleBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </div>
    </section>
  );
}