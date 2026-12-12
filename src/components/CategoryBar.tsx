import Link from "next/link";

interface CategoryBarProps {
  categories: string[];
  activeCategory?: string;
}

export default function CategoryBar({
  categories,
  activeCategory = "",
}: CategoryBarProps) {
  const normalizedActive = activeCategory.trim().toLowerCase();

  return (
    <nav
      aria-label="Filter books by category"
      className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      <div className="flex w-max items-center gap-2.5 pb-1 sm:w-auto sm:flex-wrap">
        <Link
          href="/"
          aria-current={!normalizedActive ? "page" : undefined}
          className={`rounded-full border px-4 py-1.5 text-xs font-medium tracking-wide transition-colors ${
            !normalizedActive
              ? "border-[#9A3412] bg-[#9A3412] text-[#FAF7F2]"
              : "border-[#E7E0D5] bg-[#F3EDE2] text-[#1C1917] hover:border-[#9A3412] hover:text-[#9A3412]"
          }`}
        >
          All Titles
        </Link>

        {categories.map((category) => {
          const isActive = category.trim().toLowerCase() === normalizedActive;
          const href = `/categories/${encodeURIComponent(
            category.trim().toLowerCase()
          )}`;

          return (
            <Link
              key={category}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                isActive
                  ? "border-[#9A3412] bg-[#9A3412] text-[#FAF7F2]"
                  : "border-[#E7E0D5] bg-[#F3EDE2] text-[#1C1917] hover:border-[#9A3412] hover:text-[#9A3412]"
              }`}
            >
              {category}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}