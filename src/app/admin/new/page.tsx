"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isValidBookCheckoutUrl, slugifyTitle } from "@/lib/validation";

const STORAGE_BUCKET = "book-covers";

const GENRE_OPTIONS = [
  "Fiction",
  "Essays",
  "Business",
  "Faith & Growth",
  "Memoir",
];

function parseOptionalPrice(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return Number.NaN;
  return parsed;
}

export default function NewBookPage() {
  const router = useRouter();

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Core metadata
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Essays");
  const [description, setDescription] = useState("");

  // Cover image upload
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);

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
    async function verifySession() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) {
        router.replace("/admin/login");
        return;
      }
      setIsCheckingAuth(false);
    }
    void verifySession();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    return () => {
      if (coverPreviewUrl) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
    };
  }, [coverPreviewUrl]);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugEditedManually) {
      setSlug(slugifyTitle(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugEditedManually(true);
    setSlug(slugifyTitle(value));
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl);
    }

    if (!file) {
      setCoverFile(null);
      setCoverPreviewUrl(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file (JPEG, PNG, or WebP).");
      setCoverFile(null);
      setCoverPreviewUrl(null);
      return;
    }

    setErrorMessage(null);
    setCoverFile(file);
    setCoverPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
      setErrorMessage("Book description / synopsis is required.");
      return;
    }
    if (!coverFile) {
      setErrorMessage("Please upload a book cover image.");
      return;
    }

    // Validate checkout URLs if provided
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

    // Validate optional numeric prices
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

      // 1. Upload cover image to `book-covers` bucket
      const fileExt =
        coverFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
        "jpg";
      const fileName = `${cleanSlug}-${Date.now()}.${fileExt}`;
      const storagePath = `covers/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, coverFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: coverFile.type,
        });

      if (uploadError) {
        setErrorMessage(`Cover upload failed: ${uploadError.message}`);
        setIsSubmitting(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);

      // 2. Insert book row into `public.books`
      const { error: insertError } = await supabase.from("books").insert({
        title: cleanTitle,
        slug: cleanSlug,
        subtitle: subtitle.trim() || null,
        description: cleanDescription,
        category: cleanCategory,
        cover_image_url: publicUrl,
        selar_digital_url: selarDigitalUrl.trim() || null,
        price_digital_ngn: digNgn,
        price_digital_usd: digUsd,
        selar_nigeria_physical_url: selarNigeriaPhysicalUrl.trim() || null,
        price_physical_ngn: physNgn,
        amazon_international_url: amazonInternationalUrl.trim() || null,
        price_physical_usd: physUsd,
        is_featured: isFeatured,
        is_published: isPublished,
      });

      if (insertError) {
        // Attempt to remove newly uploaded orphan cover if DB insert fails
        await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
        setErrorMessage(`Failed to save book: ${insertError.message}`);
        setIsSubmitting(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Unexpected error while creating book.");
      setIsSubmitting(false);
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-[#57534E]">
        Checking author session...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between border-b border-[#E7E0D5] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
            Author Studio
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917]">
            Add New Book
          </h1>
        </div>
        <Link
          href="/admin"
          className="rounded-md border border-[#E7E0D5] bg-[#F3EDE2] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] transition-colors"
        >
          ← Back to Admin
        </Link>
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
              htmlFor="book-title"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Title *
            </label>
            <input
              id="book-title"
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g., Letters from Lagos"
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-slug"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
              >
                URL Slug *
              </label>
              <input
                id="book-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="letters-from-lagos"
                className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
              />
              <p className="mt-1 text-xs text-[#57534E]">
                Page path: /books/{slug || "your-book-slug"}
              </p>
            </div>

            <div>
              <label
                htmlFor="book-category"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
              >
                Category / Genre *
              </label>
              <input
                id="book-category"
                list="genre-suggestions"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Essays"
                className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
              />
              <datalist id="genre-suggestions">
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label
              htmlFor="book-subtitle"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Subtitle (Optional)
            </label>
            <input
              id="book-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Reflections on Memory, Craft & Everyday Life"
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="book-description"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Synopsis / Description *
            </label>
            <textarea
              id="book-description"
              rows={6}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write the editorial synopsis shown on the book detail page..."
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>
        </section>

        {/* Cover Image Upload (Supabase Storage: book-covers) */}
        <section className="space-y-4 rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/45 p-6">
          <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
            Cover Thumbnail 
          </h2>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="w-32 shrink-0">
              <div className="aspect-[2/3] overflow-hidden rounded-xs border border-[#E7E0D5] bg-[#FAF7F2] shadow-md flex items-center justify-center text-center p-2">
                {coverPreviewUrl ? (
                  <img
                    src={coverPreviewUrl}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-[#57534E]">2:3 Cover Preview</span>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <label
                htmlFor="book-cover-file"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
              >
                Upload Cover Image *
              </label>
              <input
                id="book-cover-file"
                type="file"
                accept="image/*"
                required
                onChange={handleFileChange}
                className="block w-full text-xs text-[#57534E] file:mr-4 file:rounded-md file:border file:border-[#E7E0D5] file:bg-[#FAF7F2] file:px-3.5 file:py-2 file:text-xs file:font-medium file:text-[#1C1917] hover:file:border-[#1C1917]"
              />
              <p className="text-xs text-[#57534E]">
                Stored publicly in the <code className="text-[#1C1917]">book-covers</code> bucket.
                Portrait 2:3 covers look best in the catalog grid.
              </p>
            </div>
          </div>
        </section>

        {/* Format Links & Prices (Selar + Amazon KDP) */}
        <section className="space-y-6 rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/45 p-6">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
              Editions, Checkout Links &amp; Prices
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Leave any format blank if that edition is not available for this book.
            </p>
          </div>

          {/* 1. Digital PDF (Selar) */}
          <div className="space-y-3 border-t border-[#E7E0D5] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917]">
              1. Digital Edition (Instant PDF via Selar)
            </h3>
            <div>
              <label htmlFor="selar-digital-url" className="block text-xs text-[#57534E]">
                Selar Digital Product URL
              </label>
              <input
                id="selar-digital-url"
                type="url"
                value={selarDigitalUrl}
                onChange={(e) => setSelarDigitalUrl(e.target.value)}
                placeholder="https://selar.co/your-digital-book"
                className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="price-digital-ngn" className="block text-xs text-[#57534E]">
                  Digital Price (NGN ₦)
                </label>
                <input
                  id="price-digital-ngn"
                  type="number"
                  min="0"
                  step="any"
                  value={priceDigitalNgn}
                  onChange={(e) => setPriceDigitalNgn(e.target.value)}
                  placeholder="5000"
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="price-digital-usd" className="block text-xs text-[#57534E]">
                  Digital Price (USD $)
                </label>
                <input
                  id="price-digital-usd"
                  type="number"
                  min="0"
                  step="any"
                  value={priceDigitalUsd}
                  onChange={(e) => setPriceDigitalUsd(e.target.value)}
                  placeholder="9.99"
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
                <label htmlFor="selar-ng-url" className="block text-xs text-[#57534E]">
                  Selar Nigeria Hard Copy URL
                </label>
                <input
                  id="selar-ng-url"
                  type="url"
                  value={selarNigeriaPhysicalUrl}
                  onChange={(e) => setSelarNigeriaPhysicalUrl(e.target.value)}
                  placeholder="https://selar.co/your-ng-hardcopy"
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="price-physical-ngn" className="block text-xs text-[#57534E]">
                  NG Hard Copy Price (₦)
                </label>
                <input
                  id="price-physical-ngn"
                  type="number"
                  min="0"
                  step="any"
                  value={pricePhysicalNgn}
                  onChange={(e) => setPricePhysicalNgn(e.target.value)}
                  placeholder="15000"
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
                <label htmlFor="amazon-intl-url" className="block text-xs text-[#57534E]">
                  Amazon KDP Product URL
                </label>
                <input
                  id="amazon-intl-url"
                  type="url"
                  value={amazonInternationalUrl}
                  onChange={(e) => setAmazonInternationalUrl(e.target.value)}
                  placeholder="https://www.amazon.com/dp/..."
                  className="mt-1 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="price-physical-usd" className="block text-xs text-[#57534E]">
                  Intl Hard Copy Price ($)
                </label>
                <input
                  id="price-physical-usd"
                  type="number"
                  min="0"
                  step="any"
                  value={pricePhysicalUsd}
                  onChange={(e) => setPricePhysicalUsd(e.target.value)}
                  placeholder="19.99"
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
              Publish immediately on public storefront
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
              {isSubmitting ? "Saving Book..." : "Save & Publish Book"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}