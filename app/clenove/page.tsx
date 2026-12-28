'use client';
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Member = { user_id: string; display_name: string; location: string | null; bio: string | null; help_type: "offer" | "request" | "both" };
export default function MembersPage() {
  const [members,setMembers]=useState<Member[]>([]);
  const [query,setQuery]=useState("");
  const [kind,setKind]=useState("all");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{ let live=true; async function load(){ if(!supabase){setError("Databáze není dostupná.");setLoading(false);return;}
    const {data,error}=await supabase.from("member_profiles").select("user_id,display_name,location,bio,help_type").eq("is_public",true).order("display_name");
    if(!live)return; if(error)setError(error.message); else setMembers((data??[]) as Member[]); setLoading(false);
  } void load(); return ()=>{live=false}; },[]);
  const visible=useMemo(()=>members.filter(m=>(kind==="all"||m.help_type===kind||m.help_type==="both") && (m.display_name+" "+(m.location??"")+" "+(m.bio??"")).toLocaleLowerCase("cs").includes(query.toLocaleLowerCase("cs"))),[members,query,kind]);
  return <main className="profilePage"><header className="profileHeader"><Link className="brand" href="/"><span className="brandMark">♥</span><span>DOBRO<b>KRUH</b></span></Link><Link className="accountButton" href="/">← Zpět</Link></header><section className="profileContent"><span className="eyebrow">LIDÉ, KTEŘÍ TVOŘÍ DOBROKRUH</span><h1>Najděte se navzájem</h1><p>Prohlédněte si veřejné profily lidí, kteří chtějí nabídnout pomoc nebo ji hledají.</p><div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"24px 0"}}><input aria-label="Hledat členy" placeholder="Hledat podle jména, místa nebo textu…" value={query} onChange={e=>setQuery(e.target.value)} style={{flex:"1 1 260px",padding:14,borderRadius:12,border:"1px solid #cbd8cc"}}/><select value={kind} onChange={e=>setKind(e.target.value)} style={{padding:14,borderRadius:12,border:"1px solid #cbd8cc"}}><option value="all">Všichni členové</option><option value="offer">Nabízím pomoc</option><option value="request">Hledám pomoc</option></select><Link className="primaryButton" href="/profil/verejny">Vytvořit / upravit můj profil</Link></div>{loading?<p className="profileNotice">Načítáme členy…</p>:error?<p className="profileNotice profileError">{error}</p>:visible.length===0?<div className="profileNotice"><h2>Zatím tu nikdo není</h2><p>Buďte mezi prvními, kdo si vytvoří veřejný profil.</p></div>:<div className="profilePosts" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:16}}>{visible.map(m=><article className="profilePost" key={m.user_id}><div className="profileAvatar">♥</div><h2>{m.display_name}</h2><small>{m.location||"Místo neuvedeno"}</small><p>{m.bio||"Člen/ka komunity DOBROKRUH."}</p><span className="tag offer">{m.help_type==="offer"?"Nabízí pomoc":m.help_type==="request"?"Hledá pomoc":"Nabízí i hledá pomoc"}</span></article>)}</div>}</section></main>;
}