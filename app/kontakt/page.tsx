import Link from "next/link";

export default function ContactPage() {
  return <main className="infoPage">
    <header className="profileHeader"><Link className="brand" href="/"><span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span></Link><Link className="accountButton" href="/">← Zpět na hlavní stránku</Link></header>
    <article className="infoContent"><span className="eyebrow">JSME TU PRO VÁS</span><h1>Kontakt a pomoc</h1>
      <p className="infoLead">Máte dotaz, narazili jste na problém nebo potřebujete upozornit na nevhodný obsah? Jsme tu pro vás.</p>
      <h2>E-mail</h2>
      <p>Kontaktujte nás přímo na této adrese:</p>
      <p style={{ fontSize: "1.2rem", fontWeight: 700, margin: "12px 0 28px" }}><a href="mailto:dobrokruh@seznam.cz">dobrokruh@seznam.cz</a></p>
      <h2>Facebook</h2>
      <p>Sledujte DOBROKRUH také na Facebooku:</p>
      <p style={{ margin: "12px 0 28px" }}><a href="https://www.facebook.com/share/1Bh4anGQko/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer">Facebook stránka DOBROKRUH – otevřít</a></p>
      <h2>Nahlášení příspěvku</h2><p>Podezřelý nebo nevhodný příspěvek nahlaste tlačítkem „Nahlásit příspěvek“ přímo u jeho karty. Hlášení uvidí správce a nebude veřejné.</p>
      <h2>Bezpečnost</h2><p>Nikdy nám neposílejte heslo, ověřovací kód ani jiné přihlašovací údaje. DOBROKRUH po vás tyto údaje nebude chtít.</p>
      <Link className="primaryButton infoButton" href="/pravidla">Přečíst pravidla komunity</Link>
    </article>
  </main>;
}
