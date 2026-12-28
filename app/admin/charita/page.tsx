"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type Project = { id: string; title: string; category: string; description: string; location: string | null; website_url: string | null; contact_name: string; status: "pending" | "approved" | "rejected"; created_at: string };

export default function CharityAdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notice, setNotice] = useState("Načítám projekty…");
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    if (!supabase) return;
    const { data: { user: current } } = await supabase.auth.getUser();
    setUser(current);
    if (!current || current.app_metadata?.role !== "admin") { setNotice("Tato stránka je dostupná pouze správcům."); return; }
    const { data, error } = await supabase.from("charity_projects").select("id,title,category,description,location,website_url,contact_name,status,created_at").order("created_at", { ascending: false });
    if (error) setNotice("Projekty se nepodařilo načíst: " + error.message);
    else { setProjects((data ?? []) as Project[]); setNotice(""); }
  }

  useEffect(() => { void load(); }, []);

  async function moderate(id: string, status: Project["status"] | "deleted") {
    if (!supabase || busy) return;
    setBusy(id);
    const result = status === "deleted" ? await supabase.from("charity_projects").delete().eq("id", id) : await supabase.from("charity_projects").update({ status }).eq("id", id);
    if (result.error) setNotice("Změnu se nepodařilo uložit: " + result.error.message);
    else {
      setProjects(current => status === "deleted" ? current.filter(p => p.id !== id) : current.map(p => p.id === id ? { ...p, status } : p));
      setNotice(status === "approved" ? "Projekt byl schválen a zveřejněn." : status === "rejected" ? "Projekt byl zamítnut." : status === "pending" ? "Projekt byl vrácen ke kontrole." : "Projekt byl smazán.");
    }
    setBusy(null);
  }

  if (!user || user.app_metadata?.role !== "admin") return <main className="adminPage"><section className="adminContent"><h1>Správa dobročinných projektů</h1><p>{notice}</p><a className="primaryButton" href="/admin">Zpět do administrace</a></section></main>;

  return <main className="adminPage"><section className="adminContent">
    <a href="/admin">← Zpět do administrace</a>
    <span className="eyebrow">CHARITA</span><h1>Dobročinné projekty</h1>
    <p className="adminIntro">Kontrola návrhů zaslaných návštěvníky DOBROKRUHU.</p>
    <button className="accountButton" onClick={() => void load()}>↻ Obnovit projekty</button>
    {notice && <p className="adminNotice">{notice}</p>}
    {(["pending", "approved", "rejected"] as const).map(status => <section className="adminCharityGroup" key={status}>
      <h2>{status === "pending" ? "Čekají na schválení" : status === "approved" ? "Zveřejněné projekty" : "Zamítnuté projekty"} ({projects.filter(p => p.status === status).length})</h2>
      {projects.filter(p => p.status === status).map(project => <article className="adminPost" key={project.id}>
        <div className="adminPostMeta">{project.category} · {new Date(project.created_at).toLocaleString("cs-CZ")}</div>
        <h2>{project.title}</h2><p>{project.description}</p>
        <small>Předkladatel: {project.contact_name} · Místo: {project.location || "Neuvedeno"}{project.website_url ? " · " + project.website_url : ""}</small>
        <div className="adminButtons">
          {project.status !== "approved" && <button disabled={busy !== null} onClick={() => void moderate(project.id, "approved")}>Schválit a zveřejnit</button>}
          {project.status !== "rejected" && <button disabled={busy !== null} onClick={() => void moderate(project.id, "rejected")}>Zamítnout</button>}
          {project.status !== "pending" && <button disabled={busy !== null} onClick={() => void moderate(project.id, "pending")}>Vrátit ke kontrole</button>}
          <button className="danger" disabled={busy !== null} onClick={() => void moderate(project.id, "deleted")}>Smazat</button>
        </div>
      </article>)}
    </section>)}
  </section></main>;
}
