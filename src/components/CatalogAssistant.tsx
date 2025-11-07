"use client";

import { useEffect, useMemo, useState } from "react";
import { generateListing, parseCsv, toCsv, type Marketplace } from "@/lib/catalog";

interface TablePreviewProps {
  headers: string[];
  rows: Record<string, string>[];
  label: string;
}

const marketplaces: Marketplace[] = ["Amazon", "Flipkart", "Meesho", "Myntra"];

function TablePreview({ headers, rows, label }: TablePreviewProps) {
  const limitedRows = rows.slice(0, 4);

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-white/60 p-4 dark:border-zinc-700 dark:bg-zinc-900/60">
      <div className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-300">
        <p className="font-semibold">{label}</p>
        <p>{rows.length} rows</p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto text-left text-xs">
          <thead>
            <tr>
              {headers.map((header) => (
                <th
                  key={header}
                  className="border-b border-zinc-200 px-3 py-2 font-semibold text-zinc-500 dark:border-zinc-700 dark:text-zinc-300"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {limitedRows.map((row, index) => (
              <tr key={index} className="odd:bg-zinc-50/80 even:bg-white dark:odd:bg-zinc-900/40">
                {headers.map((header) => (
                  <td
                    key={header}
                    className="whitespace-pre-wrap px-3 py-2 text-zinc-700 dark:text-zinc-200"
                  >
                    {row[header] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CatalogAssistant() {
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [marketplace, setMarketplace] = useState<Marketplace>("Amazon");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{ marketplace: Marketplace }>;
      if (!custom.detail?.marketplace) return;
      setMarketplace(custom.detail.marketplace);
      setStatus(`Ready to craft ${custom.detail.marketplace} listings.`);
    };
    window.addEventListener(
      "jarvis:select-marketplace",
      handler as EventListener,
    );
    return () => {
      window.removeEventListener(
        "jarvis:select-marketplace",
        handler as EventListener,
      );
    };
  }, []);

  const listing = useMemo(() => {
    if (!rawRows.length) return null;
    return generateListing(rawRows, marketplace);
  }, [marketplace, rawRows]);

  const handleFile = async (file: File) => {
    setError(null);
    setStatus(`Parsing ${file.name}…`);
    try {
      const result = await parseCsv(file);
      if (!result.rows.length) {
        setError("No data rows found in the sheet.");
        setRawHeaders([]);
        setRawRows([]);
        setStatus(null);
        return;
      }
      setRawHeaders(result.originalHeaders);
      setRawRows(result.rows);
      setStatus(`Loaded ${result.rows.length} rows from ${file.name}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to read the catalog sheet.",
      );
      setStatus(null);
    }
  };

  const handleDownload = () => {
    if (!listing) return;
    setDownloading(true);
    try {
      const csv = toCsv(listing);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `${marketplace.toLowerCase()}-catalog-${Date.now()}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatus(`Exported ${listing.rows.length} rows for ${marketplace}.`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="flex w-full flex-col gap-4 rounded-3xl border border-zinc-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/60">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Catalog Intelligence Desk
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Drop your master sheet and let Jarvis sculpt Amazon, Flipkart,
              Meesho & Myntra ready templates instantly.
            </p>
          </div>
          <div className="flex gap-2 text-xs font-semibold">
            {marketplaces.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMarketplace(option)}
                className={`rounded-full px-3 py-1 transition ${
                  marketplace === option
                    ? "bg-indigo-600 text-white shadow"
                    : "bg-zinc-100 text-zinc-600 hover:bg-indigo-100 hover:text-indigo-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        {status && (
          <p className="text-xs text-emerald-600 dark:text-emerald-300">
            {status}
          </p>
        )}
        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
        )}
      </header>

      <label
        htmlFor="catalog-upload"
        className="flex cursor-pointer flex-col gap-3 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-6 text-center text-sm text-zinc-500 transition hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-zinc-700 dark:bg-zinc-950/40 dark:text-zinc-300 dark:hover:border-indigo-400/60 dark:hover:bg-indigo-950/30"
      >
        <span className="text-base font-semibold text-zinc-600 dark:text-zinc-200">
          Upload catalog sheet (CSV)
        </span>
        <span>
          Jarvis will parse the file, detect attributes, and auto-fill platform
          ready templates.
        </span>
        <input
          id="catalog-upload"
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
      </label>

      {rawRows.length > 0 && (
        <>
          <TablePreview
            headers={rawHeaders}
            rows={rawRows}
            label="Master Sheet Sample"
          />
          {listing && (
            <>
              <TablePreview
                headers={listing.headers}
                rows={listing.rows as Record<string, string>[]}
                label={`${marketplace} Template Preview`}
              />
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 text-sm font-semibold text-white shadow hover:from-emerald-600 hover:to-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {downloading ? "Preparing…" : "Export CSV"}
                </button>
              </div>
            </>
          )}
        </>
      )}

      {!rawRows.length && (
        <div className="rounded-2xl border border-zinc-100 bg-white/70 p-5 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-300">
          <p className="font-semibold text-zinc-600 dark:text-zinc-200">
            Need a sample?
          </p>
          <p>
            Create a CSV with columns like{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs text-zinc-600">
              title, description, brand, category, subcategory, price, mrp,
              stock, sku, material, color, size, main_image
            </code>
            . Jarvis will intelligently map them to the right marketplace fields
            and auto-generate SEO rich content.
          </p>
        </div>
      )}
    </section>
  );
}
