'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Post = { id: number; type: "offer" | "request"; category: string; title: string; description: string; location: string | null };
type Place = { lat: number; lon: number; displayName: string };

export default function MapPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selected, setSelected] = useState<Post | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapLoading, setMapLoading] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    async function load() {
      if (!supabase) { setNotice("Databáze není dostupná."); setLoading(false); return; }
      const { data, error } = await supabase.from("help_posts")
        .select("id,type,category,title,description,location")
        .eq("status", "approved").order("created_at", { ascending: false });
      if (error) setNotice("Příspěvky se nepodařilo načíst: " + error.message);
      else {
        const located = (data ?? []).filter(post => post.location && !["Podle domluvy", "Online"].includes(post.location));
        setPosts(located as Post[]);
      }
      setLoading(false);
    }
    void load();
  }, []);

  async function showMap(post: Post) {
    setSelected(post); setPlace(null); setMapLoading(true); setNotice("");
    try {
      const response = await fetch("/api/geocode?place=" + encodeURIComponent(post.location || ""));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Místo se nepodařilo najít.");
      setPlace(data);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Mapu se nepodařilo načíst.");
    } finally { setMapLoading(false); }
  }

  const mapUrl = place
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${place.lon - 0.025}%2C${place.lat - 0.015}%2C${place.lon + 0.025}%2C${place.lat + 0.015}&layer=mapnik&marker=${place.lat}%2C${place.lon}`
    : "";

  return (
    <main className="profilePage">
      <header className="profileHeader"><Link className="brand" href="/"><span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span></Link><Link className="accountButton" href="/profil">← Můj profil</Link></header>
      <section className="profileContent">
        <span className="eyebrow">POMOC V OKOLÍ</span><h1>Mapa pomoci</h1>
        <p className="mapIntro">Najděte schválené nabídky a žádosti podle uvedeného města nebo oblasti. Z bezpečnostních důvodů mapa ukazuje pouze přibližnou oblast, nikdy přesnou adresu.</p>
        {notice && <p className="profileNotice profileError">{notice}</p>}
        {selected && <section className="mapDisplay"><div className="mapDisplayTitle"><div><strong>{selected.title}</strong><span>{selected.location}</span></div><button className="accountButton" onClick={() => { setSelected(null); setPlace(null); }}>Zavřít mapu</button></div>{mapLoading ? <p className="profileNotice">Hledáme oblast na mapě…</p> : place ? <><iframe title={"Mapa oblasti " + selected.location} src={mapUrl} loading="lazy" referrerPolicy="no-referrer" /><small>Mapa: © OpenStreetMap contributors · {place.displayName}</small><a className="mapExternal" href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}#map=13/${place.lat}/${place.lon}`} target="_blank" rel="noreferrer">Otevřít větší mapu ↗</a></> : null}</section>}
        {loading ? <p className="profileNotice">Načítáme schválené příspěvky…</p> : posts.length === 0 ? <p className="profileNotice">Zatím nejsou žádné schválené příspěvky s uvedenou oblastí. Příspěvky označené „Podle domluvy“ nebo „Online“ se na mapě nezobrazují.</p> : <div className="mapPostGrid">{posts.map(post => <article className="profilePost" key={post.id}><span className={post.type === "offer" ? "tag offer" : "tag request"}>{post.type === "offer" ? "Nabídka pomoci" : "Žádost o pomoc"}</span><h3>{post.title}</h3><p>{post.description}</p><small>{post.category} · {post.location}</small><button className="accountButton mapButton" onClick={() => void showMap(post)}>⌖ Zobrazit oblast na mapě</button></article>)}</div>}
        <p className="mapCredit">Mapová data © OpenStreetMap contributors. Poloha je pouze orientační; nesdílejte veřejně svou domácí adresu.</p>
      </section>
    </main>
  );
}
