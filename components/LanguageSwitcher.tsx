"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window { google?: any; googleTranslateElementInit?: () => void }
}

export default function LanguageSwitcher() {
  const [language, setLanguage] = useState("cs");

  useEffect(() => {
    const saved = document.cookie.match(/(?:^|; )googtrans=\/[^/]+\/([^;]+)/)?.[1];
    if (saved) setLanguage(saved);
    const init = () => {
      if (!window.google?.translate?.TranslateElement) return;
      new window.google.translate.TranslateElement(
        { pageLanguage: "cs", includedLanguages: "cs,en,de,pl,sk,uk,fr,es,it,pt,ar,ru,vi,zh-CN", autoDisplay: false },
        "google_translate_element"
      );
    };
    window.googleTranslateElementInit = init;
    if (!document.querySelector('script[data-google-translate]')) {
      const script = document.createElement("script");
      script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      script.dataset.googleTranslate = "true";
      document.head.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) init();
    return () => { window.googleTranslateElementInit = undefined; };
  }, []);

  function changeLanguage(next: string) {
    setLanguage(next);
    const host = location.hostname;
    const value = next === "cs" ? "/cs/cs" : "/cs/" + next;
    document.cookie = "googtrans=" + value + ";path=/;max-age=31536000;SameSite=Lax";
    document.cookie = "googtrans=" + value + ";path=/;domain=" + host + ";max-age=31536000;SameSite=Lax";
    const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (combo) {
      combo.value = next;
      combo.dispatchEvent(new Event("change"));
    } else {
      location.reload();
    }
  }

  return (
    <div className="siteLanguageSwitcher" aria-label="Výběr jazyka">
      <span aria-hidden="true">🌐</span>
      <select value={language} onChange={(event) => changeLanguage(event.target.value)} aria-label="Změnit jazyk stránky">
        <option value="cs">Čeština</option>
        <option value="en">English</option>
        <option value="de">Deutsch</option>
        <option value="pl">Polski</option>
        <option value="sk">Slovenčina</option>
        <option value="uk">Українська</option>
        <option value="fr">Français</option>
        <option value="es">Español</option>
        <option value="it">Italiano</option>
        <option value="pt">Português</option>
        <option value="ar">العربية</option>
        <option value="ru">Русский</option>
        <option value="vi">Tiếng Việt</option>
        <option value="zh-CN">中文</option>
      </select>
      <div id="google_translate_element" className="googleTranslateHidden" />
    </div>
  );
}
