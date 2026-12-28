'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type Conversation = {
  id: string;
  post_id: number;
  participant_one: string;
  participant_two: string;
  created_at: string;
  postTitle: string;
  otherUserId: string;
  messages: Message[];
};
type Message = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string };

export default function MessagesPage() {
  const [user, setUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [rating, setRating] = useState("5");
  const [review, setReview] = useState("");
  const [thanksDestination, setThanksDestination] = useState<"public" | "private">("private");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [thanksMode, setThanksMode] = useState(false);
  const [standaloneThanks, setStandaloneThanks] = useState("");
  const [standaloneBusy, setStandaloneBusy] = useState(false);
  const [standalonePhoto, setStandalonePhoto] = useState<File | null>(null);

  const load = useCallback(async () => {
    if (!supabase) { setNotice("Databáze není dostupná."); setLoading(false); return; }
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setUser(null); setLoading(false); return; }
    setUser(auth.user);
    const { data: rows, error } = await supabase.from("conversations")
      .select("id, post_id, participant_one, participant_two, created_at")
      .order("created_at", { ascending: false });
    if (error) { setNotice("Konverzace se nepodařilo načíst. Nejdříve je potřeba aktivovat databázové rozšíření."); setLoading(false); return; }
    const ids = (rows ?? []).map(row => row.post_id);
    const conversationIds = (rows ?? []).map(row => row.id);
    const [postResult, messageResult] = await Promise.all([
      ids.length ? supabase.from("help_posts").select("id,title").in("id", ids) : Promise.resolve({ data: [], error: null } as any),
      conversationIds.length ? supabase.from("messages").select("id,conversation_id,sender_id,body,created_at").in("conversation_id", conversationIds).order("created_at", { ascending: true }) : Promise.resolve({ data: [], error: null } as any),
    ]);
    const titles = new Map((postResult.data ?? []).map((p: any) => [String(p.id), p.title]));
    const allMessages = (messageResult.data ?? []) as Message[];
    const next = (rows ?? []).map(row => ({
      ...row,
      postTitle: titles.get(String(row.post_id)) || "Příspěvek komunity",
      otherUserId: row.participant_one === auth.user!.id ? row.participant_two : row.participant_one,
      messages: allMessages.filter(message => message.conversation_id === row.id),
    })) as Conversation[];
    setConversations(next);
    const requested = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("conversation") : null;
    setSelectedId(current => current && next.some(item => item.id === current)
      ? current
      : requested && next.some(item => item.id === requested) ? requested : next[0]?.id || "");
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (typeof window !== "undefined") setThanksMode((new URLSearchParams(window.location.search).get("thanks") === "1" || new URLSearchParams(window.location.search).get("poděkování") === "1"));
  }, []);

  const selected = useMemo(() => conversations.find(item => item.id === selectedId) ?? null, [conversations, selectedId]);

  useEffect(() => {
    let active = true;
    async function checkExistingReview() {
      if (!supabase || !user || !selected) { setReviewed(false); return; }
      const { data } = await supabase.from("reviews").select("id")
        .eq("post_id", selected.post_id).eq("reviewer_id", user.id).maybeSingle();
      if (active) setReviewed(Boolean(data));
    }
    void checkExistingReview();
    return () => { active = false; };
  }, [selectedId, user?.id]);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!supabase || !user || !selected || !body || sending) return;
    setSending(true); setNotice("");
    const { error } = await supabase.from("messages").insert({
      conversation_id: selected.id, sender_id: user.id, body,
    });
    setSending(false);
    if (error) { setNotice("Zprávu se nepodařilo odeslat: " + error.message); return; }
    setDraft("");
    await load();
  }

  async function submitStandaloneThanks(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user || !standaloneThanks.trim() || standaloneBusy) return;
    setStandaloneBusy(true); setNotice("");
    let imageUrl: string | null = null;
    if (standalonePhoto) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(standalonePhoto.type) || standalonePhoto.size > 5 * 1024 * 1024) {
        setStandaloneBusy(false); setNotice("Vyberte prosím JPG, PNG nebo WEBP fotografii do 5 MB."); return;
      }
      const ext = standalonePhoto.type === "image/png" ? "png" : standalonePhoto.type === "image/webp" ? "webp" : "jpg";
      const path = user.id + "/" + crypto.randomUUID() + "." + ext;
      const { error: uploadError } = await supabase.storage.from("public-thank-yous").upload(path, standalonePhoto, { contentType: standalonePhoto.type, upsert: false });
      if (uploadError) { setStandaloneBusy(false); setNotice("Fotografii se nepodařilo nahrát: " + uploadError.message); return; }
      imageUrl = supabase.storage.from("public-thank-yous").getPublicUrl(path).data.publicUrl;
    }
    const { error } = await supabase.from("public_thank_yous").insert({
      user_id: user.id,
      message: standaloneThanks.trim(),
      image_url: imageUrl,
    });
    setStandaloneBusy(false);
    if (error) { setNotice("Poděkování se nepodařilo zveřejnit. " + error.message); return; }
    setStandaloneThanks("");
    setStandalonePhoto(null);
    setNotice("Děkujeme! Váš příspěvek s poděkováním je zveřejněný v komunitě.");
  }

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user || !selected || reviewBusy) return;
    setReviewBusy(true); setNotice("");
    const message = review.trim();
    if (!message) { setReviewBusy(false); setNotice("Napište prosím krátké poděkování."); return; }
    const { error } = await supabase.from("reviews").insert({
      post_id: selected.post_id,
      reviewer_id: user.id,
      reviewee_id: selected.otherUserId,
      rating: Number(rating),
      comment: thanksDestination === "public" ? message : null,
      public_visible: thanksDestination === "public",
    });
    if (error) {
      setReviewBusy(false);
      setNotice("Poděkování se nepodařilo uložit. Každého účastníka lze za jeden příspěvek ohodnotit pouze jednou. " + error.message);
      return;
    }
    if (thanksDestination === "private") {
      const { error: messageError } = await supabase.from("messages").insert({
        conversation_id: selected.id,
        sender_id: user.id,
        body: "💚 Poděkování za pomoc\n" + message,
      });
      if (messageError) {
        setReviewBusy(false);
        setNotice("Hodnocení se uložilo, ale soukromou zprávu se nepodařilo odeslat: " + messageError.message);
        return;
      }
    }
    setReviewBusy(false);
    setReviewed(true);
    setReview("");
    setNotice(thanksDestination === "public"
      ? "Děkujeme! Poděkování je zveřejněné v komunitě."
      : "Děkujeme! Poděkování bylo odesláno přímo do soukromé zprávy.");
  }

  return (
    <main className="profilePage">
      <header className="profileHeader">
        <Link className="brand" href="/"><span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span></Link>
        <Link className="accountButton" href="/profil">← Můj profil</Link>
      </header>
      <section className="profileContent">
        <span className="eyebrow">BEZPEČNÁ DOMLUVA</span>
        <h1>{thanksMode ? "Vložit poděkování" : "Soukromé zprávy"}</h1>
        {!user && !loading ? <div className="profileNotice"><h2>Přihlaste se</h2><p>Pro čtení a odesílání soukromých zpráv se přihlaste ke svému účtu.</p><Link className="primaryButton" href="/">Přejít na přihlášení</Link></div> : loading ? <p className="profileNotice">Načítáme účet…</p> : thanksMode ? (\n          <form className="reviewComposer thanksStandalone" onSubmit={submitStandaloneThanks}>\n            <h2>Podělte se o radost a poděkujte komunitě</h2>\n            <p>Napište veřejné poděkování. Můžete přidat i fotografii.</p>\n            {notice && <p className="profileNotice">{notice}</p>}\n            <label>Text poděkování<textarea value={standaloneThanks} onChange={event => setStandaloneThanks(event.target.value)} maxLength={1000} required placeholder="Komu nebo za co chcete poděkovat?" /></label>\n            <label>Fotografie (nepovinné)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setStandalonePhoto(event.target.files?.[0] ?? null)} /></label>\n            {standalonePhoto && <p>{standalonePhoto.name} · {(standalonePhoto.size / 1024 / 1024).toFixed(1)} MB</p>}\n            <button className="primaryButton" disabled={standaloneBusy || !standaloneThanks.trim()}>{standaloneBusy ? "Zveřejňuji…" : "💚 Vložit příspěvek s poděkováním"}</button>\n          </form>\n        ) : (
          <>
            {notice && <p className="profileNotice">{notice}</p>}
            {conversations.length === 0 ? <div className="profileNotice thanksStandalone"><h2>Vložit poděkování</h2><p>Chcete někomu nebo celé komunitě poděkovat? Poděkování můžete zveřejnit i bez výběru konkrétního člověka.</p><form className="reviewComposer" onSubmit={submitStandaloneThanks}><label>Vaše poděkování<textarea value={standaloneThanks} onChange={event => setStandaloneThanks(event.target.value)} maxLength={1000} required placeholder="Napište, za co chcete poděkovat…" /></label><button className="primaryButton" disabled={standaloneBusy || !standaloneThanks.trim()}>{standaloneBusy ? "Zveřejňuji…" : "💚 Vložit poděkování"}</button></form></div> : (
              <div className="messageLayout">
                <aside className="messageList">
                  {conversations.map(item => <button key={item.id} className={selectedId === item.id ? "messageConversation selected" : "messageConversation"} onClick={() => { setSelectedId(item.id); setReviewed(false); }}>
                    <strong>{item.postTitle}</strong><span>Člen DOBROKRUHU</span><small>{item.messages.at(-1)?.body || "Zahájená konverzace"}</small>
                  </button>)}
                </aside>
                {selected && <section className="messagePanel">
                  <div className="messagePanelHeading"><strong>{selected.postTitle}</strong><span>Soukromá konverzace</span></div>
                  <div className="messageThread">
                    {selected.messages.map(message => <div key={message.id} className={message.sender_id === user?.id ? "messageBubble mine" : "messageBubble"}><p>{message.body}</p><small>{new Date(message.created_at).toLocaleString("cs-CZ")}</small></div>)}
                    {selected.messages.length === 0 && <p className="empty">Napište první zprávu a domluvte se na pomoci.</p>}
                  </div>
                  <form className="messageComposer" onSubmit={sendMessage}><textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={2000} required placeholder="Napište soukromou zprávu…" /><button className="primaryButton" disabled={sending || !draft.trim()}>{sending ? "Odesílám…" : "Odeslat zprávu"}</button></form>
                  {selected.messages.length > 0 && !reviewed && <form className="reviewComposer" onSubmit={submitReview}>
                    <h3>Poděkujte za vzájemnou pomoc</h3><p>Hodnocení je možné až po zahájení konverzace. Buďte laskaví a věcní.</p>
                    <label>Hodnocení<select value={rating} onChange={event => setRating(event.target.value)}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} z 5 hvězdiček</option>)}</select></label>
                    <fieldset className="thanksDestination">
                      <legend>Kam chcete poděkování poslat?</legend>
                      <label><input type="radio" name="thanksDestination" checked={thanksDestination === "public"} onChange={() => setThanksDestination("public")} /> <span><strong>Veřejně jako příspěvek</strong><small>Zobrazí se v komunitní sekci poděkování bez vašeho jména.</small></span></label>
                      <label><input type="radio" name="thanksDestination" checked={thanksDestination === "private"} onChange={() => setThanksDestination("private")} /> <span><strong>Přímo do soukromé zprávy</strong><small>Poděkování uvidí pouze člověk, kterému píšete.</small></span></label>
                    </fieldset>
                    <label>Vaše poděkování<textarea value={review} onChange={event => setReview(event.target.value)} maxLength={500} required placeholder="Napište, za co chcete poděkovat…" /></label>
                    <button className="accountButton" disabled={reviewBusy || !review.trim()}>{reviewBusy ? "Odesílám…" : thanksDestination === "public" ? "Zveřejnit poděkování" : "Odeslat do zprávy"}</button>
                  </form>}
                </section>}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
