"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Book } from "@/types/book";

const STORAGE_BUCKET = "book-covers";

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

export default function AdminDashboardPage() {
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadAdminLibrary = useCallback(async () => {
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/admin/login");
        return;
      }

      setUserEmail(user.email ?? null);

      const { data, error } = await supabase
        .from("books")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setStatusMessage({
          type: "error",
          text: `Failed to load catalog: ${error.message}`,
        });
      } else {
        setBooks((data ?? []) as Book[]);
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Unexpected error while loading the admin dashboard.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAdminLibrary();
  }, [loadAdminLibrary]);

  async function handleTogglePublish(book: Book) {
    setBusyId(book.id);
    setStatusMessage(null);

    try {
      const supabase = createClient();
      const nextPublished = !book.is_published;

      const { error } = await supabase
        .from("books")
        .update({ is_published: nextPublished })
        .eq("id", book.id);

      if (error) {
        setStatusMessage({
          type: "error",
          text: `Could not update publish status: ${error.message}`,
        });
        return;
      }

      setBooks((prev) =>
        prev.map((item) =>
          item.id === book.id ? { ...item, is_published: nextPublished } : item
        )
      );
      setStatusMessage({
        type: "success",
        text: `"${book.title}" is now ${nextPublished ? "published on the storefront" : "saved as a draft"}.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteBook(book: Book) {
    const confirmed = window.confirm(
      `Delete "${book.title}"? This will remove the book record and attempt to remove its cover image from Supabase Storage.`
    );
    if (!confirmed) return;

    setBusyId(book.id);
    setStatusMessage(null);

    try {
      const supabase = createClient();

      // 1. Delete database row first
      const { error: deleteError } = await supabase
        .from("books")
        .delete()
        .eq("id", book.id);

      if (deleteError) {
        setStatusMessage({
          type: "error",
          text: `Failed to delete book: ${deleteError.message}`,
        });
        return;
      }

      // 2. Clean up orphan cover file in `book-covers` bucket if hosted there
      let storageWarning = "";
      const storagePath = extractStoragePathFromUrl(book.cover_image_url);
      if (storagePath) {
        const { error: storageError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .remove([storagePath]);

        if (storageError) {
          storageWarning = ` (Note: cover cleanup warning: ${storageError.message})`;
        }
      }

      setBooks((prev) => prev.filter((item) => item.id !== book.id));
      setStatusMessage({
        type: "success",
        text: `Deleted "${book.title}"${storageWarning}.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  const publishedCount = books.filter((b) => b.is_published).length;
  const draftCount = books.length - publishedCount;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 border-b border-[#E7E0D5] pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
            Author Library &amp; Catalog Controls
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1C1917]">
            Manage Books
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E]">
            {userEmail ? `Signed in as ${userEmail} · ` : ""}
            {publishedCount} published · {draftCount} draft
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/new"
            className="inline-flex items-center rounded-md bg-[#1C1917] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#292524] transition-colors"
          >
            + Add New Book
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-md border border-[#E7E0D5] bg-[#F3EDE2] px-3.5 py-2.5 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {statusMessage && (
        <div
          role="status"
          className={`mt-6 rounded-md border px-4 py-3 text-sm ${
            statusMessage.type === "error"
              ? "border-[#9A3412]/40 bg-[#9A3412]/10 text-[#9A3412]"
              : "border-[#3F6212]/30 bg-[#3F6212]/10 text-[#3F6212]"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Book Library Table / List */}
      <section aria-label="Books library" className="mt-8">
        {isLoading ? (
          <div className="rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/50 p-10 text-center text-sm text-[#57534E]">
            Loading your book catalog...
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/60 p-12 text-center">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              No books in your catalog yet
            </h2>
            <p className="mt-2 text-sm text-[#57534E]">
              Upload your first book cover to Supabase Storage and add Selar or Amazon KDP links.
            </p>
            <Link
              href="/admin/new"
              className="mt-5 inline-flex items-center rounded-md bg-[#1C1917] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#292524] transition-colors"
            >
              + Add Your First Book
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/35">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E0D5] bg-[#F3EDE2] text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                  <th className="py-3.5 pl-4 pr-3">Book</th>
                  <th className="px-3 py-3.5">Category</th>
                  <th className="px-3 py-3.5">Formats Configured</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="py-3.5 pl-3 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E0D5]">
                {books.map((book) => {
                  const isRowBusy = busyId === book.id;
                  const formatCount = [
                    book.selar_digital_url,
                    book.selar_nigeria_physical_url,
                    book.amazon_international_url,
                  ].filter(Boolean).length;

                  return (
                    <tr
                      key={book.id}
                      className="hover:bg-[#F3EDE2]/60 transition-colors"
                    >
                      <td className="py-4 pl-4 pr-3">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={book.cover_image_url}
                            alt={book.title}
                            className="h-14 w-10 shrink-0 rounded-xs border border-[#E7E0D5] object-cover shadow-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/books/${book.slug}`}
                                className="font-serif font-semibold text-[#1C1917] hover:text-[#9A3412] truncate"
                              >
                                {book.title}
                              </Link>
                              {book.is_featured && (
                                <span className="rounded bg-[#3F6212]/10 px-1.5 py-0.5 text-[11px] font-medium text-[#3F6212]">
                                  Featured
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#57534E] truncate">
                              /books/{book.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-4 text-xs font-medium text-[#57534E]">
                        {book.category}
                      </td>

                      <td className="px-3 py-4 text-xs text-[#57534E]">
                        {formatCount} {formatCount === 1 ? "edition" : "editions"}
                      </td>

                      <td className="px-3 py-4">
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() => void handleTogglePublish(book)}
                          className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                            book.is_published
                              ? "bg-[#3F6212]/15 text-[#3F6212] hover:bg-[#3F6212]/25"
                              : "bg-[#E7E0D5] text-[#57534E] hover:bg-[#1C1917] hover:text-[#FAF7F2]"
                          }`}
                        >
                          {book.is_published ? "Published" : "Draft"}
                        </button>
                      </td>

                      <td className="py-4 pl-3 pr-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/edit/${book.id}`}
                            className="rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] transition-colors"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => void handleDeleteBook(book)}
                            className="rounded-md border border-[#9A3412]/30 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#9A3412] hover:bg-[#9A3412] hover:text-[#FAF7F2] disabled:opacity-50 transition-colors"
                          >
                            {isRowBusy ? "Working..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}