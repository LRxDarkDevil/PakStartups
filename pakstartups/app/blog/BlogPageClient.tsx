"use client";

import { Icon } from "@/components/ui/Icon";
import { useState, useEffect } from "react";
import Link from "next/link";
import { getBlogPosts, getFeaturedPost, type BlogPost } from "@/lib/services/blog";

const catColors: Record<string, string> = {
  "Case Study": "bg-mint text-emerald",
  "Founder Journey": "bg-mint text-emerald-deep",
  "Lessons Learned": "bg-mint text-emerald-hover",
};

const TABS = ["All Posts", "Founder Journeys", "Case Studies", "Lessons Learned"];

function SkeletonCard() {
  return (
    <div className="animate-pulse">
      <div className="rounded-xl aspect-[16/10] bg-line mb-4" />
      <div className="h-5 w-24 bg-line rounded-full mb-2" />
      <div className="h-6 w-3/4 bg-line rounded mb-1" />
      <div className="h-4 w-full bg-line rounded" />
    </div>
  );
}

export default function BlogPageClient() {
  const [activeTab, setActiveTab] = useState("All Posts");
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [featured, setFeatured] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(6);

  useEffect(() => {
    (async () => {
      try {
        const [feat, data] = await Promise.all([
          getFeaturedPost(),
          getBlogPosts(activeTab),
        ]);
        setFeatured(feat);
        setPosts(data.filter((p) => !feat || p.id !== feat.id));
        setVisibleCount(6);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [activeTab]);

  const filteredPosts = posts.filter((post) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [post.title, post.excerpt, post.category, post.authorName, post.startupName]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <>
      <section className="bg-surface py-12 px-8 border-b border-line">
        <div className="max-w-7xl mx-auto flex justify-between items-end">
          <div>
            <h1 className="font-display text-5xl font-bold text-ink tracking-tight mb-2">Stories &amp; Insights</h1>
            <p className="text-ink-soft">Real journeys from Pakistan&apos;s builders</p>
          </div>
          <Link href="/blog/submit" className="flex items-center gap-2 bg-emerald text-white px-5 py-3 rounded-lg font-bold hover:bg-emerald-hover transition-all">
            <Icon name="edit" className="text-sm" />
            Share Your Story
          </Link>
        </div>
      </section>

      <div className="bg-surface border-b border-line">
        <div className="max-w-7xl mx-auto px-8">
          <div className="flex gap-6 overflow-x-auto no-scrollbar items-center">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => { setLoading(true); setActiveTab(tab); }}
                className={`py-4 text-sm whitespace-nowrap transition-colors ${activeTab === tab ? "text-emerald font-bold border-b-2 border-emerald" : "text-ink-soft hover:text-emerald"}`}
              >
                {tab}
              </button>
            ))}
            <Link href="/blog/submit" className="py-4 text-sm whitespace-nowrap text-ink-soft hover:text-emerald transition-colors ml-auto">
              Submit Your Story
            </Link>
            <div className="relative ml-4 min-w-[240px]">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm" />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} type="text" placeholder="Search stories..." className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-line outline-none focus:ring-2 focus:ring-emerald/30" />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-12">
        {featured && (
          <div className="bg-mint rounded-2xl p-8 mb-16 flex flex-col md:flex-row gap-8 items-center">
            <div className="flex-1">
              <span className="inline-block bg-emerald text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-4">
                {featured.category}
              </span>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-ink mb-4 leading-tight">{featured.title}</h2>
              <p className="text-ink-soft mb-6 leading-relaxed">{featured.excerpt}</p>
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-full bg-mint flex items-center justify-center shrink-0">
                  <Icon name="person" className="text-sm text-emerald" />
                </div>
                <span className="text-sm font-bold text-ink">{featured.authorName}</span>
                {featured.readTime && <span className="text-sm text-muted">{featured.readTime}</span>}
                <Link href={`/blog/${featured.id}`} className="bg-emerald text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-emerald-hover transition-all flex items-center gap-1">
                  Read Story <Icon name="arrow_forward" className="text-sm" />
                </Link>
              </div>
            </div>
            {featured.cover && (
              <div className="w-full md:w-80 shrink-0 aspect-square rounded-2xl overflow-hidden">
                <img src={featured.cover} alt={featured.title} className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-20 bg-paper rounded-xl">
            <Icon name="article" className="font-display text-5xl text-line-strong mb-3" />
            <p className="font-bold text-ink">No stories found</p>
            <p className="text-ink-soft text-sm mt-1">No posts in &quot;{activeTab}&quot; yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            {filteredPosts.slice(0, visibleCount).map((p) => (
              <Link key={p.id} href={`/blog/${p.id}`} className="group cursor-pointer block">
                <div className="rounded-xl aspect-[16/10] mb-4 overflow-hidden border border-line">
                  {p.cover ? (
                    <img src={p.cover} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <div className="w-full h-full bg-mint flex items-center justify-center">
                      <Icon name="article" className="font-display text-4xl text-emerald" />
                    </div>
                  )}
                </div>
                <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold mb-3 ${catColors[p.category] ?? "bg-gray-100 text-gray-600"}`}>
                  {p.category}
                </span>
                <h3 className="font-bold text-ink text-lg leading-snug mb-3 group-hover:text-emerald transition-colors line-clamp-2">{p.title}</h3>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-mint flex items-center justify-center shrink-0">
                    <Icon name="person" className="text-xs text-emerald" />
                  </div>
                  <span className="text-xs font-bold text-ink">{p.authorName}</span>
                  {p.readTime && <span className="text-xs text-muted">· {p.readTime}</span>}
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && filteredPosts.length > visibleCount && (
          <div className="text-center">
            <button onClick={() => setVisibleCount((count) => count + 6)} className="px-8 py-3 border-2 border-emerald text-emerald rounded-lg font-bold hover:bg-emerald hover:text-white transition-all">
              Load More Stories
            </button>
          </div>
        )}
      </div>
    </>
  );
}
