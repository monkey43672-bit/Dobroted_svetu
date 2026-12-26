'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type Post = { id: string | number; type: "offer" | "request"; category: string; title: string; description: string; location: string | null; status: string; created_at: string };

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [message, setMessage] = useState("Načítáme administraci…");
  const [busyId, setBusyId] = useState<string | number | null>(null);

  async function loadPosts() {
    if (!supabase) { setMessage("Databáze není dostupná."); return; }
    const { data, error } = await supabase.from("help_posts").select("id,type,category,title,description,location,status,created_at").eq("status", "pending").order("created_at", { ascending: true });
    if (error) { setMessage("Příspěvky se nepodařilo načíst. Nejsou nastavena administrátorská oprávnění."); return; }
    setPosts((data ?? []) as Post[]);
    setMessage(data?.length ? "" : "Momentálně tu nejsou žádné příspěvky ke schválení.");
  }

  useEffect(() => {
    let active = true;
    async function init() {
      if (!supabase) { if (active) { setMessage("Databáze není dostupná."); setChecking(false); } return; }
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!active) return;
      setUser(currentUser);
      if (!currentUser) { setMessage("Nejprve se přihlaste."); setChecking(false); return; }
      if (currentUser.app_metadata?.role !== "admin") { setMessage("Tento účet nemá oprávnění správce."); setChecking(false); return; }
      await loadPosts();
      if (active) setChecking(false);
    }
    void init();
    return () => { active = false; };
  }, []);

  async function moderate(id: string | number, status: "approved" | "rejected" | "deleted") {
    if (!supabase) return;
    setBusyId(id);
    const result = status === "deleted" ? await supabase.from("help_posts").delete().eq("id", id) : await supabase.from("help_posts").update({ status }).eq("id", id);
    if (result.error) setMessage("Akce se nepodařila. Zkontrolujte administrátorská oprávnění.");
    else { setPosts(current => current.filter(post => post.id !== id)); setMessage("Změna byla uložena."); }
    setBusyId(null);
  }

  async function signOut() { await supabase?.auth.signOut(); router.push("/"); }

  return <main className="adminPage">
    <header className="adminHeader"><a className="brand" href="/">♥ DOBRO<b>KRUCH</b></a><button className="accountButton" onClick={signOut}>Odhlásit</button></header>
    <section className="adminContent">
      <span className="eyebrow">SPRÁVA KOMUNITY</span><h1>Administrace</h1>
      <p className="adminIntro">Kontrola nových nabídek a žádostí před zveřejněním.</p>
      {checking ? <p className="adminNotice">Ověřujeme přístup…</p> : !user || user.app_metadata?.role !== "admin" ? <div className="adminNotice"><strong>{message}</strong><p>Administrace je dostupná pouze pověřenému správci.</p><a className="primaryButton" href="/">Zpět na web</a></div> : <>
        <div className="adminSummary"><strong>{posts.length}</strong><span>čekajících příspěvků</span><button className="accountButton" onClick={loadPosts}>Obnovit</button></div>
        {message && <p className="adminNotice">{message}</p>}
        <div className="adminPosts">{posts.map(post => <article className="adminPost" key={post.id}>
          <div className="adminPostMeta">{post.type === "offer" ? "NABÍDKA POMOCI" : "ŽÁDOST O POMOC"} · {post.category}</div>
          <h2>{post.title}</h2><p>{post.description}</p><small>Místo: {post.location || "Neuvedeno"} · {new Date(post.created_at).toLocaleDateString("cs-CZ")}</small>
          <div className="adminButtons"><button disabled={busyId === post.id} onClick={() => moderate(post.id, "approved")}>Schválit</button><button disabled={busyId === post.id} onClick={() => moderate(post.id, "rejected")}>Zamítnout</button><button className="danger" disabled={busyId === post.id} onClick={() => { if (confirm("Opravdu chcete příspěvek trvale smazat?")) void moderate(post.id, "deleted"); }}>Smazat</button></div>
        </article>)}</div>
      </>}
    </section>
  </main>;
}
