export interface FormatButtonsProps {
  selarDigitalUrl?: string | null;
  priceDigitalNgn?: number | null;
  priceDigitalUsd?: number | null;
  selarNigeriaPhysicalUrl?: string | null;
  pricePhysicalNgn?: number | null;
  amazonInternationalUrl?: string | null;
  pricePhysicalUsd?: number | null;
}

function withQuickCheckout(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    parsed.searchParams.set("quickcheckout", "1");
    return parsed.toString();
  } catch {
    return trimmed.includes("?")
      ? `${trimmed}&quickcheckout=1`
      : `${trimmed}?quickcheckout=1`;
  }
}

export default function FormatButtons({
  selarDigitalUrl,
  priceDigitalNgn,
  priceDigitalUsd,
  selarNigeriaPhysicalUrl,
  pricePhysicalNgn,
  amazonInternationalUrl,
  pricePhysicalUsd,
}: FormatButtonsProps) {
  const hasDigital = Boolean(selarDigitalUrl?.trim());
  const hasNigeriaHardCopy = Boolean(selarNigeriaPhysicalUrl?.trim());
  const hasInternationalHardCopy = Boolean(amazonInternationalUrl?.trim());

  if (!hasDigital && !hasNigeriaHardCopy && !hasInternationalHardCopy) {
    return (
      <div className="my-7 rounded-md border border-[#E7E0D5] bg-[#F3EDE2]/60 px-4 py-3 text-xs text-[#57534E] border-t">
        Purchase links for this title are currently being updated. Check back soon.
      </div>
    );
  }

  const digitalPriceParts: string[] = [];
  if (typeof priceDigitalNgn === "number" && Number.isFinite(priceDigitalNgn)) {
    digitalPriceParts.push(`₦${priceDigitalNgn.toLocaleString()}`);
  }
  if (typeof priceDigitalUsd === "number" && Number.isFinite(priceDigitalUsd)) {
    digitalPriceParts.push(`$${priceDigitalUsd}`);
  }
  const digitalPriceLabel = digitalPriceParts.join(" / ");

  return (
    <div className="my-7 space-y-3 border-t border-[#E7E0D5] pt-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#57534E]">
        Select Format &amp; Edition
      </p>

      {hasDigital && selarDigitalUrl && (
        <a
          href={withQuickCheckout(selarDigitalUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between gap-3 rounded-md bg-[#1C1917] px-5 py-3.5 text-[#FAF7F2] transition hover:bg-[#292524]"
        >
          <span className="font-medium">Digital Edition (Instant PDF)</span>
          {digitalPriceLabel && (
            <span className="shrink-0 rounded bg-white/10 px-2.5 py-0.5 text-sm font-semibold">
              {digitalPriceLabel}
            </span>
          )}
        </a>
      )}

      {hasNigeriaHardCopy && selarNigeriaPhysicalUrl && (
        <a
          href={withQuickCheckout(selarNigeriaPhysicalUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between gap-3 rounded-md bg-[#9A3412] px-5 py-3.5 text-[#FAF7F2] transition hover:bg-[#7C2D12]"
        >
          <span className="font-medium">Hard Copy (Nigeria Delivery)</span>
          {typeof pricePhysicalNgn === "number" &&
            Number.isFinite(pricePhysicalNgn) && (
              <span className="shrink-0 rounded bg-black/15 px-2.5 py-0.5 text-sm font-semibold">
                ₦{pricePhysicalNgn.toLocaleString()}
              </span>
            )}
        </a>
      )}

      {hasInternationalHardCopy && amazonInternationalUrl && (
        <a
          href={amazonInternationalUrl.trim()}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between gap-3 rounded-md border border-[#1C1917] bg-transparent px-5 py-3.5 text-[#1C1917] transition hover:bg-[#F3EDE2]"
        >
          <span className="font-medium">Hard Copy (International via Amazon)</span>
          {typeof pricePhysicalUsd === "number" &&
            Number.isFinite(pricePhysicalUsd) && (
              <span className="shrink-0 rounded bg-[#E7E0D5] px-2.5 py-0.5 text-sm font-semibold">
                ${pricePhysicalUsd}
              </span>
            )}
        </a>
      )}
    </div>
  );
}