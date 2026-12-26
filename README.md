# DOBROTEĎ SVĚTU

„Protože nikdo by na své problémy neměl být sám. ❤️“

Nový, čistý základ webové platformy vzájemné pomoci. Projekt je připravený jako vývojový prototyp v Next.js + TypeScript.

## Co je v této první verzi
- responzivní úvodní stránka v češtině
- přehled ukázkových nabídek a žádostí
- filtrování podle kategorie a typu
- formulář pro vytvoření nabídky nebo žádosti (zatím pouze lokální ukázka)
- základní pravidla bezpečnosti a důstojnosti

## Důležité
Toto je **prototyp**, nikoli hotová veřejná služba. Data se zatím neukládají do databáze, není zapojené přihlašování ani soukromé zprávy a obsah není moderován. Nezadávejte skutečné osobní ani citlivé údaje. Aplikaci zatím nezveřejňujte.

Projekt nevyžaduje placené API ani placenou AI službu. Hosting a databázi vybereme až po ověření aktuálních bezplatných limitů a s vaším souhlasem.

## Spuštění
Vyžaduje Node.js 20.9 nebo novější.

```bash
npm install
npm run dev
```

## Chat GPT

Chat je dostupný jako plovoucí chatové okénko a jeho požadavky jsou zpracované přes serverovou API routu `/api/chat`.

1. Zkopírujte `.env.example` jako `.env.local`.
2. Nastavte `OPENAI_API_KEY` na svůj tajný API klíč.
3. Volitelně nastavte `OPENAI_CHAT_MODEL`.

API klíč nikdy nevkládejte do `NEXT_PUBLIC_*` proměnné ani do zdrojového kódu. Pokud klíč nebyl nastaven, aplikace bezpečně zobrazí, že je chat nedostupný.

Poté otevřete http://localhost:3000.

## Další vývoj
1. Otestovat vzhled a použitelnost prototypu.
2. Doplnit databázi a bezpečnostní pravidla (RLS).
3. Doplnit registraci, přihlášení a správu účtu.
4. Doplnit soukromé zprávy, hlášení a lidskou moderaci.
5. Připravit právní a provozní dokumenty.
6. Teprve po výslovném souhlasu řešit zveřejnění.
