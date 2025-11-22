// app/page.tsx
"use client";

import { useEffect, useState, useMemo } from "react";

type LinkItem = {
  code: string;
  target_url: string;
  total_clicks: number;
  last_clicked_at: string | null;
  created_at: string;
};

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export default function DashboardPage() {
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [url, setUrl] = useState("");
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  async function fetchLinks() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/links");
      if (!res.ok) throw new Error("Failed to load links");
      const data = await res.json();
      setLinks(data);
    } catch (err: any) {
      setError(err.message || "Failed to load links");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLinks();
  }, []);

  const filteredLinks = useMemo(() => {
    const term = search.toLowerCase();
    if (!term) return links;
    return links.filter((l) => {
      return (
        l.code.toLowerCase().includes(term) ||
        l.target_url.toLowerCase().includes(term)
      );
    });
  }, [links, search]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreateSuccess(null);

    if (!url.trim()) {
      setCreateError("URL is required");
      return;
    }

    // quick client-side URL validation
    try {
      const u = new URL(url.trim());
      if (u.protocol !== "http:" && u.protocol !== "https:") {
        setCreateError("URL must start with http:// or https://");
        return;
      }
    } catch {
      setCreateError("Invalid URL");
      return;
    }

    if (code.trim()) {
      if (!/^[A-Za-z0-9]{6,8}$/.test(code.trim())) {
        setCreateError("Code must match [A-Za-z0-9]{6,8}");
        return;
      }
    }

    setCreating(true);

    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, code: code || undefined }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setCreateError("That code is already in use");
        } else {
          setCreateError(data.error || "Failed to create link");
        }
        return;
      }

      setCreateSuccess("Link created");
      setUrl("");
      setCode("");
      setLinks((prev) => [data, ...prev]);
    } catch (err: any) {
      setCreateError(err.message || "Failed to create link");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(code: string) {
    if (!confirm(`Delete link "${code}"?`)) return;

    try {
      const res = await fetch(`/api/links/${code}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setLinks((prev) => prev.filter((l) => l.code !== code));
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    }
  }

  function formatDate(value: string | null) {
    if (!value) return "—";
    return new Date(value).toLocaleString();
  }

  function truncateUrl(u: string, max = 50) {
    if (u.length <= max) return u;
    return u.slice(0, max) + "…";
  }

  async function handleCopy(shortUrl: string) {
    try {
      await navigator.clipboard.writeText(shortUrl);
      alert("Copied");
    } catch {
      alert("Failed to copy");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">TinyLink Dashboard</h1>
          <a
            href="/healthz"
            className="text-sm text-gray-500 hover:text-gray-800"
            target="_blank"
          >
            Healthcheck
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        {/* Create form */}
        <section className="bg-white shadow-sm rounded-lg p-4 space-y-3">
          <h2 className="text-lg font-semibold">Create short link</h2>
          <form className="space-y-3" onSubmit={handleCreate}>
            <div className="space-y-1">
              <label className="block text-sm font-medium">
                Long URL <span className="text-red-500">*</span>
              </label>
              <input
                className="w-full rounded-md border px-3 py-2 text-sm"
                placeholder="https://example.com/very/long/url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium">
                Custom code (optional)
              </label>
              <div className="flex gap-2 items-center">
                <span className="text-sm text-gray-500">{BASE_URL}/</span>
                <input
                  className="flex-1 rounded-md border px-3 py-2 text-sm"
                  placeholder="6–8 alphanumeric chars"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
              <p className="text-xs text-gray-500">
                Codes must match [A-Za-z0-9]&#123;6,8&#125; and are globally
                unique.
              </p>
            </div>

            {createError && (
              <p className="text-sm text-red-600">{createError}</p>
            )}
            {createSuccess && (
              <p className="text-sm text-green-600">{createSuccess}</p>
            )}

            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {creating ? "Creating..." : "Create link"}
            </button>
          </form>
        </section>

        {/* Search + table */}
        <section className="bg-white shadow-sm rounded-lg p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h2 className="text-lg font-semibold">Your links</h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code or URL..."
              className="w-full md:w-64 rounded-md border px-3 py-2 text-sm"
            />
          </div>

          {loading && <p className="text-sm text-gray-500">Loading links…</p>}
          {error && (
            <p className="text-sm text-red-600">
              Failed to load links: {error}
            </p>
          )}
          {!loading && !error && filteredLinks.length === 0 && (
            <p className="text-sm text-gray-500">
              No links yet. Create one above.
            </p>
          )}

          {!loading && !error && filteredLinks.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-left">
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Target URL</th>
                    <th className="px-3 py-2 text-right">Total clicks</th>
                    <th className="px-3 py-2">Last clicked</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLinks.map((link) => {
                    const shortUrl = `${BASE_URL}/${link.code}`;
                    return (
                      <tr key={link.code} className="border-b last:border-0">
                        <td className="px-3 py-2 align-middle">
                          <a
                            href={`/code/${link.code}`}
                            className="font-mono text-blue-600 hover:underline"
                          >
                            {link.code}
                          </a>
                        </td>
                        <td className="px-3 py-2 align-middle max-w-xs">
                          <span
                            title={link.target_url}
                            className="block truncate"
                          >
                            {truncateUrl(link.target_url)}
                          </span>
                        </td>
                        <td className="px-3 py-2 align-middle text-right">
                          {link.total_clicks}
                        </td>
                        <td className="px-3 py-2 align-middle">
                          {formatDate(link.last_clicked_at)}
                        </td>
                        <td className="px-3 py-2 align-middle text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className="rounded-md border px-2 py-1 text-xs"
                              onClick={() => handleCopy(shortUrl)}
                            >
                              Copy
                            </button>
                            <button
                              type="button"
                              className="rounded-md border border-red-500 px-2 py-1 text-xs text-red-600"
                              onClick={() => handleDelete(link.code)}
                            >
                              Delete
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
    </main>
  );
}
