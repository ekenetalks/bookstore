import Link from "next/link";
import type { Book } from "@/types/book";

interface BookCardProps {
  book: Pick<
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
}

function getStartingPriceLabel(book: BookCardProps["book"]): string | null {
  const ngnPrices = [book.price_digital_ngn, book.price_physical_ngn].filter(
    (p): p is number => typeof p === "number" && Number.isFinite(p) && p > 0
  );
  const usdPrices = [book.price_digital_usd, book.price_physical_usd].filter(
    (p): p is number => typeof p === "number" && Number.isFinite(p) && p > 0
  );

  const minNgn = ngnPrices.length > 0 ? Math.min(...ngnPrices) : null;
  const minUsd = usdPrices.length > 0 ? Math.min(...usdPrices) : null;

  if (minNgn !== null && minUsd !== null) {
    return `From ₦${minNgn.toLocaleString()} . $${minUsd}`;
  }
  if (minNgn !== null) {
    return `From ₦${minNgn.toLocaleString()}`;
  }
  if (minUsd !== null) {
    return `From $${minUsd}`;
  }
  return null;
}

export default function BookCard({ book }: BookCardProps) {
  const startingPrice = getStartingPriceLabel(book);

  return (
    <article className="group flex flex-col">
      <Link
        href={`/books/${book.slug}`}
        className="block overflow-hidden rounded-xs border border-[#E7E0D5] bg-[#F3EDE2] shadow-md transition-shadow duration-300 group-hover:shadow-lg"
      >
        <div className="aspect-[2/3] w-full overflow-hidden">
          <img
            src={book.cover_image_url}
            alt={`Cover of ${book.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>
      </Link>

      <div className="mt-3.5 flex flex-1 flex-col justify-between space-y-1.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9A3412]">
            {book.category}
          </p>
          <h3 className="mt-1 font-serif text-lg font-semibold leading-snug text-[#1C1917]">
            <Link
              href={`/books/${book.slug}`}
              className="decoration-[#9A3412] underline-offset-4 group-hover:underline"
            >
              {book.title}
            </Link>
          </h3>
        </div>

        <p className="pt-0.5 text-xs font-medium tabular-nums text-[#57534E]">
          {startingPrice ?? "View formats & pricing"}
        </p>
      </div>
    </article>
  );
}