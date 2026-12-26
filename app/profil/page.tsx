'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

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
      const { data, error: postsError } = await supabase!
        .from("help_posts")
        .select("id, type, category, title, description, location, status, created_at")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });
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
            <Link className="primaryButton" href="/">Přejít na přihlášení</Link>
          </div>
        ) : (
          <>
            <div className="profileWelcome">
              <div className="profileAvatar">♥</div>
              <div><small>PŘIHLÁŠENÝ ÚČET</small><strong>{user.email}</strong><span>{posts.length} {posts.length === 1 ? "příspěvek" : posts.length >= 2 && posts.length <= 4 ? "příspěvky" : "příspěvků"}</span></div>
              <button className="accountButton" onClick={signOut}>Odhlásit se</button>
            </div>
            <div className="profileStats">
              <div><strong>{posts.filter(p => p.status === "pending").length}</strong><span>Čeká na schválení</span></div>
              <div><strong>{posts.filter(p => p.status === "approved").length}</strong><span>Zveřejněno</span></div>
              <div><strong>{posts.filter(p => p.status === "rejected").length}</strong><span>Zamítnuto</span></div>
            </div>
            <div className="profileSectionTitle"><div><h2>Moje příspěvky</h2><p>Na jednom místě vidíte všechny své nabídky a žádosti.</p></div><Link className="primaryButton" href="/">＋ Přidat příspěvek</Link></div>
            {error && <p className="profileNotice profileError">Příspěvky se nepodařilo načíst: {error}</p>}
            {!error && posts.length === 0 ? <div className="profileNotice"><h2>Zatím tu nic není</h2><p>Až přidáte nabídku nebo žádost o pomoc, objeví se zde její stav.</p></div> : (
              <div className="profilePosts">{posts.map(post => (
                <article className="profilePost" key={post.id}>
                  <div className="profilePostTop"><span className={post.type === "offer" ? "tag offer" : "tag request"}>{post.type === "offer" ? "Nabídka pomoci" : "Žádost o pomoc"}</span><span className={`profileStatus ${post.status}`}>{statusLabels[post.status]}</span></div>
                  <h3>{post.title}</h3><p>{post.description}</p>
                  <small>{post.category} · {post.location || "Podle domluvy"} · {new Date(post.created_at).toLocaleDateString("cs-CZ")}</small>
                </article>
              ))}</div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
