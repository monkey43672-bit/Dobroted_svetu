'use client';

import { useEffect, useMemo, useState } from "react";
import { setRememberSession, supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type PublicThankYou = { id: string; rating: number; comment: string | null; created_at: string };

type HelpPost = {
  id: string | number;
  type: "offer" | "request";
  category: string;
  title: string;
  description: string;
  area: string;
};

const categories = [
  "Všechny kategorie",
  "Nouze a základní potřeby",
  "Společnost a doprovod",
  "Senioři",
  "Děti a rodiny",
  "Těžké životní situace",
  "Příroda a životní prostředí",
];


const samplePosts = [
  { type: "request", category: "Děti a rodiny", title: "Maminka samoživitelka hledá základní potřeby", area: "Praha", description: "Vzorový příklad: Maminka dvou dětí by uvítala trvanlivé potraviny, hygienické potřeby a zachovalé oblečení pro děti." },
  { type: "request", category: "Senioři", title: "Pomoc osamělému seniorovi s nákupem", area: "Ústí nad Labem", description: "Vzorový příklad: Senior žijící sám by ocenil pravidelnou pomoc s nákupem, vyzvednutím léků nebo společnost při procházce." },
  { type: "request", category: "Nouze a základní potřeby", title: "Rodina potřebuje vybavení domácnosti", area: "Brno", description: "Vzorový příklad: Rodina v náročné situaci hledá základní vybavení domácnosti, potraviny a oblečení pro děti." },
  { type: "request", category: "Těžké životní situace", title: "Hledám dostupné a bezpečné bydlení", area: "Ostrava", description: "Vzorový příklad: Člověk v obtížné životní situaci uvítá tip na dostupné bydlení nebo pomoc s jeho hledáním." },
  { type: "request", category: "Společnost a doprovod", title: "Hledám doprovod k lékaři", area: "Plzeň", description: "Vzorový příklad: Člověk se zdravotním omezením hledá doprovod k lékaři a občasnou pomoc s běžnými pochůzkami." },
  { type: "offer", category: "Děti a rodiny", title: "Darování dětského oblečení a bot", area: "Praha", description: "Vzorový příklad: Nabízím zachovalé dětské oblečení, boty a bundy rodině, která je využije." },
  { type: "offer", category: "Senioři", title: "Pomoc seniorům s nákupem", area: "Ústí nad Labem", description: "Vzorový příklad: Rád/a pomohu seniorům s nákupem, vyzvednutím léků nebo drobnými pochůzkami." },
  { type: "offer", category: "Nouze a základní potřeby", title: "Darování trvanlivých potravin", area: "Brno", description: "Vzorový příklad: Mohu nabídnout trvanlivé potraviny jednotlivci nebo rodině, kteří se ocitli v nouzi." },
  { type: "offer", category: "Společnost a doprovod", title: "Nabídka odvozu k lékaři nebo na úřad", area: "Ostrava", description: "Vzorový příklad: Podle časových možností nabízím pomoc s dopravou na důležité vyšetření nebo úřad." },
  { type: "offer", category: "Nouze a základní potřeby", title: "Darování nábytku do domácnosti", area: "Plzeň", description: "Vzorový příklad: Nabízím zachovalý stůl, židle a menší skříň někomu, kdo si zařizuje domácnost." },
  { type: "offer", category: "Děti a rodiny", title: "Bezplatné doučování dětí", area: "Liberec", description: "Vzorový příklad: Rád/a pomohu dětem se školní přípravou, matematikou nebo českým jazykem." },
  { type: "offer", category: "Těžké životní situace", title: "Pomoc s drobnými domácími opravami", area: "Olomouc", description: "Vzorový příklad: Nabízím pomoc s drobnými opravami v domácnosti lidem, kteří si nemohou dovolit řemeslníka." },
  { type: "offer", category: "Společnost a doprovod", title: "Čas a společnost pro osamělého člověka", area: "Hradec Králové", description: "Vzorový příklad: Rád/a zajdu na návštěvu, popovídám si nebo doprovodím někoho na procházku." },
] as const;

export default function Home() {
  const [posts, setPosts] = useState<HelpPost[]>([]);
  const [publicThanks, setPublicThanks] = useState<PublicThankYou[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [rememberSession, setRememberSessionChoice] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [resetMode, setResetMode] = useState(false);
  const [settingNewPassword, setSettingNewPassword] = useState(false);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState("");
  const [category, setCategory] = useState("Všechny kategorie");
  const [kind, setKind] = useState("Vše");
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<HelpPost["type"]>("offer");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [area, setArea] = useState("");
  const [reportingId, setReportingId] = useState<string | number | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([
    { role: "assistant", content: "Dobrý den. Mohu vám pomoci formulovat nabídku nebo žádost o pomoc?" },
  ]);

  useEffect(() => {
    if (!supabase) return;
    try {
      let visitorId = window.localStorage.getItem("dobrokruh-visitor-id");
      if (!visitorId) {
        visitorId = window.crypto.randomUUID();
        window.localStorage.setItem("dobrokruh-visitor-id", visitorId);
      }
      void supabase.rpc("track_site_visit", { p_visitor_id: visitorId });
    } catch (error) {
      console.warn("Měření návštěvnosti není dostupné.", error);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "PASSWORD_RECOVERY") {
        setSettingNewPassword(true);
        setResetMode(false);
        setAuthOpen(true);
        setAuthNotice("Zadejte nové heslo ke svému účtu.");
      }
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  function friendlyAuthError(message: string) {
    const value = message.toLowerCase();
    if (value.includes("already registered") || value.includes("already exists")) return "Tento e-mail už účet má. Zkuste se přihlásit.";
    if (value.includes("invalid login credentials")) return "E-mail nebo heslo není správné. Zkontrolujte údaje a zkuste to znovu.";
    if (value.includes("email not confirmed")) return "Nejdříve potvrďte registraci odkazem v e-mailu.";
    if (value.includes("password") && (value.includes("weak") || value.includes("short"))) return "Heslo je příliš krátké nebo slabé. Zvolte prosím delší heslo.";
    if (value.includes("rate limit") || value.includes("too many requests")) return "Bylo odesláno příliš mnoho pokusů. Chvíli počkejte a zkuste to znovu.";
    if (value.includes("network") || value.includes("fetch")) return "Nepodařilo se připojit. Zkontrolujte internetové připojení a zkuste to znovu.";
    return "Něco se nepodařilo. Zkontrolujte údaje a zkuste to znovu.";
  }

  async function handleAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || authBusy) return;
    setAuthBusy(true);
    setAuthNotice("");
    const email = authEmail.trim().toLowerCase();
    try {
      if (settingNewPassword) {
        const { error } = await supabase.auth.updateUser({ password: authPassword });
        if (error) throw error;
        setSettingNewPassword(false);
        setAuthOpen(false);
        setAuthPassword("");
        setAuthNotice("");
        alert("Heslo bylo změněno. Nyní se můžete přihlásit.");
        return;
      }

      if (resetMode) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setAuthNotice("Pokud je tento e-mail registrován, pošleme na něj odkaz pro obnovu hesla. Zkontrolujte také spam.");
        return;
      }

      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: authPassword,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session && data.user) {
          setUser(data.user);
          setAuthOpen(false);
          setAuthPassword("");
          setAuthNotice("");
          alert("Účet je vytvořen. Vítejte v DOBROKRUHU!");
        } else {
          setAuthNotice("Registrace je téměř hotová. Otevřete e-mail od DOBROKRUHU a potvrďte svůj účet. Pokud zprávu nevidíte, zkontrolujte také spam.");
          setAuthPassword("");
          setAuthMode("signin");
        }
      } else {
        setRememberSession(rememberSession);
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: authPassword });
        if (error) throw error;
        setUser(data.user);
        setAuthOpen(false);
        setAuthPassword("");
        setAuthNotice("");
      }
    } catch (error) {
      setAuthNotice(friendlyAuthError(error instanceof Error ? error.message : ""));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) alert(error.message);
    else setUser(null);
  }

  useEffect(() => {
    async function loadPosts() {
      if (!supabase) {
        setPostsError("Web zatím není připojen k databázi. Nastavení se dokončuje.");
        setPostsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("help_posts")
        .select("id, type, category, title, description, location, status, created_at")
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (error) {
        setPostsError("Příspěvky se nepodařilo načíst. Zkuste to prosím později.");
      } else {
        setPosts((data ?? []).map((post) => ({
          id: post.id,
          type: post.type as HelpPost["type"],
          category: post.category,
          title: post.title,
          description: post.description,
          area: post.location || "Podle domluvy",
        })));
      }
      setPostsLoading(false);
    }

    loadPosts();
    async function loadPublicThanks() {
      if (!supabase) return;
      const { data } = await supabase.from("reviews")
        .select("id, rating, comment, created_at")
        .eq("public_visible", true)
        .not("comment", "is", null)
        .order("created_at", { ascending: false })
        .limit(6);
      setPublicThanks((data ?? []) as PublicThankYou[]);
    }
    void loadPublicThanks();
  }, []);

  const filtered = useMemo(() => posts.filter((post) =>
    (category === "Všechny kategorie" || post.category === category) &&
    (kind === "Vše" || post.type === kind)
  ), [posts, category, kind]);

  async function addPost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !description.trim()) return;
    if (!user) {
      setShowForm(false);
      setAuthMode("signin");
      setAuthOpen(true);
      alert("Pro přidání příspěvku se nejprve přihlaste.");
      return;
    }
    if (!supabase) {
      alert("Databáze zatím není připojena. Zkuste to prosím později.");
      return;
    }

    const { error } = await supabase.from("help_posts").insert({
      type,
      category: category === "Všechny kategorie" ? "Společnost a doprovod" : category,
      title: title.trim(),
      description: description.trim(),
      location: area.trim() || "Podle domluvy",
      user_id: user.id,
      status: "approved",
    });

    if (error) {
      console.error("Supabase insert error:", error);
      alert(`Příspěvek se nepodařilo odeslat: ${error.message}`);
      return;
    }

    setTitle(""); setDescription(""); setArea(""); setShowForm(false);
    setCategory("Všechny kategorie"); setKind("Vše");
    alert("Děkujeme! Příspěvek byl automaticky zveřejněn. Pokud porušuje pravidla, může být nahlášen a správcem odstraněn.");
  }

  async function startConversation(postId: string | number) {
    if (!user) {
      setAuthMode("signin");
      setAuthOpen(true);
      alert("Pro bezpečné kontaktování autora se nejprve přihlaste.");
      return;
    }
    if (!supabase) return;
    const { data, error } = await supabase.rpc("dobrokruh_start_conversation", { p_post_id: postId });
    if (error) {
      alert("Konverzaci se nepodařilo zahájit. Pokud jste právě přidali nové funkce, nejprve spusťte SQL nastavení v Supabase. " + error.message);
      return;
    }
    window.location.href = "/zpravy?conversation=" + encodeURIComponent(data);
  }


  async function reportPost(post: HelpPost) {
    if (!user) {
      setAuthMode("signin");
      setAuthOpen(true);
      alert("Pro nahlášení příspěvku se nejprve přihlaste.");
      return;
    }
    if (!supabase || reportingId !== null) return;
    const reason = window.prompt("Proč chcete tento příspěvek nahlásit? Stručně popište problém (alespoň 5 znaků).");
    if (reason === null) return;
    if (reason.trim().length < 5) {
      alert("Napište prosím alespoň několik slov, abychom věděli, co máme prověřit.");
      return;
    }
    setReportingId(post.id);
    const { error } = await supabase.from("post_reports").insert({
      post_id: post.id,
      reporter_id: user.id,
      reason: reason.trim(),
    });
    setReportingId(null);
    if (error) {
      alert("Hlášení se nepodařilo odeslat. Pokud jste právě přidali tuto funkci, je potřeba nejprve spustit SQL nastavení v Supabase. " + error.message);
    } else {
      alert("Děkujeme. Hlášení bylo soukromě předáno správci ke kontrole.");
    }
  }

  async function sendChat(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = chatInput.trim();
    if (!content || chatLoading) return;

    const nextMessages = [...chatMessages, { role: "user" as const, content }];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Chat se nepodařilo připojit.");
      }

      setChatMessages([...nextMessages, { role: "assistant", content: data.message }]);
    } catch (error) {
      setChatMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: error instanceof Error ? error.message : "Chat se nepodařilo připojit.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#" aria-label="DOBROKRUCH – úvod">
          <span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span>
        </a>
        <nav><a href="#pomoc">Najít pomoc</a><a href="#charita">Charita</a><a href="#strom-laskavosti">Strom laskavosti</a><a href="/mapa">Mapa pomoci</a><a href="#o-nas">O nás</a><a href="/pravidla">Pravidla</a><a href="/kontakt">Kontakt</a></nav>

      </header>

      <section className="worldHero">
        <div className="worldHeroInner">
          <span className="worldEyebrow">A COMMUNITY WITHOUT BORDERS</span>
          <div className="worldArtwork" aria-label="Ilustrace planety Země propojující lidi z celého světa" role="img">
            <div className="worldOrbit worldOrbitOne"></div><div className="worldOrbit worldOrbitTwo"></div>
            <div className="worldGlobe"><span className="continent continentOne"></span><span className="continent continentTwo"></span><span className="continent continentThree"></span><span className="globeShine"></span></div>
            <span className="worldPerson personOne">🤝</span><span className="worldPerson personTwo">💚</span><span className="worldPerson personThree">🫶</span><span className="worldPerson personFour">🌱</span>
            <span className="worldHeart heartOne">♥</span><span className="worldHeart heartTwo">♥</span><span className="worldHeart heartThree">♥</span>
          </div>
          <h1>DOBROKRUH</h1>
          <p className="worldTagline">Pomoc nezná hranice.</p>
          <p className="worldSubline">Helping people. Connecting the world.</p>
          <p className="worldIntro">Místo, kde se lidé z různých koutů světa mohou spojit, nabídnout pomoc nebo o ni požádat. Protože lidskost mluví všemi jazyky.</p>
          <div className="worldActions">
            <a className="worldPrimary" href="#pomoc">Objevit pomoc <span>→</span></a>
            <a className="worldSecondary" href="#jak-to-funguje">Jak to funguje</a>
          </div>
          <div className="worldLanguages"><span>ČEŠTINA</span><i></i><span>ENGLISH</span><small>DALŠÍ JAZYKY POSTUPNĚ</small></div>
        </div>
      </section>

      <section className="worldFeatures" id="jak-to-funguje">
        <div className="worldFeaturesHeading"><span className="worldEyebrow">JEDNA PLANETA. SPOUSTA DOBRA.</span><h2>Jak bych projekt rozvíjel</h2><p>Od prvního dne myslíme na komunitu, která nezná hranice.</p></div>
        <div className="worldFeatureGrid">
          <article><div className="featureVisual featurePeople">🤝</div><div><span>01</span><h3>Celosvětová dostupnost</h3><p>Čeština a angličtina od začátku, další jazyky postupně. Každý si vybere svou zemi a oblast.</p></div></article>
          <article><div className="featureVisual featureMap">🌍</div><div><span>02</span><h3>Pomoc blízko i daleko</h3><p>Možnost nabídnout pomoc lidem ve svém okolí i propojit se s komunitou v jiné zemi.</p></div></article>
          <article><div className="featureVisual featureConnect">💞</div><div><span>03</span><h3>Jedna společná komunita</h3><p>Lidé mohou sdílet své nabídky a žádosti, poznávat se a vzájemně si pomáhat.</p></div></article>
          <article><div className="featureVisual featureSafe">🛡️</div><div><span>04</span><h3>Důvěra a bezpečí</h3><p>Jasná pravidla, ochrana soukromí a možnost nahlásit obsah, který není v pořádku.</p></div></article>
        </div>
      </section>

      <section className="charitySection" id="charita">
        <div className="charityInner">
          <div className="charityHeading">
            <span className="worldEyebrow">DOBRO, KTERÉ SPOJUJE</span>
            <h2>Charita a dobročinné projekty</h2>
            <p>Prostor pro organizace, dobrovolníky a každého, kdo chce pomáhat. Dobro nezná hranice — a společně dokážeme víc.</p>
          </div>
          <div className="charityGrid">
            <article><div className="charityIcon">🤲</div><h3>Pomoc lidem</h3><p>Podpora rodin, seniorů, lidí bez domova a těch, kteří se ocitli v těžké životní situaci.</p></article>
            <article><div className="charityIcon">🐾</div><h3>Ochrana zvířat</h3><p>Útulky, záchranné stanice, dočasná péče a dobrovolnická pomoc zvířatům.</p></article>
            <article><div className="charityIcon">🌱</div><h3>Komunita a příroda</h3><p>Místní dobročinné iniciativy, ochrana přírody, vzdělávání a sousedská výpomoc.</p></article>
            <article><div className="charityIcon">🌍</div><h3>Humanitární pomoc</h3><p>Podpora komunit zasažených krizemi, přírodními katastrofami a mimořádnými událostmi.</p></article>
          </div>
          <div className="charityCallout">
            <div><strong>Reprezentujete neziskovou nebo dobročinnou organizaci?</strong><p>Ozvěte se nám. Připravujeme prostor pro představení organizací a jejich ověřených projektů.</p></div>
            <a href="/kontakt">Kontaktovat DOBROKRUH <span>→</span></a>
          </div>
          <p className="charityNote">Organizace a projekty budou před zveřejněním ověřovány. Tato sekce zatím nepřijímá finanční dary ani nezprostředkovává platby. DOBROKRUH není automaticky garantem činnosti uvedených organizací.</p>
        </div>
      </section>

      <section className="kindnessTreeSection" id="strom-laskavosti">
        <div className="kindnessTreeCopy">
          <span className="worldEyebrow">MALÉ SKUTKY. VELKÉ SRDCE.</span>
          <h2>Strom laskavosti</h2>
          <p>Každá nabídnutá pomoc může být malým semínkem něčeho velkého. Přidej se ke komunitě, která věří, že i drobná laskavost dokáže změnit něčí den — někdy i celý život.</p>
          <a className="kindnessTreeButton" href="#pomoc">Přidat dobrý skutek <span>→</span></a>
          <small>Začni jednoduše: nabídni svůj čas, zkušenost nebo praktickou pomoc.</small>
        </div>
        <div className="kindnessTreeArt">
          <img src="/images/strom-laskavosti.svg" alt="Ilustrace Stromu laskavosti se srdíčky v koruně a lidmi, kteří se drží za ruce." />
        </div>
      </section>

      <section className="postsSection" id="pomoc">
        <div className="sectionHeading"><div><span className="eyebrow">PROPOJME SE</span><h2>Pomoc má mnoho podob.</h2><p>Někdy stačí čas, naslouchání nebo drobná praktická pomoc.</p></div><button className="primaryButton" onClick={() => setShowForm(true)}>＋ Vytvořit příspěvek</button></div>
        <div className="filters">
          <label>Kategorie<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Typ příspěvku<select value={kind} onChange={e => setKind(e.target.value)}><option>Vše</option><option value="offer">Nabídka pomoci</option><option value="request">Žádost o pomoc</option></select></label>
          <span className="count">{filtered.length} příspěvky</span>
        </div>
        {postsLoading && <p className="empty">Načítáme schválené příspěvky…</p>}
        {!postsLoading && postsError && <p className="empty">{postsError}</p>}
        <div className="postGrid">
          {filtered.map(post => <article className="postCard" key={post.id}>
            <div className="cardTop"><span className={post.type === "offer" ? "tag offer" : "tag request"}>{post.type === "offer" ? "Nabídka pomoci" : "Žádost o pomoc"}</span><span className="category">{post.category}</span></div>
            <h3>{post.title}</h3><p>{post.description}</p><div className="cardBottom"><span>⌖ {post.area}</span><span className="heart">♥</span></div><button className="accountButton postContactButton" onClick={() => void startConversation(post.id)}>Napsat autorovi</button><button className="reportPostButton" onClick={() => void reportPost(post)} disabled={reportingId === post.id}>{reportingId === post.id ? "Odesílám…" : "⚑ Nahlásit příspěvek"}</button>
          </article>)}
          {filtered.length === 0 && <p className="empty">V této kategorii zatím nic není. Můžete být první, kdo nabídne nebo požádá o pomoc.</p>}
        </div>
        <p className="demoNote">Nové nabídky i žádosti se zveřejňují ihned. Příspěvky, které porušují pravidla, může komunita nahlásit a správce prověřit.</p>
        <section className="sampleSection" aria-labelledby="samplePostsTitle">
          <div className="sampleHeading">
            <span className="eyebrow">JAK TO MŮŽE VYPADAT</span>
            <h2 id="samplePostsTitle">Ukázky nabídek a žádostí</h2>
            <p>Následující příklady ukazují, jak mohou příspěvky na DOBROKRUHU vypadat. Nejde o skutečné osoby ani aktuální nabídky či žádosti.</p>
          </div>
          <div className="postGrid sampleGrid">
            {samplePosts.map((post, index) => (
              <article className="postCard sampleCard" key={index}>
                <div className="sampleLabel">UKÁZKOVÝ PŘÍKLAD · NEJDE O SKUTEČNÝ PŘÍSPĚVEK</div>
                <div className="cardTop">
                  <span className={post.type === "offer" ? "tag offer" : "tag request"}>{post.type === "offer" ? "Nabídka pomoci" : "Žádost o pomoc"}</span>
                  <span className="category">{post.category}</span>
                </div>
                <h3>{post.title}</h3>
                <p>{post.description}</p>
                <div className="cardBottom"><span>⌖ {post.area}</span><span className="heart">♥</span></div>
              </article>
            ))}
          </div>
          <p className="sampleDisclaimer">Tyto ukázky nejsou skutečnými žádostmi ani přísliby pomoci. Chcete-li nabídnout nebo požádat o skutečnou pomoc, vytvořte vlastní příspěvek po přihlášení.</p>
        </section>

      </section>

      <section className="kindnessTreeSection" id="strom-laskavosti">
        <div className="kindnessTreeInner">
          <div className="kindnessTreeArt" role="img" aria-label="Strom laskavosti se zářícími lístky a lidmi, kteří drží při sobě">
            <div className="kindnessGlow"></div>
            <svg viewBox="0 0 520 420" aria-hidden="true">
              <defs>
                <radialGradient id="treeCanopy" cx="50%" cy="45%" r="60%"><stop offset="0%" stopColor="#d7f58a"/><stop offset="58%" stopColor="#65bd55"/><stop offset="100%" stopColor="#1c713e"/></radialGradient>
                <linearGradient id="treeTrunk" x1="0" x2="1"><stop stopColor="#70452b"/><stop offset="50%" stopColor="#bd8150"/><stop offset="100%" stopColor="#68402b"/></linearGradient>
                <filter id="leafGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
              </defs>
              <path d="M253 365 C260 305 248 264 224 220 M260 330 C292 270 320 248 350 222 M255 295 C211 263 184 245 161 215 M259 270 C267 220 270 193 260 155" fill="none" stroke="url(#treeTrunk)" strokeWidth="28" strokeLinecap="round"/>
              <path d="M252 365 C260 305 248 264 224 220 M260 330 C292 270 320 248 350 222 M255 295 C211 263 184 245 161 215 M259 270 C267 220 270 193 260 155" fill="none" stroke="#d7a16b" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round"/>
              <path d="M258 175 C190 185 144 153 158 111 C111 91 142 42 195 58 C206 10 270 15 282 55 C334 28 378 67 355 108 C399 139 361 190 315 174 C298 205 266 202 258 175Z" fill="url(#treeCanopy)"/>
              {Array.from({length:34},(_,i)=>{const a=i*2.399;const r=24+Math.sqrt(i)*22;const x=258+Math.cos(a)*r;const y=117+Math.sin(a)*r*.66;return <g key={i} filter="url(#leafGlow)"><ellipse cx={x} cy={y} rx="8" ry="13" transform={`rotate(${i*31} ${x} ${y})`} fill={i%3===0?"#f7df65":i%3===1?"#b9e96b":"#3f9e4e"} opacity=".96"/></g>;})}
              {[ [197,91],[244,55],[303,87],[342,129],[180,143],[270,145],[222,165],[320,59] ].map(([x,y],i)=><text key={i} x={x} y={y} fontSize="22" textAnchor="middle" fill="#fff5a8" filter="url(#leafGlow)">♥</text>)}
              <path d="M78 371 Q260 350 442 371" stroke="#a9d77b" strokeWidth="4" fill="none" strokeLinecap="round"/>
              {[105,147,185,224,266,307,348,390,425].map((x,i)=><g key={i} transform={`translate(${x} 0)`}><circle cx="0" cy="331" r="13" fill={["#d69b72","#e9c39b","#b77c60","#e8b99a"][i%4]}/><path d="M-15 351 Q0 337 15 351 L19 383 L-19 383Z" fill={["#477b8b","#a85f65","#4d865b","#d39b42"][i%4]}/></g>)}
            </svg>
          </div>
          <div className="kindnessTreeCopy">
            <span className="worldEyebrow">KAŽDÝ DOBRÝ SKUTEK ROSTE</span>
            <h2>Strom laskavosti <span>♡</span></h2>
            <p>Každá pomoc, každé povzbuzení a každá drobná laskavost může změnit něčí den. Přidej se k nám a pomoz rozvíjet strom, který symbolizuje naši společnou komunitu.</p>
            <a href="#pomoc" className="kindnessTreeButton">Přidat dobrý skutek <span>→</span></a>
            <small>Společně tvoříme místo, kde dobro zapouští kořeny.</small>
          </div>
        </div>
      </section>

      {publicThanks.length > 0 && <section className="publicThanksSection" id="podekovani">
        <div className="trustHeading">
          <span className="eyebrow">SKUTEČNÁ SLOVA OD ČLENŮ</span>
          <h2>Poděkování, která potěší.</h2>
          <p>Zobrazujeme jen poděkování, u kterých autor výslovně souhlasil se zveřejněním.</p>
        </div>
        <div className="publicThanksGrid">
          {publicThanks.map(item => <article key={item.id}>
            <strong aria-label={`Hodnocení ${item.rating} z 5`}>{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}</strong>
            <p>{item.comment}</p>
            <small>Člen DOBROKRUHU · {new Date(item.created_at).toLocaleDateString("cs-CZ")}</small>
          </article>)}
        </div>
      </section>}

      <section className="aboutSection" id="o-nas">
        <span className="eyebrow">NÁŠ SMYSL</span>
        <h2>O DOBROKRUHU</h2>
        <p>DOBROKRUH vznikl z jednoduché myšlenky: lidé si mohou navzájem pomáhat a i malá laskavost může někomu ulehčit život ❤️ Vytváříme prostor, kde lze nabídnout pomoc, požádat o ni a bezpečněji se domluvit.</p>
        <p>Jsme komunitní platforma, která propojuje lidi. Důvěru chceme získávat otevřeností, kontrolou příspěvků a respektem k soukromí.</p>
        <div className="aboutLinks"><a href="/pravidla">Pravidla komunity →</a><a href="/kontakt">Kontakt a pomoc →</a></div>
      </section>

      <section className="safety" id="bezpeci">
        <div><span className="eyebrow">DŮSTOJNOST A BEZPEČÍ</span><h2>Pomáhejme s respektem.</h2><p>Do veřejných příspěvků nepatří telefonní čísla, adresy, e-maily, rodná čísla ani citlivé zdravotní informace. Nesdílejte přihlašovací údaje ani neposílejte peníze neznámým lidem.</p></div>
        <div className="safetyIcon">✳</div>
      </section>

      <section className="trustSection" id="duvera">
        <div className="trustHeading">
          <span className="eyebrow">OTEVŘENĚ A FÉROVĚ</span>
          <h2>Proč věřit DOBROKRUHU?</h2>
          <p>Důvěra se nedá vynutit. Budujeme ji poctivým přístupem, jasnými pravidly a respektem ke každému člověku.</p>
        </div>
        <div className="trustGrid">
          <article><span>✓</span><h3>Rychlé zveřejnění a kontrola</h3><p>Nové nabídky a žádosti se zobrazí ihned, aby lidé nemuseli čekat. Komunita může podezřelé příspěvky nahlásit a správce je prověří.</p></article>
          <article><span>♡</span><h3>Respektujeme soukromí</h3><p>Veřejně nesdílejte telefon, přesnou adresu, hesla ani citlivé osobní údaje. Pro domluvu můžete využít zprávy na platformě.</p></article>
          <article><span>🤝</span><h3>Pomoc je dobrovolná</h3><p>Nikdo vás nesmí nutit k předání peněz, osobních údajů ani k setkání. Vždy se rozhodujte svobodně a s rozvahou.</p></article>
          <article><span>💜</span><h3>Bez falešných příběhů</h3><p>Nepředstíráme skutečná poděkování ani úspěšnou pomoc. Opravdové příběhy zveřejníme jen se souhlasem jejich autorů.</p></article>
        </div>
        <p className="trustNote"><strong>Důležité:</strong> DOBROKRUH propojuje lidi, ale nemůže zaručit totožnost ani jednání každého uživatele. Před předáním věcí, peněz nebo osobních údajů si vše bezpečně ověřte.</p>
      </section>

      <footer><div className="footerLinks"><a href="/pravidla">Pravidla komunity</a><a href="/kontakt">Kontakt</a><a href="#o-nas">O nás</a></div><a className="brand" href="#"><span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span></a><p>Protože nikdo by na své problémy neměl být sám. ❤️</p></footer>

      <button
        className="chatLauncher"
        type="button"
        onClick={() => setChatOpen(true)}
        aria-label="Otevřít chat"
        aria-expanded={chatOpen}
      >
        <span aria-hidden="true">♡</span>
        Chat
      </button>

      {chatOpen && (
        <aside className="chatWindow" aria-label="Chatovací asistent">
          <header className="chatHeader">
            <div>
              <strong>Chat DOBROKRUCH</strong>
              <small>Pomoc s formulací nabídky nebo žádosti</small>
            </div>
            <button type="button" onClick={() => setChatOpen(false)} aria-label="Zavřít chat">×</button>
          </header>
          <div className="chatMessages" aria-live="polite">
            {chatMessages.map((message, index) => (
              <div
                className={message.role === "user" ? "chatMessage chatUser" : "chatMessage chatAssistant"}
                key={`${message.role}-${index}`}
              >
                {message.content}
              </div>
            ))}
            {chatLoading && <div className="chatMessage chatAssistant">Píšu odpověď…</div>}
          </div>
          <form className="chatForm" onSubmit={sendChat}>
            <input
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              maxLength={400}
              placeholder="Napište zprávu…"
              aria-label="Zpráva pro chat"
              disabled={chatLoading}
            />
            <button type="submit" disabled={chatLoading || !chatInput.trim()} aria-label="Odeslat zprávu">→</button>
          </form>
        </aside>
      )}

      {authOpen && <div className="modalBackdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setAuthOpen(false); }}>
        <section className="modal authModal" role="dialog" aria-modal="true" aria-labelledby="authTitle">
          <button className="close" onClick={() => setAuthOpen(false)} aria-label="Zavřít">×</button>
          <span className="eyebrow">VÍTEJTE V DOBROKRUHU</span>
          <h2 id="authTitle">{settingNewPassword ? "Nastavit nové heslo" : resetMode ? "Obnova hesla" : authMode === "signup" ? "Vytvořit účet" : "Přihlášení"}</h2>
          <p className="formWarning">{settingNewPassword ? "Zvolte nové heslo, které budete používat při přihlašování." : resetMode ? "Zadejte e-mail, na který vám pošleme odkaz pro nastavení nového hesla." : authMode === "signup" ? "Stačí e-mail a heslo. Po registraci vám pošleme potvrzovací zprávu." : "Přihlaste se e-mailem a heslem."}</p>
          <form onSubmit={handleAuth}>
            {!settingNewPassword && <label>E-mail<input type="email" required autoComplete="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="vas@email.cz"/></label>}
            {!resetMode && <label>{settingNewPassword ? "Nové heslo" : "Heslo"}<input type="password" required minLength={authMode === "signup" || settingNewPassword ? 8 : undefined} autoComplete={authMode === "signup" || settingNewPassword ? "new-password" : "current-password"} value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder={authMode === "signup" || settingNewPassword ? "Alespoň 8 znaků" : "Vaše heslo"}/></label>}
            {!settingNewPassword && !resetMode && authMode === "signin" && <label className="authRemember"><input type="checkbox" checked={rememberSession} onChange={e => setRememberSessionChoice(e.target.checked)}/> <span>Zůstat přihlášený</span><small>{rememberSession ? "Přihlášení zůstane uložené i po zavření prohlížeče." : "Po zavření Safari se odhlásíte."}</small></label>}
            <button className="primaryButton submit" type="submit" disabled={authBusy}>{authBusy ? "Chvilku strpení…" : settingNewPassword ? "Uložit nové heslo" : resetMode ? "Poslat odkaz e-mailem" : authMode === "signup" ? "Vytvořit účet" : "Přihlásit se"}</button>
          </form>
          {authNotice && <p className="authNotice" role="status">{authNotice}</p>}
          {settingNewPassword ? null : resetMode ? <p className="authSwitch"><button type="button" onClick={() => { setResetMode(false); setAuthNotice(""); }}>Zpět na přihlášení</button></p> : <>
            {authMode === "signin" && <p className="authSwitch"><button type="button" onClick={() => { setResetMode(true); setAuthNotice(""); }}>Zapomněli jste heslo?</button></p>}
            <p className="authSwitch">{authMode === "signup" ? "Už máte účet?" : "Ještě nemáte účet?"} <button type="button" onClick={() => { setAuthMode(authMode === "signup" ? "signin" : "signup"); setAuthNotice(""); setAuthPassword(""); }}>{authMode === "signup" ? "Přihlásit se" : "Vytvořit účet"}</button></p>
          </>}
        </section>
      </div>}

      {showForm && <div className="modalBackdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="formTitle">
          <button className="close" onClick={() => setShowForm(false)} aria-label="Zavřít">×</button>
          <span className="eyebrow">KAŽDÁ POMOC SE POČÍTÁ</span><h2 id="formTitle">Přidat příspěvek</h2>
          <p className="formWarning">Příspěvek se zveřejní ihned. Nepište osobní nebo citlivé údaje.</p>
          <form onSubmit={addPost}>
            <label>Co chcete udělat?<select value={type} onChange={e => setType(e.target.value as HelpPost["type"])}><option value="offer">Nabídka pomoci</option><option value="request">Žádost o pomoc</option></select></label>
            <label>Kategorie<select value={category === "Všechny kategorie" ? "Společnost a doprovod" : category} onChange={e => setCategory(e.target.value)}>{categories.slice(1).map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Nadpis<input required maxLength={90} value={title} onChange={e => setTitle(e.target.value)} placeholder="Stručně popište, o co jde"/></label>
            <label>Popis<textarea required maxLength={500} value={description} onChange={e => setDescription(e.target.value)} placeholder="Popište nabídku nebo pomoc, kterou hledáte."/></label>
            <label>Oblast (nepovinné)<input maxLength={80} value={area} onChange={e => setArea(e.target.value)} placeholder="Např. město, okolí nebo online"/></label>
            <button className="primaryButton submit" type="submit">Zveřejnit příspěvek</button>
          </form>
        </section>
      </div>}
    </main>
  );
}
