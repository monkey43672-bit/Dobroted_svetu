"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function AddCharityProjectPage() {
  const [title,setTitle]=useState("");
  const [category,setCategory]=useState("Pomoc lidem");
  const [description,setDescription]=useState("");
  const [location,setLocation]=useState("");
  const [website,setWebsite]=useState("");
  const [contact,setContact]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [success,setSuccess]=useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) { setNotice("Formulář se nyní nemůže připojit k databázi. Obnov stránku a zkus to znovu."); return; }
    setBusy(true); setNotice("");
    const { error } = await supabase.from("charity_projects").insert({
      title:title.trim(), category, description:description.trim(),
      location:location.trim() || null, website_url:website.trim() || null,
      contact_name:contact.trim(), status:"pending"
    });
    if(error) {
      console.error("Charity project submission failed:",error);
      setNotice("Projekt se nepodařilo odeslat. Zkontroluj připojení a zkus to prosím znovu.");
    } else {
      setSuccess(true);
      setNotice("Děkujeme! Projekt jsme přijali. Po kontrole administrátorem se může objevit na DOBROKRUHU.");
      setTitle(""); setDescription(""); setLocation(""); setWebsite(""); setContact("");
    }
    setBusy(false);
  }

  return <main className="charitySubmitPage">
    <section className="charitySubmitCard">
      <Link href="/#charita" className="charitySubmitBack">← Zpět na DOBROKRUH</Link>
      <span className="eyebrow">DOBROKRUH · CHARITA</span>
      <h1>Přidat dobročinný projekt</h1>
      <p className="charitySubmitIntro">Představ nám svůj projekt a umožni ostatním dozvědět se o něm a zapojit se. Každý návrh nejprve zkontrolujeme.</p>
      {notice && <p className={success ? "charitySubmitNotice success" : "charitySubmitNotice"} role="status">{notice}</p>}
      {!success && <form onSubmit={submit} className="charitySubmitForm">
        <label>Název projektu<input required minLength={4} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Např. Pomoc opuštěným zvířatům"/></label>
        <label>Oblast pomoci<select value={category} onChange={e=>setCategory(e.target.value)}><option>Pomoc nemocným dětem</option><option>Pomoc dětem bez bezpečného domova</option><option>Útulky a opuštěná zvířata</option><option>Pomoc lidem a rodinám</option><option>Komunita a příroda</option><option>Humanitární pomoc</option><option>Vzdělávání</option><option>Jiné</option></select></label>
        <label className="wide">Popis projektu<textarea required minLength={20} maxLength={3000} rows={6} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Co projekt dělá, komu pomáhá a jak se mohou ostatní zapojit?"/></label>
        <label>Místo působení<input maxLength={120} value={location} onChange={e=>setLocation(e.target.value)} placeholder="Město, země nebo celý svět"/></label>
        <label>Web projektu (nepovinné)<input type="url" maxLength={500} value={website} onChange={e=>setWebsite(e.target.value)} placeholder="https://"/></label>
        <label className="wide">Jméno nebo název předkladatele<input required minLength={2} maxLength={100} value={contact} onChange={e=>setContact(e.target.value)} placeholder="Jak tě máme uvést?"/></label>
        <button type="submit" disabled={busy}>{busy ? "Odesílám projekt…" : "Odeslat projekt ke schválení →"}</button>
      </form>}
      <p className="charitySubmitFoot">Odesláním souhlasíš s kontrolou návrhu administrátorem. Zatím nepřijímáme finanční dary ani nezprostředkováváme platby.</p>
      {success && <Link className="charitySubmitDone" href="/#charita">Zpět na dobročinné projekty →</Link>}
    </section>
  </main>;
}
