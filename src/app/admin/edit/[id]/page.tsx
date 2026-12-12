"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isValidBookCheckoutUrl, slugifyTitle } from "@/lib/validation";
import type { Book } from "@/types/book";

const STORAGE_BUCKET = "book-covers";

const GENRE_OPTIONS = [
  "Fiction",
  "Essays",
  "Business",
  "Faith & Growth",
  "Memoir",
];

function extractStoragePathFromUrl(publicUrl: string): string | null {
  try {
    const parsed = new URL(publicUrl);
    const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = parsed.pathname.slice(idx + marker.length);
    return decodeURIComponent(rawPath) || null;
  } catch {
    return null;
  }
}

function parseOptionalPrice(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return Number.NaN;
  return parsed;
}

export default function EditBookPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const bookId = params?.id;

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notFoundBook, setNotFoundBook] = useState(false);

  // Core metadata
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Essays");
  const [description, setDescription] = useState("");

  // Cover image state
  const [existingCoverUrl, setExistingCoverUrl] = useState("");
  const [newCoverFile, setNewCoverFile] = useState<File | null>(null);
  const [newCoverPreviewUrl, setNewCoverPreviewUrl] = useState<string | null>(
    null
  );

  // Format 1: Instant Digital PDF (Selar)
  const [selarDigitalUrl, setSelarDigitalUrl] = useState("");
  const [priceDigitalNgn, setPriceDigitalNgn] = useState("");
  const [priceDigitalUsd, setPriceDigitalUsd] = useState("");

  // Format 2: Hard Copy Nigeria Delivery (Selar Physical)
  const [selarNigeriaPhysicalUrl, setSelarNigeriaPhysicalUrl] = useState("");
  const [pricePhysicalNgn, setPricePhysicalNgn] = useState("");

  // Format 3: Hard Copy International Delivery (Amazon KDP)
  const [amazonInternationalUrl, setAmazonInternationalUrl] = useState("");
  const [pricePhysicalUsd, setPricePhysicalUsd] = useState("");

  // Publishing flags
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadBook() {
      if (!bookId) {
        setNotFoundBook(true);
        setIsLoading(false);
        return;
      }

      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;

        if (!user) {
          router.replace("/admin/login");
          return;
        }

        const { data, error } = await supabase
          .from("books")
          .select("*")
          .eq("id", bookId)
          .maybeSingle();

        if (!active) return;

        if (error) {
          setErrorMessage(`Failed to load book: ${error.message}`);
          setIsLoading(false);
          return;
        }

        if (!data) {
          setNotFoundBook(true);
          setIsLoading(false);
          return;
        }

        const book = data as Book;
        setTitle(book.title);
        setSlug(book.slug);
        setSubtitle(book.subtitle ?? "");
        setCategory(book.category);
        setDescription(book.description);
        setExistingCoverUrl(book.cover_image_url);

        setSelarDigitalUrl(book.selar_digital_url ?? "");
        setPriceDigitalNgn(
          book.price_digital_ngn !== null && book.price_digital_ngn !== undefined
            ? String(book.price_digital_ngn)
            : ""
        );
        setPriceDigitalUsd(
          book.price_digital_usd !== null && book.price_digital_usd !== undefined
            ? String(book.price_digital_usd)
            : ""
        );

        setSelarNigeriaPhysicalUrl(book.selar_nigeria_physical_url ?? "");
        setPricePhysicalNgn(
          book.price_physical_ngn !== null && book.price_physical_ngn !== undefined
            ? String(book.price_physical_ngn)
            : ""
        );

        setAmazonInternationalUrl(book.amazon_international_url ?? "");
        setPricePhysicalUsd(
          book.price_physical_usd !== null && book.price_physical_usd !== undefined
            ? String(book.price_physical_usd)
            : ""
        );

        setIsFeatured(Boolean(book.is_featured));
        setIsPublished(Boolean(book.is_published));
        setIsLoading(false);
      } catch {
        if (active) {
          setErrorMessage("Unexpected error loading book details.");
          setIsLoading(false);
        }
      }
    }

    void loadBook();
    return () => {
      active = false;
    };
  }, [bookId, router]);

  useEffect(() => {
    return () => {
      if (newCoverPreviewUrl) {
        URL.revokeObjectURL(newCoverPreviewUrl);
      }
    };
  }, [newCoverPreviewUrl]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (newCoverPreviewUrl) {
      URL.revokeObjectURL(newCoverPreviewUrl);
    }

    if (!file) {
      setNewCoverFile(null);
      setNewCoverPreviewUrl(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file (JPEG, PNG, or WebP).");
      setNewCoverFile(null);
      setNewCoverPreviewUrl(null);
      return;
    }

    setErrorMessage(null);
    setNewCoverFile(file);
    setNewCoverPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!bookId) return;

    setErrorMessage(null);

    const cleanTitle = title.trim();
    const cleanSlug = slugifyTitle(slug || cleanTitle);
    const cleanCategory = category.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle) {
      setErrorMessage("Book title is required.");
      return;
    }
    if (!cleanSlug) {
      setErrorMessage("A valid URL slug is required.");
      return;
    }
    if (!cleanCategory) {
      setErrorMessage("Category is required.");
      return;
    }
    if (!cleanDescription) {
      setErrorMessage("Book synopsis / description is required.");
      return;
    }

    const urlChecks: { label: string; url: string }[] = [
      { label: "Selar Digital PDF URL", url: selarDigitalUrl },
      { label: "Selar Nigeria Hard Copy URL", url: selarNigeriaPhysicalUrl },
      { label: "Amazon KDP International URL", url: amazonInternationalUrl },
    ];

    for (const item of urlChecks) {
      if (item.url.trim() && !isValidBookCheckoutUrl(item.url.trim())) {
        setErrorMessage(
          `${item.label} must start with https://selar.co, https://selar.com, https://www.amazon. (or https://amazon.), or https://amzn.to.`
        );
        return;
      }
    }

    const digNgn = parseOptionalPrice(priceDigitalNgn);
    const digUsd = parseOptionalPrice(priceDigitalUsd);
    const physNgn = parseOptionalPrice(pricePhysicalNgn);
    const physUsd = parseOptionalPrice(pricePhysicalUsd);

    if (
      [digNgn, digUsd, physNgn, physUsd].some(
        (n) => n !== null && Number.isNaN(n)
      )
    ) {
      setErrorMessage("Prices must be valid non-negative numbers.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      let finalCoverUrl = existingCoverUrl;
      let uploadedNewPath: string | null = null;
      const previousStoragePath = extractStoragePathFromUrl(existingCoverUrl);

      // 1. Upload replacement cover if selected
      if (newCoverFile) {
        const fileExt =
          newCoverFile.name
            .split(".")
            .pop()
            ?.toLowerCase()
            .replace(/[^a-z0-9]/g, "") || "jpg";
        const storagePath = `covers/${cleanSlug}-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, newCoverFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: newCoverFile.type,
          });

        if (uploadError) {
          setErrorMessage(`Cover upload failed: ${uploadError.message}`);
          setIsSubmitting(false);
          return;
        }

        uploadedNewPath = storagePath;
        const {
          data: { publicUrl },
        } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
        finalCoverUrl = publicUrl;
      }

      // 2. Update book record in `public.books`
      const { error: updateError } = await supabase
        .from("books")
        .update({
          title: cleanTitle,
          slug: cleanSlug,
          subtitle: subtitle.trim() || null,
          description: cleanDescription,
          category: cleanCategory,
          cover_image_url: finalCoverUrl,
          selar_digital_url: selarDigitalUrl.trim() || null,
          price_digital_ngn: digNgn,
          price_digital_usd: digUsd,
          selar_nigeria_physical_url: selarNigeriaPhysicalUrl.trim() || null,
          price_physical_ngn: physNgn,
          amazon_international_url: amazonInternationalUrl.trim() || null,
          price_physical_usd: physUsd,
          is_featured: isFeatured,
          is_published: isPublished,
        })
        .eq("id", bookId);

      if (updateError) {
        if (uploadedNewPath) {
          await supabase.storage.from(STORAGE_BUCKET).remove([uploadedNewPath]);
        }
        setErrorMessage(`Failed to update book: ${updateError.message}`);
        setIsSubmitting(false);
        return;
      }

      // 3. Remove replaced old cover from Supabase Storage
      if (
        uploadedNewPath &&
        previousStoragePath &&
        previousStoragePath !== uploadedNewPath
      ) {
        await supabase.storage.from(STORAGE_BUCKET).remove([previousStoragePath]);
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Unexpected error while saving changes.");
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-[#57534E]">
        Loading book details...
      </div>
    );
  }

  if (notFoundBook) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/60 p-8 text-center">
          <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Book Not Found
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            This catalog entry could not be found.
          </p>
          <Link
            href="/admin"
            className="mt-5 inline-block rounded-md bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
          >
            ← Back to Admin Library
          </Link>
        </div>
      </div>
    );
  }

  const displayedCover = newCoverPreviewUrl || existingCoverUrl;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E0D5] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
            Author Studio
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917]">
            Edit Book
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {slug && (
            <Link
              href={`/books/${slug}`}
              target="_blank"
              className="rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              View Live Page ↗
            </Link>
          )}
          <Link
            href="/admin"
            className="rounded-md border border-[#E7E0D5] bg-[#F3EDE2] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C1917]"
          >
            ← Back to Admin
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8" noValidate>
        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-[#9A3412]/40 bg-[#9A3412]/10 px-4 py-3 text-sm font-medium text-[#9A3412]"
          >
            {errorMessage}
          </div>
        )}

        {/* Editorial Details */}
        <section className="space-y-5 rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/45 p-6">
          <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
            Book Details &amp; Synopsis
          </h2>

          <div>
            <label
              htmlFor="edit-title"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Title *
            </label>
            <input
              id="edit-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-slug"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
              >
                URL Slug *
              </label>
              <input
                id="edit-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(slugifyTitle(e.target.value))}
                className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-category"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
              >
                Category / Genre *
              </label>
              <input
                id="edit-category"
                list="edit-genre-suggestions"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
              />
              <datalist id="edit-genre-suggestions">
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-subtitle"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Subtitle (Optional)
            </label>
            <input
              id="edit-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-description"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Synopsis / Description *
            </label>
            <textarea
              id="edit-description"
              rows={6}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>
        </section>

        {/* Cover Image */}
        <section className="space-y-4 rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/45 p-6">
          <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
            Cover Thumbnail
          </h2>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="w-32 shrink-0">
              <div className="aspect-[2/3] overflow-hidden rounded-xs border border-[#E7E0D5] bg-[#FAF7F2] shadow-md">
                {displayedCover && (
                  <img
                    src={displayedCover}
                    alt={title || "Book cover"}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <label
                htmlFor="edit-cover-file"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
              >
                Replace Cover Image (Optional)
              </label>
              <input
                id="edit-cover-file"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="block w-full text-xs text-[#57534E] file:mr-4 file:rounded-md file:border file:border-[#E7E0D5] file:bg-[#FAF7F2] file:px-3.5 file:py-2 file:text-xs file:font-medium file:text-[#1C1917] hover:file:border-[#1C1917]"
              />
              <p className="text-xs text-[#57534E]">
                Uploading a new cover stores it in <code className="text-[#1C1917]">book-covers</code>{" "}
                and deletes the prior cover file automatically.
              </p>
            </div>
          </div>
        </section>

        {/* Format Links & Prices */}
        <section className="space-y-6 rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/45 p-6">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
              Editions, Checkout Links &amp; Prices
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Clear a format URL to hide that button on the book page.
            </p>
          </div>

          {/* 1. Digital PDF (Selar) */}
          <div className="space-y-3 border-t border-[#E7E0D5] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917]">
              1. Digital Edition (Instant PDF via Selar)
            </h3>
            <div>
              <label htmlFor="edit-selar-digital-url" className="block text-xs text-[#57534E]">
                Selar Digital Product URL
              </label>
              <input
                id="edit-selar-digital-url"
                type="url"
                value={selarDigitalUrl}
                onChange={(e) => setSelarDigitalUrl(e.target.value)}
                placeholder="https://selar.co/your-digital-book"
                className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-price-digital-ngn" className="block text-xs text-[#57534E]">
                  Digital Price (NGN ₦)
                </label>
                <input
                  id="edit-price-digital-ngn"
                  type="number"
                  min="0"
                  step="any"
                  value={priceDigitalNgn}
                  onChange={(e) => setPriceDigitalNgn(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="edit-price-digital-usd" className="block text-xs text-[#57534E]">
                  Digital Price (USD $)
                </label>
                <input
                  id="edit-price-digital-usd"
                  type="number"
                  min="0"
                  step="any"
                  value={priceDigitalUsd}
                  onChange={(e) => setPriceDigitalUsd(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Hard Copy Nigeria Delivery (Selar Physical) */}
          <div className="space-y-3 border-t border-[#E7E0D5] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9A3412]">
              2. Hard Copy — Nigeria Delivery (Selar Physical)
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="edit-selar-ng-url" className="block text-xs text-[#57534E]">
                  Selar Nigeria Hard Copy URL
                </label>
                <input
                  id="edit-selar-ng-url"
                  type="url"
                  value={selarNigeriaPhysicalUrl}
                  onChange={(e) => setSelarNigeriaPhysicalUrl(e.target.value)}
                  placeholder="https://selar.co/your-ng-hardcopy"
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="edit-price-physical-ngn" className="block text-xs text-[#57534E]">
                  NG Hard Copy Price (₦)
                </label>
                <input
                  id="edit-price-physical-ngn"
                  type="number"
                  min="0"
                  step="any"
                  value={pricePhysicalNgn}
                  onChange={(e) => setPricePhysicalNgn(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Hard Copy International Delivery (Amazon KDP) */}
          <div className="space-y-3 border-t border-[#E7E0D5] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3F6212]">
              3. Hard Copy — International Delivery (Amazon KDP)
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="edit-amazon-intl-url" className="block text-xs text-[#57534E]">
                  Amazon KDP Product URL
                </label>
                <input
                  id="edit-amazon-intl-url"
                  type="url"
                  value={amazonInternationalUrl}
                  onChange={(e) => setAmazonInternationalUrl(e.target.value)}
                  placeholder="https://www.amazon.com/dp/..."
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="edit-price-physical-usd" className="block text-xs text-[#57534E]">
                  Intl Hard Copy Price ($)
                </label>
                <input
                  id="edit-price-physical-usd"
                  type="number"
                  min="0"
                  step="any"
                  value={pricePhysicalUsd}
                  onChange={(e) => setPricePhysicalUsd(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Visibility & Spotlight */}
        <section className="flex flex-col gap-4 rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/45 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-[#E7E0D5] accent-[#1C1917]"
              />
              Published on public storefront
            </label>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-[#E7E0D5] accent-[#3F6212]"
              />
              Feature in homepage spotlight banner
            </label>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-4 py-2.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-[#1C1917] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#292524] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}