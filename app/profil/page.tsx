'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type ReviewItem = { id: string; rating: number; comment: string | null; created_at: string };
type PostReport = { id: string; post_id: string; reason: string; status: "open" | "reviewed" | "dismissed"; created_at: string; help_posts: { title: string } | null };

type Notice = { id: string; kind: string; title: string; body: string; created_at: string; read_at: string | null; conversation_id: string | null };

type Post = {
  id: string | number;
  type: "offer" | "request";
  category: string;
  title: string;
  description: string;
  location: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

const statusLabels = {
  pending: "Čeká na schválení",
  approved: "Schváleno – zveřejněno",
  rejected: "Zamítnuto",
};

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Post | null>(null);
  const [saving, setSaving] = useState(false);
  const [adminPosts, setAdminPosts] = useState<Post[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminNotice, setAdminNotice] = useState("");
  const [adminBusyId, setAdminBusyId] = useState<string | number | null>(null);
  const [notifications, setNotifications] = useState<Notice[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reports, setReports] = useState<PostReport[]>([]);
  const [reportsNotice, setReportsNotice] = useState("");

  useEffect(() => {
    if (!supabase) {
      setError("Databáze není dostupná. Zkuste to prosím později.");
      setLoading(false);
      return;
    }
    let active = true;
    async function loadProfile() {
      const { data: authData } = await supabase!.auth.getUser();
      if (!active) return;
      if (!authData.user) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(authData.user);
      const { data: receivedReviews } = await supabase!
        .from("reviews")
        .select("id, rating, comment, created_at")
        .eq("reviewee_id", authData.user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      setReviews((receivedReviews ?? []) as ReviewItem[]);
      const { data, error: postsError } = await supabase!
        .from("help_posts")
        .select("id, type, category, title, description, location, status, created_at")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (authData.user.app_metadata?.role === "admin") {
        const { data: reportData, error: reportError } = await supabase!
          .from("post_reports")
          .select("id, post_id, reason, status, created_at, help_posts(title)")
          .order("created_at", { ascending: false });
        if (!active) return;
        if (reportError) setReportsNotice("Hlášení se nepodařilo načíst. Spusťte SQL nastavení hlášení v Supabase.");
        else setReports((reportData ?? []) as unknown as PostReport[]);
      }
      if (!active) return;
      if (postsError) setError(postsError.message);
      else setPosts((data ?? []) as Post[]);
      setLoading(false);
    }
    loadProfile();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { loadProfile(); });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function markNotificationRead(item: Notice) {
    if (!supabase || !user || item.read_at) return;
    const now = new Date().toISOString();
    const { error: updateError } = await supabase.from("notifications").update({ read_at: now }).eq("id", item.id).eq("user_id", user.id);
    if (!updateError) setNotifications(current => current.map(n => n.id === item.id ? { ...n, read_at: now } : n));
  }

  async function savePost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !editing) return;
    setSaving(true);
    const form = new FormData(event.currentTarget);
    const { error: saveError } = await supabase.from("help_posts").update({
      type: String(form.get("type")),
      category: String(form.get("category") || "").trim(),
      title: String(form.get("title") || "").trim(),
      description: String(form.get("description") || "").trim(),
      location: String(form.get("location") || "").trim() || null,
      status: "pending",
    }).eq("id", editing.id).eq("user_id", user?.id);
    setSaving(false);
    if (saveError) {
      alert("Příspěvek se nepodařilo upravit: " + saveError.message);
      return;
    }
    setEditing(null);
    const { data } = await supabase.from("help_posts").select("id, type, category, title, description, location, status, created_at").eq("user_id", user?.id).order("created_at", { ascending: false });
    setPosts((data ?? []) as Post[]);
    alert("Změny byly uloženy. Příspěvek čeká na nové schválení.");
  }

  async function deletePost(post: Post) {
    if (!supabase || !user) return;
    if (!window.confirm("Opravdu chcete tento příspěvek stáhnout a trvale smazat?")) return;
    const { error: deleteError } = await supabase.from("help_posts").delete().eq("id", post.id).eq("user_id", user.id);
    if (deleteError) {
      alert("Příspěvek se nepodařilo stáhnout: " + deleteError.message);
      return;
    }
    setPosts(current => current.filter(item => item.id !== post.id));
  }

  async function moderatePost(post: Post, action: "approved" | "rejected" | "pending" | "deleted") {
    if (!supabase || adminBusyId !== null) return;
    if (action === "deleted" && !window.confirm("Opravdu chcete tento příspěvek trvale smazat?")) return;
    setAdminBusyId(post.id);
    const result = action === "deleted"
      ? await supabase.from("help_posts").delete().eq("id", post.id)
      : await supabase.from("help_posts").update({ status: action }).eq("id", post.id);
    if (result.error) setAdminNotice("Změnu se nepodařilo uložit: " + result.error.message);
    else {
      setAdminPosts(current => action === "deleted"
        ? current.filter(item => item.id !== post.id)
        : current.map(item => item.id === post.id ? { ...item, status: action } : item));
      setAdminNotice(action === "deleted" ? "Příspěvek byl smazán." : action === "approved" ? "Příspěvek byl schválen a zveřejněn." : action === "rejected" ? "Příspěvek byl zamítnut." : "Příspěvek byl vrácen ke kontrole.");
    }
    setAdminBusyId(null);
  }

  async function refreshAdmin() {
    if (!supabase) return;
    setAdminLoading(true);
    const { data, error: refreshError } = await supabase.from("help_posts")
      .select("id, type, category, title, description, location, status, created_at")
      .in("status", ["pending", "approved", "rejected"])
      .order("created_at", { ascending: false });
    if (refreshError) setAdminNotice("Obnovení se nepodařilo: " + refreshError.message);
    else { setAdminPosts((data ?? []) as Post[]); setAdminNotice(""); }
    setAdminLoading(false);
  }


  async function updateReport(report: PostReport, status: "reviewed" | "dismissed") {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("post_reports").update({ status }).eq("id", report.id);
    if (updateError) setReportsNotice("Stav hlášení se nepodařilo změnit: " + updateError.message);
    else {
      setReports(current => current.map(item => item.id === report.id ? { ...item, status } : item));
      setReportsNotice("Hlášení bylo aktualizováno.");
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) alert(error.message);
    else window.location.href = "/";
  }

  return (
    <main className="profilePage">
      <header className="profileHeader">
        <Link className="brand" href="/"><span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span></Link>
        <Link className="accountButton" href="/">← Zpět na hlavní stránku</Link>
      </header>
      <section className="profileContent">
        <span className="eyebrow">VAŠE MÍSTO V DOBROKRUHU</span>
        <h1>Můj profil</h1>
        {loading ? <p className="profileNotice">Načítáme váš profil…</p> : !user ? (
          <div className="profileNotice">
            <h2>Nejste přihlášeni</h2>
            <p>Pro zobrazení vašich příspěvků se nejprve přihlaste na hlavní stránce.</p>
            <Link className="primaryButton" href="/?prihlaseni=1">Přihlásit se</Link>
          </div>
        ) : (
          <>
            <div className="profileWelcome">
              <div className="profileAvatar">♥</div>
              <div><small>PŘIHLÁŠENÝ ÚČET</small><strong>{user.email}</strong><span>{posts.length} {posts.length === 1 ? "příspěvek" : posts.length >= 2 && posts.length <= 4 ? "příspěvky" : "příspěvků"}</span></div>
              <div className="profileAccountActions">{user.app_metadata?.role === "admin" && <span className="adminProfileBadge">Správce</span>}<Link className="accountButton" href="/zpravy">Zprávy</Link><button className="accountButton" onClick={signOut}>Odhlásit se</button></div>
            </div>
            <div className="profileStats">
              <div><strong>{posts.filter(p => p.status === "pending").length}</strong><span>Čeká na schválení</span></div>
              <div><strong>{posts.filter(p => p.status === "approved").length}</strong><span>Zveřejněno</span></div>
              <div><strong>{posts.filter(p => p.status === "rejected").length}</strong><span>Zamítnuto</span></div>
            </div>
            <div className="profileSectionTitle"><div><h2>Moje příspěvky</h2><p>Na jednom místě vidíte všechny své nabídky a žádosti.</p></div><Link className="primaryButton" href="/">＋ Přidat příspěvek</Link></div>
            {error && <p className="profileNotice profileError">Příspěvky se nepodařilo načíst: {error}</p>}
            <section className="profileNotifications">
              <div className="profileSectionTitle"><div><h2>Poděkování za pomoc</h2><p>Pomoc druhých si zaslouží uznání. Vyberte konverzaci a pošlete osobní poděkování s hodnocením.</p></div><Link className="primaryButton" href="/zpravy?poděkování=1">💚 Vložit poděkování</Link></div>
              <div className="profileSectionTitle"><div><h2>Poděkování od komunity</h2><p>{reviews.length ? `Průměrné hodnocení ${(reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length).toFixed(1)} z 5 · ${reviews.length} hodnocení` : "Až vám někdo poděkuje za pomoc, zobrazí se zde hodnocení."}</p></div></div>
              {reviews.length > 0 && <div className="reviewReceivedList">{reviews.map(item => <article key={item.id}><strong>{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}</strong>{item.comment && <p>{item.comment}</p>}<small>{new Date(item.created_at).toLocaleDateString("cs-CZ")}</small></article>)}</div>}
            </section>
            <section className="profileNotifications">
              <div className="profileSectionTitle"><div><h2>Upozornění</h2><p>{notifications.filter(n => !n.read_at).length} nepřečtených oznámení</p></div><Link className="accountButton" href="/zpravy">Soukromé zprávy</Link></div>
              {notifications.length === 0 ? <p className="profileNotice">Zatím nemáte žádná upozornění. Zobrazí se zde nové zprávy a změny stavu příspěvků.</p> : <div className="notificationList">{notifications.map(item => <article key={item.id} className={item.read_at ? "notificationItem" : "notificationItem unread"}><div><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString("cs-CZ")}</small></div><div className="notificationActions">{item.conversation_id && <Link className="accountButton" href={"/zpravy?conversation=" + item.conversation_id}>Otevřít zprávu</Link>}{!item.read_at && <button className="accountButton" onClick={() => void markNotificationRead(item)}>Označit přečtené</button>}</div></article>)}</div>}
            </section>
            <div className="profileSectionTitle"><div><h2>Moje příspěvky</h2><p>Na jednom místě vidíte všechny své nabídky a žádosti.</p></div><div className="profileAccountActions"><Link className="accountButton" href="/mapa">Mapa pomoci</Link><Link className="primaryButton" href="/">＋ Přidat příspěvek</Link></div></div>
            {user.app_metadata?.role === "admin" && (
              <section className="profileAdminSection">
                <div className="profileSectionTitle">
                  <div><span className="eyebrow">SPRÁVA KOMUNITY</span><h2>Administrace příspěvků</h2><p>Schvalujte, zamítejte a spravujte příspěvky přímo ze svého profilu.</p></div>
                  <button className="accountButton" onClick={() => void refreshAdmin()} disabled={adminLoading}>{adminLoading ? "Načítám…" : "↻ Obnovit"}</button>
                </div>
                <div className="profileSectionTitle" style={{marginTop: "34px"}}><div><h2>Nahlášení od členů</h2><p>Soukromá upozornění na příspěvky, která čekají na prověření.</p></div></div>
                {reportsNotice && <p className="profileNotice">{reportsNotice}</p>}
                {reports.length === 0 ? <p className="profileNotice">Zatím nemáte žádná nahlášení.</p> : <div className="profilePosts">{reports.map(report => (
                  <article className="profilePost" key={"report-" + report.id}>
                    <div className="profilePostTop"><span className={report.status === "open" ? "profileStatus pending" : "profileStatus approved"}>{report.status === "open" ? "Čeká na prověření" : report.status === "reviewed" ? "Prověřeno" : "Uzavřeno"}</span><small>{new Date(report.created_at).toLocaleString("cs-CZ")}</small></div>
                    <h3>{report.help_posts?.title || "Příspěvek již není dostupný"}</h3><p>{report.reason}</p>
                    <div className="adminButtons">{report.status === "open" && <button disabled={adminBusyId !== null} onClick={() => void updateReport(report, "reviewed")}>Označit jako prověřené</button>}<button disabled={adminBusyId !== null} onClick={() => void updateReport(report, "dismissed")}>Uzavřít hlášení</button></div>
                  </article>
                ))}</div>}
                <div className="profileAdminStats">
                  <div><strong>{adminPosts.filter(p => p.status === "pending").length}</strong><span>Čeká na schválení</span></div>
                  <div><strong>{adminPosts.filter(p => p.status === "approved").length}</strong><span>Zveřejněno</span></div>
                  <div><strong>{adminPosts.filter(p => p.status === "rejected").length}</strong><span>Zamítnuto</span></div>
                </div>
                {adminNotice && <p className="profileNotice profileError">{adminNotice}</p>}
                {adminLoading ? <p className="profileNotice">Načítáme příspěvky komunity…</p> : adminPosts.length === 0 ? <p className="profileNotice">Zatím nejsou žádné příspěvky k zobrazení.</p> : (
                  <div className="profilePosts">{adminPosts.map(post => (
                    <article className="profilePost" key={"admin-" + post.id}>
                      <div className="profilePostTop"><span className={post.type === "offer" ? "tag offer" : "tag request"}>{post.type === "offer" ? "Nabídka pomoci" : "Žádost o pomoc"}</span><span className={`profileStatus ${post.status}`}>{statusLabels[post.status]}</span></div>
                      <h3>{post.title}</h3><p>{post.description}</p>
                      <small>{post.category} · {post.location || "Neuvedeno"} · {new Date(post.created_at).toLocaleString("cs-CZ")}</small>
                      <div className="adminButtons">
                        {post.status !== "approved" && <button disabled={adminBusyId !== null} onClick={() => void moderatePost(post, "approved")}>Schválit a zveřejnit</button>}
                        {post.status !== "rejected" && <button disabled={adminBusyId !== null} onClick={() => void moderatePost(post, "rejected")}>Zamítnout</button>}
                        {post.status !== "pending" && <button disabled={adminBusyId !== null} onClick={() => void moderatePost(post, "pending")}>Vrátit ke kontrole</button>}
                        <button className="danger" disabled={adminBusyId !== null} onClick={() => void moderatePost(post, "deleted")}>{adminBusyId === post.id ? "Pracuji…" : "Smazat"}</button>
                      </div>
                    </article>
                  ))}</div>
                )}
              </section>
            )}
            {!error && posts.length === 0 ? <div className="profileNotice"><h2>Zatím tu nic není</h2><p>Až přidáte nabídku nebo žádost o pomoc, objeví se zde její stav.</p></div> : (
              <div className="profilePosts">{posts.map(post => (
                <article className="profilePost" key={post.id}>
                  <div className="profilePostTop"><span className={post.type === "offer" ? "tag offer" : "tag request"}>{post.type === "offer" ? "Nabídka pomoci" : "Žádost o pomoc"}</span><span className={`profileStatus ${post.status}`}>{statusLabels[post.status]}</span></div>
                  <h3>{post.title}</h3><p>{post.description}</p>
                  <small>{post.category} · {post.location || "Podle domluvy"} · {new Date(post.created_at).toLocaleDateString("cs-CZ")}</small>
                  <div className="profilePostActions">
                    <button className="accountButton" onClick={() => setEditing(post)}>Upravit</button>
                    <button className="accountButton profileWithdraw" onClick={() => deletePost(post)}>Stáhnout příspěvek</button>
                  </div>
                </article>
              ))}</div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
