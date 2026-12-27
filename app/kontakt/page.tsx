import Link from "next/link";

export default function ContactPage() {
  return <main className="infoPage">
    <header className="profileHeader"><Link className="brand" href="/"><span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span></Link><Link className="accountButton" href="/">← Zpět na hlavní stránku</Link></header>
    <article className="infoContent"><span className="eyebrow">JSME TU PRO VÁS</span><h1>Kontakt a pomoc</h1>
      <p className="infoLead">Máte dotaz, narazili jste na problém nebo potřebujete upozornit na nevhodný obsah? Chceme o tom vědět.</p>
      <h2>Nahlášení příspěvku</h2><p>Podezřelý nebo nevhodný příspěvek nahlaste tlačítkem „Nahlásit příspěvek“ přímo u jeho karty. Hlášení uvidí správce a nebude veřejné.</p>
      <h2>Technický problém nebo dotaz</h2><p>Veřejnou kontaktní e-mailovou adresu zatím na webu neuvádíme, abychom nezveřejňovali neověřený kontakt. Tuto stránku doplníme, jakmile bude určen oficiální kontaktní kanál projektu.</p>
      <h2>Bezpečnost</h2><p>Nikdy nám neposílejte heslo, ověřovací kód ani jiné přihlašovací údaje. DOBROKRUH po vás tyto údaje nebude chtít.</p>
      <Link className="primaryButton infoButton" href="/pravidla">Přečíst pravidla komunity</Link>
    </article>
  </main>;
}