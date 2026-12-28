'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type Status = "pending" | "approved" | "rejected";
type Post = { id: string | number; type: "offer" | "request"; category: string; title: string; description: string; location: string | null; status: Status; created_at: string };
type Tab = "pending" | "approved" | "rejected";
type VisitStats = { total_views: number; unique_visitors: number; today_views: number; today_visitors: number };

const tabs: { id: Tab; label: string }[] = [
  { id: "pending", label: "Ke schválení" },
  { id: "approved", label: "Schválené" },
  { id: "rejected", label: "Zamítnuté" },
];

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [visitStats, setVisitStats] = useState<VisitStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const loadVisitStats = useCallback(async () => {
    if (!supabase) return;
    setStatsLoading(true);
    const { data, error } = await supabase.rpc("get_site_visit_stats");
    if (!error && data) setVisitStats(data as VisitStats);
    else setNotice("Statistiky návštěvnosti se nepodařilo načíst.");
    setStatsLoading(false);
  }, []);

  const loadPosts = useCallback(async () => {
    if (!supabase) { setNotice("Databáze není dostupná."); setNoticeError(true); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from("help_posts")
      .select("id,type,category,title,description,location,status,created_at")
      .in("status", ["pending", "approved", "rejected"])
      .order("created_at", { ascending: false });
    if (error) {
      setNotice("Příspěvky se nepodařilo načíst: " + error.message);
      setNoticeError(true);
    } else {
      setPosts((data ?? []) as Post[]);
      setNotice("");
      setNoticeError(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!supabase) { setNotice("Databáze není dostupná."); setNoticeError(true); setChecking(false); return; }
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!active) return;
      setUser(currentUser);
      if (!currentUser) { setNotice("Nejprve se přihlaste na hlavní stránce."); setChecking(false); return; }
      if (currentUser.app_metadata?.role !== "admin") { setNotice("Tento účet nemá oprávnění správce."); setChecking(false); return; }
      await Promise.all([loadPosts(), loadVisitStats()]);
      if (active) setChecking(false);
    }
    void init();
    return () => { active = false; };
  }, [loadPosts, loadVisitStats]);

  const counts = useMemo(() => ({
    pending: posts.filter(p => p.status === "pending").length,
    approved: posts.filter(p => p.status === "approved").length,
    rejected: posts.filter(p => p.status === "rejected").length,
  }), [posts]);

  const visiblePosts = useMemo(() => posts.filter(post =>
    post.status === activeTab &&
    [post.title, post.description, post.category, post.location ?? ""].join(" ").toLocaleLowerCase("cs").includes(search.toLocaleLowerCase("cs"))
  ), [posts, activeTab, search]);

  async function moderate(id: string | number, status: Status | "deleted") {
    if (!supabase || busyId !== null) return;
    const post = posts.find(item => item.id === id);
    if (status === "deleted" && !window.confirm("Opravdu chcete tento příspěvek trvale smazat? Tuto akci nelze vrátit.")) return;
    setBusyId(id);
    setNotice("");
    const result = status === "deleted"
      ? await supabase.from("help_posts").delete().eq("id", id)
      : await supabase.from("help_posts").update({ status }).eq("id", id);
    if (result.error) {
      setNotice("Změnu se nepodařilo uložit: " + result.error.message);
      setNoticeError(true);
    } else {
      setPosts(current => status === "deleted"
        ? current.filter(item => item.id !== id)
        : current.map(item => item.id === id ? { ...item, status } : item));
      setNotice(status === "deleted" ? "Příspěvek byl smazán." : status === "approved" ? "Příspěvek byl schválen a zveřejněn." : "Příspěvek byl zamítnut.");
      setNoticeError(false);
    }
    setBusyId(null);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    router.push("/");
  }

  return <main className="adminPage">
    <header className="adminHeader">
      <a className="brand" href="/">♥ DOBRO<b>KRUCH</b></a>
      <div className="adminHeaderRight"><span>{user?.email}</span><button className="accountButton" onClick={signOut}>Odhlásit</button></div>
    </header>
    <section className="adminContent">
      <span className="eyebrow">SPRÁVA KOMUNITY</span>
      <h1>Administrace</h1><p><a className="accountButton" href="/admin/charita">❤️ Správa dobročinných projektů</a></p>
      <p className="adminIntro">Na jednom místě můžeš kontrolovat a spravovat všechny příspěvky.</p>
      {checking ? <p className="adminNotice">Ověřujeme přístup…</p> : !user || user.app_metadata?.role !== "admin" ? <div className="adminNotice"><strong>{notice}</strong><p>Administrace je dostupná pouze pověřenému správci.</p><a className="primaryButton" href="/">Zpět na web</a></div> : <>
        <section className="adminTraffic" aria-label="Návštěvnost webu">
          <div className="adminTrafficHeading"><div><span className="eyebrow">PŘEHLED WEBU</span><h2>Návštěvnost DOBROKRUHU</h2><p>Soukromé statistiky viditelné pouze správci. Unikátní návštěvníci jsou počítáni podle anonymního ID v prohlížeči.</p></div><button className="accountButton" onClick={() => void loadVisitStats()} disabled={statsLoading}>{statsLoading ? "Načítám…" : "↻ Obnovit statistiky"}</button></div>
          {visitStats ? <div className="adminTrafficGrid"><article><strong>{visitStats.total_views.toLocaleString("cs-CZ")}</strong><span>Celkem návštěv</span></article><article><strong>{visitStats.unique_visitors.toLocaleString("cs-CZ")}</strong><span>Unikátní návštěvníci</span></article><article><strong>{visitStats.today_views.toLocaleString("cs-CZ")}</strong><span>Návštěvy dnes</span></article><article><strong>{visitStats.today_visitors.toLocaleString("cs-CZ")}</strong><span>Návštěvníci dnes</span></article></div> : <p className="adminNotice">{statsLoading ? "Načítáme statistiky…" : "Statistiky zatím nejsou k dispozici."}</p>}
        </section>
        <div className="adminStats">
          <button className={activeTab === "pending" ? "adminStat active" : "adminStat"} onClick={() => setActiveTab("pending")}><strong>{counts.pending}</strong><span>Čeká na schválení</span></button>
          <button className={activeTab === "approved" ? "adminStat active" : "adminStat"} onClick={() => setActiveTab("approved")}><strong>{counts.approved}</strong><span>Schválené</span></button>
          <button className={activeTab === "rejected" ? "adminStat active" : "adminStat"} onClick={() => setActiveTab("rejected")}><strong>{counts.rejected}</strong><span>Zamítnuté</span></button>
        </div>
        <div className="adminToolbar">
          <label className="adminSearch">Hledat příspěvek<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nadpis, popis, kategorie nebo místo…"/></label>
          <button className="accountButton" onClick={() => void loadPosts()} disabled={loading}>{loading ? "Načítám…" : "↻ Obnovit"}</button>
        </div>
        <div className="adminTabs">{tabs.map(tab => <button key={tab.id} className={activeTab === tab.id ? "selected" : ""} onClick={() => setActiveTab(tab.id)}>{tab.label} ({counts[tab.id]})</button>)}</div>
        {notice && <p className={noticeError ? "adminNotice adminError" : "adminNotice adminSuccess"}>{notice}</p>}
        {loading ? <p className="adminNotice">Načítáme příspěvky…</p> : visiblePosts.length === 0 ? <div className="adminEmpty"><strong>{search ? "Nic jsme nenašli." : "Tady zatím nic není."}</strong><p>{search ? "Zkus upravit hledaný výraz." : "Příspěvky v této části se zobrazí, až budou k dispozici."}</p></div> : <div className="adminPosts">{visiblePosts.map(post => <article className="adminPost" key={post.id}>
          <div className="adminPostMeta">{post.type === "offer" ? "NABÍDKA POMOCI" : "ŽÁDOST O POMOC"} · {post.category}</div>
          <h2>{post.title}</h2><p>{post.description}</p>
          <small>Místo: {post.location || "Neuvedeno"} · {new Date(post.created_at).toLocaleString("cs-CZ")}</small>
          <div className="adminButtons">
            {post.status !== "approved" && <button disabled={busyId === post.id || busyId !== null} onClick={() => void moderate(post.id, "approved")}>Schválit a zveřejnit</button>}
            {post.status !== "rejected" && <button disabled={busyId === post.id || busyId !== null} onClick={() => void moderate(post.id, "rejected")}>Zamítnout</button>}
            {post.status !== "pending" && <button disabled={busyId === post.id || busyId !== null} onClick={() => void moderate(post.id, "pending")}>Vrátit ke kontrole</button>}
            <button className="danger" disabled={busyId === post.id || busyId !== null} onClick={() => void moderate(post.id, "deleted")}>{busyId === post.id ? "Pracuji…" : "Smazat"}</button>
          </div>
        </article>)}</div>}
      </>}
    </section>
  </main>;
}
