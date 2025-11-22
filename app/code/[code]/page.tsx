// app/code/[code]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type LinkItem = {
  code: string;
  target_url: string;
  total_clicks: number;
  last_clicked_at: string | null;
  created_at: string;
};

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export default function CodeStatsPage() {
  const params = useParams();
  const code = params?.code as string;

  const [data, setData] = useState<LinkItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/links/${code}`);
        if (res.status === 404) {
          setError("Not found");
          setData(null);
          return;
        }
        if (!res.ok) throw new Error("Failed to load stats");
        const json = await res.json();
        setData(json);
      } catch (err: any) {
        setError(err.message || "Failed to load stats");
      } finally {
        setLoading(false);
      }
    }
    if (code) load();
  }, [code]);

  function formatDate(value: string | null) {
    if (!value) return "—";
    return new Date(value).toLocaleString();
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-sm text-gray-600">Loading stats…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white shadow-sm rounded-lg p-6 space-y-3">
          <h1 className="text-lg font-semibold">Stats for {code}</h1>
          <p className="text-sm text-red-600">{error}</p>
          <a href="/" className="text-sm text-blue-600 hover:underline">
            Back to dashboard
          </a>
        </div>
      </main>
    );
  }

  if (!data) {
    return null;
  }

  const shortUrl = `${BASE_URL}/${data.code}`;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">Stats for {data.code}</h1>
          <a href="/" className="text-sm text-blue-600 hover:underline">
            Dashboard
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-6 space-y-4">
        <section className="bg-white shadow-sm rounded-lg p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-500">Short URL</h2>
            <p className="text-sm">
              <a
                className="text-blue-600 hover:underline break-all"
                href={shortUrl}
                target="_blank"
              >
                {shortUrl}
              </a>
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-500">Target URL</h2>
            <p className="text-sm break-all">{data.target_url}</p>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-500">
                Total clicks
              </h2>
              <p className="text-2xl font-semibold">{data.total_clicks}</p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-500">
                Last clicked
              </h2>
              <p className="text-sm">{formatDate(data.last_clicked_at)}</p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-500">
                Created at
              </h2>
              <p className="text-sm">{formatDate(data.created_at)}</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
