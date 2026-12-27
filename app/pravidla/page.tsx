import Link from "next/link";

export default function RulesPage() {
  return <main className="infoPage">
    <header className="profileHeader"><Link className="brand" href="/"><span className="brandMark">♥</span><span>DOBRO<b>KRUCH</b></span></Link><Link className="accountButton" href="/">← Zpět na hlavní stránku</Link></header>
    <article className="infoContent"><span className="eyebrow">BEZPEČNÁ KOMUNITA</span><h1>Pravidla DOBROKRUHU</h1>
      <p className="infoLead">Chceme, aby se každý mohl zapojit s respektem a bez obav. Používáním platformy souhlasíte s těmito základními pravidly.</p>
      <h2>1. Jednejte s respektem</h2><p>Žádné urážky, vyhrožování, diskriminace, obtěžování ani nátlak. Respektujte důstojnost a hranice ostatních.</p>
      <h2>2. Pište pravdivě</h2><p>Vkládejte pouze pravdivé a aktuální nabídky a žádosti. Nevydávejte cizí příběhy, fotografie ani poděkování za vlastní.</p>
      <h2>3. Chraňte své soukromí</h2><p>Do veřejných příspěvků nevkládejte telefonní čísla, přesné adresy, e-maily, rodná čísla, hesla ani citlivé zdravotní informace. Neposílejte nikomu přihlašovací údaje.</p>
      <h2>4. Buďte opatrní při předávání pomoci</h2><p>Před setkáním nebo předáním věcí si domluvte bezpečné podmínky. Neposílejte peníze neznámým lidem a ověřujte si každou naléhavou žádost. Nikdo vás nesmí nutit k platbě ani k osobní schůzce.</p>
      <h2>5. Zákaz zneužití</h2><p>Platforma nesmí sloužit k podvodům, reklamnímu spamu, prodeji nelegálního zboží, vydírání ani k získávání cizích osobních údajů.</p>
      <h2>6. Kontrola a nahlášení</h2><p>Nové příspěvky procházejí kontrolou správce. Podezřelý nebo nevhodný příspěvek můžete nahlásit přímo na jeho kartě. Správce může obsah skrýt, zamítnout nebo odstranit.</p>
      <h2>7. Co DOBROKRUH zajišťuje</h2><p>DOBROKRUH propojuje lidi, kteří chtějí nabídnout nebo přijmout pomoc. Není zárukou totožnosti, důvěryhodnosti ani jednání uživatelů a nezaručuje poskytnutí pomoci. Rozhodnutí o zapojení je vždy dobrovolné.</p>
      <p className="infoFoot">Pokud jste v bezprostředním nebezpečí, volejte tísňovou linku 112.</p>
    </article>
  </main>;
}