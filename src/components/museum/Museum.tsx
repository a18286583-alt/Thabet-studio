import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";

import {
  defaultPortfolioData,
  scene,
  type PortfolioData,
  type PortfolioProject,
  type SocialLinkItem,
} from "@/lib/museum/content";
import type { MuseumApi, MuseumExhibitInput, MuseumPlan } from "@/lib/museum/engine";
import {
  getStudioStrings,
  localizePortfolioData,
  type BlogArticle,
  type StudioLang,
  type StudioTheme,
} from "@/lib/museum/i18n";
import {
  downloadPortfolioCv,
  loadPortfolioData,
  resetPortfolioData,
  savePortfolioData,
} from "@/lib/museum/portfolio-store";
import type { BrandWallIdentity } from "@/lib/studio/textures";

import { AdminPanel, type AdminTab } from "./AdminPanel";
import { ContactForm } from "./ContactForm";
import { SocialIcon } from "./SocialIcons";
import { TaMonogram } from "./TaMonogram";

type Sheet =
  "menu" | "works" | "about" | "skills" | "services" | "blog" | "socials" | "contact" | "admin";

type StudioApi = MuseumApi & {
  updateIdentity?: (id: BrandWallIdentity) => void;
  setTheme?: (theme: StudioTheme) => void;
  setLang?: (lang: StudioLang) => void;
};

const ALL_SHEETS: string[] = [
  "menu",
  "works",
  "about",
  "skills",
  "services",
  "blog",
  "socials",
  "contact",
  "admin",
];

const SECTION_STOP_SHEETS: Record<number, Sheet> = {
  6: "about",
  7: "skills",
  8: "services",
  9: "socials",
  10: "contact",
};

const LANG_KEY = "thabet_alsohipy_lang_v1";
const THEME_KEY = "thabet_alsohipy_theme_v2";

const EASE_OUT = "cubic-bezier(.22,1,.36,1)";
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function setHash(hash: string, push = false) {
  try {
    const state: Record<string, unknown> =
      history.state && typeof history.state === "object" ? history.state : {};
    const url = hash ? `#${hash}` : location.pathname + location.search;
    const depth = typeof state["muDepth"] === "number" ? state["muDepth"] : 0;
    if (push) history.pushState({ ...state, muDepth: depth + 1 }, "", url);
    else history.replaceState({ ...state }, "", url);
  } catch {
    /* history can be unavailable in embedded previews */
  }
}

function normalizeSocialHref(item: SocialLinkItem): string {
  const raw = item.url.trim();
  if (!raw) return "";
  if (item.platform === "email") {
    return raw.startsWith("mailto:") ? raw : `mailto:${raw}`;
  }
  if (item.platform === "whatsapp" && !/^https?:\/\//i.test(raw)) {
    const digits = raw.replace(/[^\d]/g, "");
    return digits ? `https://wa.me/${digits}` : "";
  }
  if (/^(https?:\/\/|mailto:|tel:)/i.test(raw)) return raw;
  return `https://${raw}`;
}

function normalizeWhatsappHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

function buildExhibits(data: PortfolioData, lang: StudioLang): MuseumExhibitInput[] {
  const t = getStudioStrings(lang);
  const projectStops: MuseumExhibitInput[] = data.projects.slice(0, 6).map((p, idx) => ({
    id: p.id,
    image: p.image,
    title: p.title,
    discipline: p.category,
    year: p.year,
    plate: {
      kicker: `${String(idx + 1).padStart(2, "0")} · ${p.category}`,
      heading: p.title,
      subtitle: p.plateSubtitle || `${p.role} · ${p.year}`,
      lines: p.technologies.slice(0, 5),
      variant: "project",
    },
  }));

  const aboutStop: MuseumExhibitInput = {
    id: "about",
    image: data.identity.portraitImage,
    title: t.stopTitles.about,
    discipline: t.stopTitles.aboutDiscipline,
    year: "",
    plate: {
      kicker: t.sections.aboutKicker,
      heading: data.identity.name,
      subtitle: data.identity.studioLabel,
      lines: data.about.experience.slice(0, 3).map((e) => `${e.period} — ${e.role}`),
      variant: "project",
    },
  };

  const skillsStop: MuseumExhibitInput = {
    id: "skills",
    image: "",
    title: t.stopTitles.skills,
    discipline: t.stopTitles.skillsDiscipline,
    year: "",
    plate: {
      kicker: t.sections.skillsKicker,
      heading: t.sections.skillsTitle,
      subtitle: t.sections.skillsLead,
      lines: data.skills.map((s) => s.title),
      variant: "skills",
    },
  };

  const servicesStop: MuseumExhibitInput = {
    id: "services",
    image: "",
    title: t.stopTitles.services,
    discipline: t.stopTitles.servicesDiscipline,
    year: "",
    plate: {
      kicker: t.sections.servicesKicker,
      heading: t.sections.servicesTitle,
      subtitle: t.sections.servicesLead,
      lines: data.services.map((s) => s.title),
      variant: "skills",
    },
  };

  const socialsStop: MuseumExhibitInput = {
    id: "socials",
    image: "",
    title: t.stopTitles.socials,
    discipline: t.stopTitles.socialsDiscipline,
    year: "",
    plate: {
      kicker: t.sections.socialsKicker,
      heading: t.sections.socialsTitle,
      subtitle: data.identity.name,
      lines: ["GitHub · Discord · LinkedIn", "Instagram · Facebook · WhatsApp", "+967 7820446"],
      variant: "socials",
    },
  };

  const contactStop: MuseumExhibitInput = {
    id: "contact",
    image: "",
    title: t.stopTitles.contact,
    discipline: t.stopTitles.contactDiscipline,
    year: "",
    plate: {
      kicker: t.sections.contactKicker,
      heading: data.identity.name,
      subtitle: data.identity.availability,
      lines: [
        data.contact.responseNote,
        data.identity.whatsapp || data.identity.email || t.sections.inquiryTitle,
      ],
      variant: "contact",
    },
  };

  return [...projectStops, aboutStop, skillsStop, servicesStop, socialsStop, contactStop];
}

const Arrow = () => (
  <svg className="mu-dir-arrow" viewBox="0 0 20 20" aria-hidden="true">
    <path
      d="M4 10h11M10.5 5.5 15 10l-4.5 4.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    />
  </svg>
);

const ExternalArrow = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true">
    <path d="M5 13 13 5M7 5h6v6" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

function SideDockIcon({ id }: { id: Sheet }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      {id === "works" && (
        <>
          <rect
            x="3"
            y="3"
            width="6"
            height="6"
            rx="1.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <rect
            x="11"
            y="3"
            width="6"
            height="6"
            rx="1.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <rect
            x="3"
            y="11"
            width="14"
            height="6"
            rx="1.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </>
      )}
      {id === "about" && (
        <>
          <circle cx="10" cy="6.6" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M4.2 16.5c1.1-3 3.2-4.4 5.8-4.4s4.7 1.4 5.8 4.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      )}
      {id === "skills" && (
        <>
          <path
            d="M10 3.5 16.5 7 10 10.5 3.5 7 10 3.5Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M3.5 11.2 10 14.7l6.5-3.5M3.5 14.5 10 18l6.5-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {id === "services" && (
        <>
          <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 3.5v13M3.5 10h13" fill="none" stroke="currentColor" strokeWidth="1.25" />
        </>
      )}
      {id === "blog" && (
        <>
          <rect
            x="3.5"
            y="3.5"
            width="13"
            height="13"
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M6.8 7.6h6.4M6.8 10.4h6.4M6.8 13.2h4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      )}
      {id === "contact" && (
        <>
          <rect
            x="3"
            y="4.5"
            width="14"
            height="11"
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M3.8 5.8 10 10.6l6.2-4.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

function ThemeIcon({ theme }: { theme: StudioTheme }) {
  return theme === "light" ? (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M15.6 12.6A6.4 6.4 0 0 1 7.4 4.4a6.5 6.5 0 1 0 8.2 8.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 2.6v2M10 15.4v2M2.6 10h2M15.4 10h2M4.8 4.8l1.4 1.4M13.8 13.8l1.4 1.4M15.2 4.8l-1.4 1.4M6.2 13.8l-1.4 1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ResilientImage({
  src,
  alt,
  fallbackTitle,
  fallbackMeta,
  loading = "lazy",
  className = "",
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  fallbackMeta?: string;
  loading?: "lazy" | "eager";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className={`mu-img-plate ${className}`}>
        <span className="mu-img-plate-title">{fallbackTitle}</span>
        {fallbackMeta && <small>{fallbackMeta}</small>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

export function Museum() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const apiRef = useRef<StudioApi | null>(null);
  const arrowRef = useRef<SVGGElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  const [lang, setLang] = useState<StudioLang>("ar");
  const [theme, setTheme] = useState<StudioTheme>("dark");
  const [rawPortfolio, setRawPortfolio] = useState<PortfolioData>(defaultPortfolioData);
  const [hydrated, setHydrated] = useState(false);

  const [active, setActive] = useState(-1); // -1 welcome atrium, -2 walking, >=0 stop
  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState(0);
  const [focused, setFocused] = useState(-1); // 0..5 for project detail
  const [focusedStop, setFocusedStop] = useState(-1);
  const [activeArticle, setActiveArticle] = useState<BlogArticle | null>(null);
  const [plan, setPlan] = useState<MuseumPlan | null>(null);
  const [fallback, setFallback] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [adminTab, setAdminTab] = useState<AdminTab>("identity");
  const [zenMode, setZenMode] = useState(false);
  const mountTimeRef = useRef<number>(typeof performance !== "undefined" ? performance.now() : 0);
  const readyTimerRef = useRef<number>(0);

  const t = useMemo(() => getStudioStrings(lang), [lang]);
  const portfolio = useMemo(() => localizePortfolioData(rawPortfolio, lang), [rawPortfolio, lang]);

  const portfolioRef = useRef(portfolio);
  portfolioRef.current = portfolio;
  const langRef = useRef(lang);
  langRef.current = lang;
  const focusedRef = useRef(-1);
  focusedRef.current = focused;
  const focusedStopRef = useRef(-1);
  focusedStopRef.current = focusedStop;
  const sheetState = useRef<Sheet | null>(null);
  sheetState.current = sheet;
  const closing = useRef(false);
  const queued = useRef<(() => void) | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  const enterQueued = useRef(false);
  const scrolledRef = useRef(false);
  const actions = useRef<{
    openWork?: (index: number, trigger?: HTMLElement | null, fromHash?: boolean) => void;
    openExhibit?: (index: number, trigger?: HTMLElement | null, fromHash?: boolean) => void;
    openSheet?: (name: Sheet) => void;
    close?: (fromHistory?: boolean) => void;
  }>({});

  const exhibits = useMemo(() => buildExhibits(portfolio, lang), [portfolio, lang]);

  const navPages: [Sheet, string][] = useMemo(
    () => [
      ["works", t.nav.works],
      ["about", t.nav.about],
      ["skills", t.nav.skills],
      ["services", t.nav.services],
    ],
    [t],
  );

  const sideDirectoryItems: [Sheet, string][] = useMemo(
    () => [
      ["works", t.nav.works],
      ["about", t.nav.about],
      ["skills", t.nav.skills],
      ["services", t.nav.services],
      ["blog", t.nav.blog],
      ["contact", t.nav.contact],
    ],
    [t],
  );

  // Hydrate persisted portfolio + language + theme preferences (defaults: Arabic RTL + Light Luxury)
  useEffect(() => {
    setRawPortfolio(loadPortfolioData());
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "ar" || savedLang === "en") setLang(savedLang);
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    } catch {
      /* ignore storage errors */
    }
    setHydrated(true);
  }, []);

  // Sync HTML dir, lang, Midnight Bronze (.dark) / Light Stone (.light-mode), and live 3D engine
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light-mode", theme === "light");
    try {
      if (hydrated) {
        localStorage.setItem(LANG_KEY, lang);
        localStorage.setItem(THEME_KEY, theme);
      }
    } catch {
      /* ignore storage errors */
    }
    apiRef.current?.setTheme?.(theme);
    apiRef.current?.setLang?.(lang);
  }, [lang, theme, hydrated]);

  useEffect(() => {
    if (!hydrated || !apiRef.current) return;
    apiRef.current.updateExhibits(exhibits, portfolio.halls, portfolio.identity.closingStatement);
    apiRef.current.updateIdentity?.({
      name: portfolio.identity.name,
      studioLabel: portfolio.identity.studioLabel,
      brandStatement: portfolio.identity.brandStatement,
      headline: portfolio.identity.headline,
      monogram: portfolio.identity.monogram,
    });
  }, [exhibits, hydrated, portfolio.halls, portfolio.identity]);

  useEffect(() => {
    const safetyTimer = window.setTimeout(() => setLoaded(true), 7500);
    return () => {
      window.clearTimeout(safetyTimer);
      window.clearTimeout(readyTimerRef.current);
    };
  }, []);

  const dismissLoader = useCallback(() => {
    if (!sceneReady || loaded) return;
    window.clearTimeout(readyTimerRef.current);
    setLoaded(true);
  }, [sceneReady, loaded]);

  const handlePortfolioChange = useCallback((next: PortfolioData) => {
    setRawPortfolio(next);
    savePortfolioData(next);
  }, []);

  const handlePortfolioReset = useCallback(() => {
    const fresh = resetPortfolioData();
    setRawPortfolio(fresh);
  }, []);

  const scrollTop = () => {
    if (sheetRef.current) sheetRef.current.scrollTop = 0;
  };

  function applyDrawerInset(api: StudioApi | null) {
    if (!api) return;
    const width = drawerRef.current?.offsetWidth || Math.max(innerWidth * 0.5, 480);
    const share = innerWidth <= 809 ? 0 : width / innerWidth;
    api.setInset(share > 0.9 ? 0 : share);
  }

  function openSheet(name: Sheet, event?: ReactMouseEvent<HTMLElement>, tabForAdmin?: AdminTab) {
    if (closing.current) {
      queued.current = () => openSheet(name, undefined, tabForAdmin);
      return;
    }
    if (name === "admin" && tabForAdmin) setAdminTab(tabForAdmin);
    if (name !== "blog") setActiveArticle(null);
    if (sheetState.current === name && focusedRef.current < 0) return;

    const fresh = !sheetState.current && focusedRef.current < 0;
    if (fresh) returnFocus.current = event?.currentTarget ?? null;
    if (focusedStopRef.current >= 0) {
      setFocused(-1);
      setFocusedStop(-1);
      void apiRef.current?.release();
    }
    setSheet(name);
    setHash(name, fresh);
    scrollTop();
  }

  function closeSheet(fromHistory?: boolean) {
    if ((!sheetState.current && focusedRef.current < 0) || closing.current) return;
    closing.current = true;
    if (fromHistory !== true) {
      const depth = (history.state as { muDepth?: number } | null)?.muDepth || 0;
      if (depth > 0) history.go(-depth);
      else setHash("");
    }
    const api = apiRef.current;
    api?.setInset(0);
    if (focusedStopRef.current >= 0) void api?.release();

    const finish = () => {
      closing.current = false;
      setSheet(null);
      setFocused(-1);
      setFocusedStop(-1);
      setActiveArticle(null);
      const el = returnFocus.current;
      returnFocus.current = null;
      if (el?.isConnected) el.focus({ preventScroll: true });
      const next = queued.current;
      queued.current = null;
      if (next) setTimeout(next, 0);
    };

    const drawer = drawerRef.current;
    const exitTx = langRef.current === "ar" ? "translateX(-100%)" : "translateX(100%)";
    if (drawer && !reducedMotion()) {
      drawer
        .animate([{ transform: "none" }, { transform: exitTx }], {
          duration: 480,
          easing: "cubic-bezier(.6,0,.2,1)",
          fill: "forwards",
        })
        .finished.then(finish, finish);
    } else {
      finish();
    }
  }

  function openWork(index: number, trigger?: HTMLElement | null, fromHash = false) {
    const work = portfolioRef.current.projects[index];
    if (!work) return;
    if (closing.current) {
      queued.current = () => openWork(index, trigger, fromHash);
      return;
    }
    if (focusedRef.current < 0 && !sheetState.current) returnFocus.current = trigger ?? null;
    if (!fromHash) {
      setHash(
        `work/${work.slug}`,
        focusedRef.current < 0 && (!sheetState.current || sheetState.current === "works"),
      );
    }
    setSheet(null);
    if (index < 6) setCurrent(index);
    setFocused(index);
    scrollTop();
    const api = apiRef.current;
    if (index < 6) {
      setFocusedStop(index);
      if (api) {
        applyDrawerInset(api);
        void api.focus(index);
      }
    } else {
      const hadStop = focusedStopRef.current >= 0;
      setFocusedStop(-1);
      if (api) {
        applyDrawerInset(api);
        if (hadStop) void api.release();
      }
    }
  }

  function openExhibit(index: number, trigger?: HTMLElement | null, fromHash = false) {
    const projectScreenCount = Math.min(6, portfolioRef.current.projects.length);
    if (index >= 0 && index < projectScreenCount) {
      openWork(index, trigger, fromHash);
      return;
    }
    const sectionSheet = SECTION_STOP_SHEETS[index];
    if (!sectionSheet) return;
    if (closing.current) {
      queued.current = () => openExhibit(index, trigger, fromHash);
      return;
    }
    const fresh = !sheetState.current && focusedRef.current < 0;
    if (fresh) returnFocus.current = trigger ?? null;
    setFocused(-1);
    setFocusedStop(index);
    setCurrent(index);
    setSheet(sectionSheet);
    if (!fromHash) setHash(sectionSheet, fresh);
    scrollTop();
    const api = apiRef.current;
    if (api) {
      applyDrawerInset(api);
      void api.focus(index);
    }
  }

  function stepProject(dir: number) {
    const count = portfolioRef.current.projects.length;
    const now = focusedRef.current;
    if (now < 0 || closing.current || !count) return;
    openWork((now + dir + count) % count);
  }

  function goHome() {
    if (sheetState.current || focusedRef.current >= 0) closeSheet();
    else apiRef.current?.goToStart();
  }

  actions.current = {
    openWork,
    openExhibit,
    openSheet: (name: Sheet) => openSheet(name),
    close: closeSheet,
  };

  const open = !!sheet || focused >= 0;

  useIsoLayoutEffect(() => {
    if (open && !wasOpen.current) {
      const drawer = drawerRef.current;
      const enterTx = langRef.current === "ar" ? "translateX(-100%)" : "translateX(100%)";
      if (drawer && !reducedMotion()) {
        drawer.animate([{ transform: enterTx }, { transform: "none" }], {
          duration: 620,
          easing: EASE_OUT,
        });
      }
      sheetRef.current?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (closing.current) return;
      const share = (drawerRef.current?.offsetWidth || 0) / (canvasRef.current?.clientWidth || 1);
      apiRef.current?.setInset(share > 0.9 ? 0 : share);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open]);

  useEffect(() => {
    const sync = () => {
      const hash = location.hash.slice(1);
      if (hash && closing.current) {
        queued.current = sync;
        return;
      }
      const leaveWork = () => {
        if (focusedStopRef.current >= 0) {
          setFocused(-1);
          setFocusedStop(-1);
          void apiRef.current?.release();
        }
      };
      if (ALL_SHEETS.includes(hash)) {
        leaveWork();
        setSheet(hash as Sheet);
      } else if (hash.startsWith("work/")) {
        const index = portfolioRef.current.projects.findIndex((p) => p.slug === hash.slice(5));
        if (index >= 0 && apiRef.current) actions.current.openWork?.(index, null, true);
      } else if (!hash && (focusedRef.current >= 0 || sheetState.current)) {
        actions.current.close?.(true);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  useIsoLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const place = () => {
      const item = header.querySelector<HTMLElement>(".mu-nav-links [aria-current]");
      const mark = header.querySelector<HTMLElement>(".mu-nav-mark");
      if (mark) {
        if (item) {
          mark.style.opacity = "1";
          mark.style.width = `${item.offsetWidth}px`;
          mark.style.transform = `translateX(${item.offsetLeft}px)`;
        } else {
          mark.style.opacity = "0";
          mark.style.width = "0px";
        }
      }
    };
    place();
    window.addEventListener("resize", place);
    void document.fonts?.ready?.then(place);
    return () => window.removeEventListener("resize", place);
  }, [sheet, focused, lang]);

  // Boot the Three.js Light Luxury Creative Technology Studio engine
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let initialLang: StudioLang = "ar";
    let initialTheme: StudioTheme = "dark";
    try {
      const sl = localStorage.getItem(LANG_KEY);
      if (sl === "ar" || sl === "en") initialLang = sl;
      const st = localStorage.getItem(THEME_KEY);
      if (st === "light" || st === "dark") initialTheme = st;
    } catch {
      /* ignore */
    }

    const initialData = localizePortfolioData(loadPortfolioData(), initialLang);
    const initialExhibits = buildExhibits(initialData, initialLang);
    const styles = getComputedStyle(stage);
    const displayFont =
      styles.getPropertyValue("--font-display").trim() ||
      "IBM Plex Sans Arabic, Outfit, sans-serif";
    const bodyFont = styles.fontFamily || "IBM Plex Sans Arabic, Outfit, sans-serif";

    let cancelled = false;
    let hashTimer = 0;
    let cleanupListeners: (() => void) | null = null;
    let mountedApi: StudioApi | null = null;

    void import("@/lib/studio/engine").then(({ createStudioEngine }) => {
      if (cancelled) return;

      const api = createStudioEngine(canvas, {
        exhibits: initialExhibits,
        ...scene,
        rooms: initialData.halls,
        closing: initialData.identity.closingStatement,
        displayFont,
        bodyFont,
        initialTheme,
        initialLang,
        identity: {
          name: initialData.identity.name,
          studioLabel: initialData.identity.studioLabel,
          brandStatement: initialData.identity.brandStatement,
          headline: initialData.identity.headline,
          monogram: initialData.identity.monogram,
        },
        onReady: () => {
          setSceneReady(true);
          const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
          const elapsed = performance.now() - mountTimeRef.current;
          const minShowcaseMs = prefersReduced ? 350 : 3200;
          const waitMs = Math.max(0, minShowcaseMs - elapsed);
          if (waitMs <= 16) {
            setLoaded(true);
          } else {
            readyTimerRef.current = window.setTimeout(() => setLoaded(true), waitMs);
          }
        },
        onBrandAction: () => {
          apiRef.current?.goTo(0);
        },
        onKioskSelect: (sheetId) => {
          if (ALL_SHEETS.includes(sheetId)) {
            actions.current.openSheet?.(sheetId as Sheet);
          }
        },
        onActive: (index) => {
          setActive(index);
          if (index >= 0) setCurrent(index);
        },
        onMove: (progress, x, z, yaw) => {
          if (trackRef.current) trackRef.current.style.transform = `scaleX(${progress})`;
          const nextScrolled = progress > 0.025;
          if (nextScrolled !== scrolledRef.current) {
            scrolledRef.current = nextScrolled;
            setScrolled(nextScrolled);
          }
          arrowRef.current?.setAttribute(
            "transform",
            `translate(${(12.5 - z).toFixed(2)} ${(x + 8.5).toFixed(2)}) rotate(${((yaw * 180) / Math.PI).toFixed(1)})`,
          );
        },
      }) as StudioApi | null;

      if (!api) {
        setFallback(true);
        return;
      }
      mountedApi = api;
      apiRef.current = api;
      setPlan(api.plan());
      if (enterQueued.current) {
        enterQueued.current = false;
        api.goTo(0);
      }
      if (location.hash.startsWith("#work/")) {
        const index = initialData.projects.findIndex((p) => p.slug === location.hash.slice(6));
        if (index >= 0) {
          hashTimer = window.setTimeout(() => actions.current.openWork?.(index, null, true), 320);
        }
      }

      const busy = () => focusedRef.current >= 0 || !!sheetState.current;
      // Silky, fluid architectural scroll pacing harmonized across mouse wheel & trackpad
      const STEP = 0.0046;

      let lastSize = 0;
      let lastTime = 0;
      let lastSign = 0;
      let falling = 0;
      let coasting = false;
      const isCoasting = (delta: number) => {
        const size = Math.abs(delta);
        const now = performance.now();
        const sign = Math.sign(delta);
        if (now - lastTime > 140 || sign !== lastSign || size > lastSize * 1.1 + 1) {
          falling = 0;
          coasting = false;
        } else if (size < lastSize && ++falling >= 6) coasting = true;
        lastSize = size;
        lastTime = now;
        lastSign = sign;
        return coasting;
      };

      const onWheel = (e: WheelEvent) => {
        if (busy()) return;
        e.preventDefault();
        const normalized = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
        const rawStep = normalized * STEP * (isCoasting(e.deltaY) ? 0.36 : 1);
        const calmStep = Math.max(-1.85, Math.min(1.85, rawStep));
        api.nudge(calmStep);
      };

      let touchY = 0;
      let touchX = 0;
      let startY = 0;
      let startX = 0;
      let moved = 0;
      let gesture = "";
      let touchTime = 0;
      let velocity = 0;

      const onTouchStart = (e: TouchEvent) => {
        const t0 = e.touches[0];
        if (!t0) return;
        touchY = startY = t0.clientY;
        touchX = startX = t0.clientX;
        moved = 0;
        gesture = "";
        velocity = 0;
        touchTime = performance.now();
        api.hold();
      };

      const onTouchMove = (e: TouchEvent) => {
        if (busy()) return;
        e.preventDefault();
        if (e.touches.length > 1) {
          gesture = "none";
          return;
        }
        const t0 = e.touches[0];
        if (!t0) return;
        const now = performance.now();
        moved += Math.abs(touchY - t0.clientY) + Math.abs(touchX - t0.clientX);
        if (!gesture && Math.hypot(t0.clientX - startX, t0.clientY - startY) > 7) {
          gesture =
            Math.abs(t0.clientX - startX) > Math.abs(t0.clientY - startY) * 1.25 ? "look" : "walk";
        }
        if (gesture === "walk") {
          const step = (touchY - t0.clientY) * STEP * 2.1;
          api.nudge(step, false, 1.15);
          velocity = velocity * 0.65 + (step / Math.max(0.01, (now - touchTime) / 1000)) * 0.35;
        } else if (gesture === "look") {
          api.look((touchX - t0.clientX) * -0.003, 0);
        }
        touchY = t0.clientY;
        touchX = t0.clientX;
        touchTime = now;
      };

      const onTouchEnd = (e: TouchEvent) => {
        if (e.touches.length) return;
        const quick = performance.now() - touchTime < 90;
        if (
          e.type === "touchend" &&
          gesture === "walk" &&
          quick &&
          Math.abs(velocity) > 1.2 &&
          !busy()
        ) {
          api.fling(velocity * 0.38);
        }
        gesture = "";
        velocity = 0;
      };

      const toView = (e: { clientX: number; clientY: number }): [number, number] => {
        const rect = canvas.getBoundingClientRect();
        return [
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((e.clientY - rect.top) / rect.height) * 2,
        ];
      };

      let dragging = false;
      let dragged = 0;
      let dragX = 0;
      let dragY = 0;

      const onPointerDown = (e: PointerEvent) => {
        if (e.pointerType !== "touch" && e.target === canvas) {
          dragging = true;
          dragged = 0;
          dragX = e.clientX;
          dragY = e.clientY;
        }
      };

      const onPointerUp = () => {
        dragging = false;
        canvas.style.cursor = "";
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType === "touch" || busy()) return;
        const [x, y] = toView(e);
        if (dragging) {
          dragged += Math.abs(e.clientX - dragX) + Math.abs(e.clientY - dragY);
          api.look((e.clientX - dragX) * -0.0024, (e.clientY - dragY) * 0.0014);
          dragX = e.clientX;
          dragY = e.clientY;
          if (dragged > 5) canvas.style.cursor = "grabbing";
        } else {
          api.pointer(x, y);
          const picked = api.pick(x, y);
          canvas.style.cursor =
            e.target === canvas && (picked >= 0 || picked <= -10) ? "pointer" : "grab";
        }
      };

      const onClick = (e: MouseEvent) => {
        if (e.target !== canvas || moved > 8 || dragged > 5) {
          moved = 0;
          return;
        }
        const [x, y] = toView(e);
        const hit = api.pick(x, y);
        if (hit >= 0) actions.current.openExhibit?.(hit);
        else api.walkTo(x, y);
      };

      const onKey = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
        if (sheetState.current && focusedRef.current < 0) {
          if (e.key === "Escape") actions.current.close?.();
          return;
        }
        if (focusedRef.current >= 0) {
          if (e.key === "Escape") actions.current.close?.();
          else if (!typing && e.key === "ArrowRight")
            stepProject(langRef.current === "ar" ? -1 : 1);
          else if (!typing && e.key === "ArrowLeft") stepProject(langRef.current === "ar" ? 1 : -1);
          return;
        }
        if (typing) return;

        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        const steps: Record<string, number> = {
          ArrowDown: 1.1,
          ArrowUp: -1.1,
          s: -1.1,
          w: 1.1,
          PageDown: 4.5,
          PageUp: -4.5,
        };
        const step = steps[key];
        if (key === "h") {
          setZenMode((prev) => !prev);
        } else if (key === "ArrowLeft") {
          e.preventDefault();
          api.stepWork(-1);
        } else if (key === "ArrowRight") {
          e.preventDefault();
          api.stepWork(1);
        } else if (key === "a") {
          e.preventDefault();
          api.look(0.12, 0);
        } else if (key === "d") {
          e.preventDefault();
          api.look(-0.12, 0);
        } else if (e.key === " " && tag !== "BUTTON" && tag !== "A") {
          e.preventDefault();
          api.nudge(e.shiftKey ? -3.2 : 3.2, true);
        } else if (e.key === "Home") {
          e.preventDefault();
          api.goToStart();
        } else if (e.key === "End") {
          e.preventDefault();
          api.goToEnd();
        } else if (step) {
          e.preventDefault();
          api.nudge(step, Math.abs(step) > 2);
        }
      };

      stage.addEventListener("wheel", onWheel, { passive: false });
      stage.addEventListener("touchstart", onTouchStart, { passive: true });
      stage.addEventListener("touchmove", onTouchMove, { passive: false });
      stage.addEventListener("touchend", onTouchEnd, { passive: true });
      stage.addEventListener("touchcancel", onTouchEnd, { passive: true });
      stage.addEventListener("pointerdown", onPointerDown);
      stage.addEventListener("pointermove", onPointerMove);
      stage.addEventListener("click", onClick);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("keydown", onKey);
      cleanupListeners = () => {
        stage.removeEventListener("wheel", onWheel);
        stage.removeEventListener("touchstart", onTouchStart);
        stage.removeEventListener("touchmove", onTouchMove);
        stage.removeEventListener("touchend", onTouchEnd);
        stage.removeEventListener("touchcancel", onTouchEnd);
        stage.removeEventListener("pointerdown", onPointerDown);
        stage.removeEventListener("pointermove", onPointerMove);
        stage.removeEventListener("click", onClick);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("keydown", onKey);
      };
    });

    return () => {
      cancelled = true;
      clearTimeout(hashTimer);
      cleanupListeners?.();
      mountedApi?.destroy();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = exhibits[current];
  const showCard = !!shown && active >= 0 && !open && !zenMode;
  const showIntro = active === -1 && !open && !zenMode;

  const getCardActionLabel = (index: number) => {
    if (index < Math.min(6, portfolio.projects.length)) return t.cardAction.project;
    if (index === 6) return t.cardAction.about;
    if (index === 7) return t.cardAction.skills;
    if (index === 8) return t.cardAction.services;
    if (index === 9) return t.cardAction.socials;
    return t.cardAction.contact;
  };

  // Floating Glassmorphism Navigation Bar (adapts smoothly while scrolling)
  const headerClass = [
    "mu-top",
    "mu-ui",
    open ? "mu-raised" : "",
    scrolled ? "mu-top-scrolled" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const header = (
    <header ref={headerRef} className={headerClass}>
      <button type="button" className="mu-logo mu-glass" onClick={goHome}>
        <span className="mu-monogram" aria-hidden="true">
          <TaMonogram className="w-[22px] h-[22px]" />
        </span>
        <span className="mu-brand-name" dir="ltr">
          {portfolio.identity.name}
        </span>
      </button>

      <nav className="mu-nav mu-glass" aria-label={t.controls.directoryTitle}>
        <span className="mu-nav-links">
          <i className="mu-nav-mark" />
          <button
            type="button"
            className="mu-nav-a mu-ui"
            aria-current={!sheet && focused < 0 ? "page" : undefined}
            onClick={goHome}
          >
            {t.nav.home}
          </button>
          {navPages.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="mu-nav-a mu-ui"
              aria-current={sheet === id || (id === "works" && focused >= 0) ? "page" : undefined}
              onClick={(e) => openSheet(id, e)}
            >
              {label}
            </button>
          ))}
        </span>
        <button
          type="button"
          className="mu-nav-a mu-menu mu-ui"
          aria-expanded={open}
          onClick={(e) => (open ? goHome() : openSheet("menu", e))}
        >
          {open ? t.nav.close : t.nav.menu}
        </button>
      </nav>

      <div className="mu-tools">
        <div className="mu-switch-bar mu-glass">
          <button
            type="button"
            className="mu-icon-btn mu-ui"
            aria-label={t.langSwitchAria}
            onClick={() => setLang((prev) => (prev === "ar" ? "en" : "ar"))}
          >
            {t.langSwitchLabel}
          </button>
          <span className="mu-switch-sep" aria-hidden="true" />
          <button
            type="button"
            className="mu-icon-btn mu-theme-btn mu-ui"
            aria-label={t.themeToggleAria}
            title={theme === "light" ? t.themeDarkLabel : t.themeLightLabel}
            onClick={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
          >
            <ThemeIcon theme={theme} />
          </button>
        </div>
        <button
          type="button"
          className="mu-cta-top mu-ui"
          aria-current={sheet === "contact" ? "page" : undefined}
          onClick={(e) => openSheet("contact", e)}
        >
          {t.nav.contact}
        </button>
      </div>
    </header>
  );

  // Floating Glass Side Directory Panel (inspired by the architectural monolith in the reference image)
  const sideDirectory = !open && !zenMode && (
    <aside className="mu-side-dock mu-glass" aria-label={t.controls.directoryTitle}>
      <p className="mu-side-title" dir="ltr">
        THABET ALSOHIPY
      </p>
      <nav className="mu-side-list">
        {sideDirectoryItems.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="mu-side-item mu-ui"
            onClick={(e) => openSheet(id, e)}
          >
            <span className="mu-side-ico" aria-hidden="true">
              <SideDockIcon id={id} />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="mu-side-foot" aria-hidden="true" />
    </aside>
  );

  const projectPage = (index: number): ReactNode => {
    const p: PortfolioProject | undefined = portfolio.projects[index];
    if (!p) return null;
    const total = portfolio.projects.length;
    const prev = portfolio.projects[(index - 1 + total) % total];
    const next = portfolio.projects[(index + 1) % total];
    const story: [string, string][] = [
      [t.sections.challenge, p.challenge],
      [t.sections.approach, p.approach],
      [t.sections.outcome, p.outcome],
    ];
    const facts: [string, string][] = [
      [t.sections.client, p.client],
      [t.sections.category, p.category],
      [t.sections.role, p.role],
      [t.sections.year, p.year],
    ];
    return (
      <>
        <p className="mu-kicker">
          {String(index + 1).padStart(2, "0")} · {p.category} · {p.year}
        </p>
        <div className="mu-p-img">
          <ResilientImage
            src={p.image}
            alt={p.title}
            fallbackTitle={p.title}
            fallbackMeta={`${p.category} · ${p.year}`}
            loading="eager"
          />
        </div>
        <h2>{p.title}</h2>
        <p className="mu-lead">{p.summary}</p>

        {(p.liveUrl.trim() || p.repoUrl.trim()) && (
          <div className="mu-p-links">
            {p.liveUrl.trim() && (
              <a className="mu-btn mu-ui" href={p.liveUrl} target="_blank" rel="noreferrer">
                <span>{t.sections.liveDemo}</span>
                <ExternalArrow />
              </a>
            )}
            {p.repoUrl.trim() && (
              <a className="mu-link mu-ui" href={p.repoUrl} target="_blank" rel="noreferrer">
                {t.sections.sourceCode}
              </a>
            )}
          </div>
        )}

        <div className="mu-p-grid">
          <div className="mu-p-story">
            {story.map(([label, text]) => (
              <section key={label}>
                <h3>{label}</h3>
                <p>{text}</p>
              </section>
            ))}
          </div>
          <div className="mu-p-aside">
            <dl className="mu-p-facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {p.technologies.length > 0 && (
              <div className="mu-tech-block">
                <h3>{t.sections.technologies}</h3>
                <p className="mu-tech-line">{p.technologies.join(" · ")}</p>
              </div>
            )}
          </div>
        </div>

        {p.gallery.length > 0 && (
          <div className="mu-gal">
            {p.gallery.map((src, i) => (
              <div key={`${p.id}-gal-${i}`}>
                <ResilientImage
                  src={src}
                  alt={`${p.title} — ${i + 1}`}
                  fallbackTitle={p.title}
                  fallbackMeta={`0${i + 1}`}
                />
              </div>
            ))}
          </div>
        )}

        <div className="mu-p-nav">
          <button type="button" onClick={() => stepProject(-1)}>
            <small>{t.sections.prevProject}</small>
            <span>{prev?.title}</span>
          </button>
          <button type="button" onClick={() => stepProject(1)}>
            <small>{t.sections.nextProject}</small>
            <span>{next?.title}</span>
          </button>
        </div>
      </>
    );
  };

  const page = (): ReactNode => {
    if (focused >= 0) return projectPage(focused);

    if (sheet === "menu") {
      return (
        <div className="mu-m">
          <p className="mu-kicker">
            {t.controls.directoryTitle} · <span dir="ltr">{portfolio.identity.name}</span>
          </p>
          <button type="button" onClick={goHome}>
            {t.nav.home}
          </button>
          {sideDirectoryItems.map(([id, label]) => (
            <button key={id} type="button" onClick={(e) => openSheet(id, e)}>
              {label}
            </button>
          ))}
          <button type="button" onClick={(e) => openSheet("socials", e)}>
            {t.nav.socials}
          </button>
          <div className="mu-m-sub">
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={() => downloadPortfolioCv(portfolio)}
            >
              {t.sections.downloadCv}
            </button>
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={(e) => openSheet("admin", e, "identity")}
            >
              {t.nav.studioEditor}
            </button>
          </div>
        </div>
      );
    }

    if (sheet === "works") {
      return (
        <>
          <p className="mu-kicker">{t.sections.worksKicker}</p>
          <h2>{t.sections.worksTitle}</h2>
          <p className="mu-lead">{t.sections.worksLead}</p>

          <div className="mu-project-cards">
            {portfolio.projects.map((p, i) => (
              <article key={p.id} className="mu-project-card mu-glass-card">
                <button
                  type="button"
                  className="mu-project-media"
                  onClick={() => openWork(i)}
                  aria-label={p.title}
                >
                  <ResilientImage
                    src={p.image}
                    alt={p.title}
                    fallbackTitle={p.title}
                    fallbackMeta={`${p.category} · ${p.year}`}
                  />
                </button>
                <div className="mu-project-body">
                  <div className="mu-project-meta">
                    <span className="mu-num">{String(i + 1).padStart(2, "0")}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="mu-num">{p.year}</span>
                  </div>
                  <h3>
                    <button type="button" onClick={() => openWork(i)}>
                      {p.title}
                    </button>
                  </h3>
                  <p className="mu-project-desc">{p.summary}</p>
                  {p.technologies.length > 0 && (
                    <p className="mu-project-tech">{p.technologies.join(" · ")}</p>
                  )}
                  <div className="mu-project-actions">
                    <button type="button" className="mu-link mu-ui" onClick={() => openWork(i)}>
                      {t.sections.viewDetails}
                    </button>
                    {p.liveUrl.trim() && (
                      <a
                        className="mu-link mu-ui"
                        href={p.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t.sections.liveDemo}
                      </a>
                    )}
                    {p.repoUrl.trim() && (
                      <a
                        className="mu-link mu-ui"
                        href={p.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t.sections.sourceCode}
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mu-about-cta">
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={(e) => openSheet("admin", e, "projects")}
            >
              {t.sections.manageProjects}
            </button>
          </div>
        </>
      );
    }

    if (sheet === "about") {
      return (
        <>
          <p className="mu-kicker">{t.sections.aboutKicker}</p>
          <h2 dir="ltr" className="mu-brand-heading">
            {portfolio.identity.name}
          </h2>
          <p className="mu-big">{portfolio.about.lead}</p>
          <figure className="mu-fig mu-portrait-fig">
            <ResilientImage
              src={portfolio.identity.portraitImage}
              alt={`${portfolio.identity.name} portrait`}
              fallbackTitle={portfolio.identity.monogram}
              fallbackMeta={portfolio.identity.name}
              loading="eager"
            />
            <figcaption>
              <span dir="ltr">{portfolio.identity.name}</span> · {t.brandSubtitle}
            </figcaption>
          </figure>
          <div className="mu-text mu-text-lg">
            {portfolio.about.biography.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
          <section className="mu-subblock">
            <h3>{t.sections.backgroundTitle}</h3>
            <p className="mu-text">{portfolio.about.background}</p>
          </section>
          <blockquote className="mu-philosophy">
            <p>“{portfolio.about.philosophy}”</p>
            <footer>{t.sections.philosophyLabel}</footer>
          </blockquote>
          <section className="mu-subblock">
            <h3>{t.sections.experienceTitle}</h3>
            <ol className="mu-exp-list">
              {portfolio.about.experience.map((item, idx) => (
                <li key={`${item.period}-${idx}`}>
                  <span className="mu-exp-period mu-num">{item.period}</span>
                  <div className="mu-exp-body">
                    <strong>{item.role}</strong>
                    <small>{item.organization}</small>
                    <p>{item.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className="mu-subblock">
            <h3>{t.sections.highlightsTitle}</h3>
            <ul className="mu-achieve-list">
              {portfolio.about.achievements.map((item, idx) => (
                <li key={idx}>
                  <span className="mu-num">{String(idx + 1).padStart(2, "0")}</span>
                  <p>{item}</p>
                </li>
              ))}
            </ul>
          </section>
          <div className="mu-about-cta">
            <button type="button" className="mu-btn mu-ui" onClick={(e) => openSheet("contact", e)}>
              {t.intro.contactCta}
            </button>
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={() => downloadPortfolioCv(portfolio)}
            >
              {t.sections.downloadCv}
            </button>
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={(e) => openSheet("admin", e, "about")}
            >
              {t.sections.editProfile}
            </button>
          </div>
        </>
      );
    }

    if (sheet === "skills") {
      return (
        <>
          <p className="mu-kicker">{t.sections.skillsKicker}</p>
          <h2>{t.sections.skillsTitle}</h2>
          <p className="mu-lead">{t.sections.skillsLead}</p>
          <div className="mu-skills-grid">
            {portfolio.skills.map((group, idx) => (
              <article key={group.id} className="mu-skill-chapter mu-glass-card">
                <div className="mu-skill-head">
                  <span className="mu-skill-index mu-num">{String(idx + 1).padStart(2, "0")}</span>
                  <h3>{group.title}</h3>
                </div>
                <p className="mu-skill-focus">{group.focus}</p>
                <ul className="mu-skill-items">
                  {group.capabilities.map((cap) => (
                    <li key={cap}>{cap}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="mu-about-cta">
            <button
              type="button"
              className="mu-btn mu-ui"
              onClick={(e) => openSheet("services", e)}
            >
              {t.sections.exploreServices}
            </button>
            <button type="button" className="mu-link mu-ui" onClick={(e) => openSheet("works", e)}>
              {t.sections.viewPortfolio}
            </button>
          </div>
        </>
      );
    }

    if (sheet === "services") {
      return (
        <>
          <p className="mu-kicker">{t.sections.servicesKicker}</p>
          <h2>{t.sections.servicesTitle}</h2>
          <p className="mu-lead">{t.sections.servicesLead}</p>
          <div className="mu-skills-grid">
            {portfolio.services.map((service, idx) => (
              <article key={service.id} className="mu-skill-chapter mu-glass-card">
                <div className="mu-skill-head">
                  <span className="mu-skill-index mu-num">{String(idx + 1).padStart(2, "0")}</span>
                  <h3>{service.title}</h3>
                </div>
                <p className="mu-skill-focus">{service.summary}</p>
                <ul className="mu-skill-items">
                  {service.deliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="mu-about-cta">
            <button type="button" className="mu-btn mu-ui" onClick={(e) => openSheet("contact", e)}>
              {t.sections.startProject}
            </button>
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={(e) => openSheet("admin", e, "services")}
            >
              {t.sections.editServices}
            </button>
          </div>
        </>
      );
    }

    if (sheet === "blog") {
      const currentArticle = activeArticle
        ? (t.blogArticles.find((a) => a.id === activeArticle.id) ?? activeArticle)
        : null;

      if (currentArticle) {
        return (
          <>
            <p className="mu-kicker">
              {currentArticle.category} · {currentArticle.date} · {currentArticle.readTime}
            </p>
            <h2>{currentArticle.title}</h2>
            <p className="mu-lead">{currentArticle.excerpt}</p>
            <div className="mu-text mu-text-lg">
              {currentArticle.body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="mu-about-cta">
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={() => setActiveArticle(null)}
              >
                {t.sections.closeArticle}
              </button>
            </div>
          </>
        );
      }

      return (
        <>
          <p className="mu-kicker">{t.sections.blogKicker}</p>
          <h2>{t.sections.blogTitle}</h2>
          <p className="mu-lead">{t.sections.blogLead}</p>
          <div className="mu-blog-list">
            {t.blogArticles.map((article) => (
              <article key={article.id} className="mu-blog-card mu-glass-card">
                <div className="mu-project-meta">
                  <span>{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                </div>
                <h3>{article.title}</h3>
                <p className="mu-project-desc">{article.excerpt}</p>
                <button
                  type="button"
                  className="mu-link mu-ui"
                  onClick={() => {
                    setActiveArticle(article);
                    scrollTop();
                  }}
                >
                  {t.sections.readArticle}
                </button>
              </article>
            ))}
          </div>
        </>
      );
    }

    if (sheet === "socials") {
      return (
        <>
          <p className="mu-kicker">{t.sections.socialsKicker}</p>
          <h2>{t.sections.socialsTitle}</h2>
          <p className="mu-lead">{t.sections.socialsLead}</p>
          <ul className="mu-social-gallery">
            {portfolio.socials.map((item) => {
              const href = normalizeSocialHref(item);
              const configured = Boolean(href);
              return (
                <li key={item.platform}>
                  {configured ? (
                    <a
                      className="mu-social-row mu-glass-card"
                      href={href}
                      target={item.platform === "email" ? undefined : "_blank"}
                      rel={item.platform === "email" ? undefined : "noreferrer"}
                    >
                      <span className="mu-social-icon">
                        <SocialIcon platform={item.platform} className="w-[18px] h-[18px]" />
                      </span>
                      <span className="mu-social-meta">
                        <strong>{item.label}</strong>
                        <small>{item.handle || item.url}</small>
                      </span>
                      <span className="mu-social-action">
                        <ExternalArrow />
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="mu-social-row mu-social-unconfigured mu-glass-card"
                      onClick={(e) => openSheet("admin", e, "socials")}
                    >
                      <span className="mu-social-icon">
                        <SocialIcon platform={item.platform} className="w-[18px] h-[18px]" />
                      </span>
                      <span className="mu-social-meta">
                        <strong>{item.label}</strong>
                        <small>{t.sections.addInEditor}</small>
                      </span>
                      <span className="mu-social-action mu-ui">{t.sections.configure}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mu-about-cta">
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={(e) => openSheet("admin", e, "socials")}
            >
              {t.sections.editSocials}
            </button>
          </div>
        </>
      );
    }

    if (sheet === "contact") {
      const emailHref = portfolio.identity.email.trim()
        ? `mailto:${portfolio.identity.email.trim()}`
        : "";
      const whatsappHref = normalizeWhatsappHref(portfolio.identity.whatsapp);
      const rawPhone = portfolio.identity.whatsapp.trim();
      const phoneClean = rawPhone.replace(/[^\d+]/g, "");
      const telHref = phoneClean ? `tel:${phoneClean}` : "";

      return (
        <>
          <p className="mu-kicker">{t.sections.contactKicker}</p>
          <h2>{t.sections.contactTitle}</h2>
          <p className="mu-lead">{portfolio.contact.invitation}</p>

          <dl className="mu-facts mu-contact-status mu-glass-card">
            <div>
              <dt>{t.sections.studioLabel}</dt>
              <dd dir="ltr">{portfolio.identity.name}</dd>
            </div>
            <div>
              <dt>{t.sections.availabilityLabel}</dt>
              <dd>{portfolio.identity.availability}</dd>
            </div>
            <div>
              <dt>{t.sections.responseLabel}</dt>
              <dd>{portfolio.contact.responseNote}</dd>
            </div>
            <div>
              <dt>{t.sections.hoursLabel}</dt>
              <dd>{portfolio.contact.studioHours}</dd>
            </div>
          </dl>

          <div className="mu-contact-actions">
            <button
              type="button"
              className="mu-btn mu-ui"
              onClick={() => downloadPortfolioCv(portfolio)}
            >
              {t.sections.downloadCv}
            </button>
            {telHref && (
              <a className="mu-link mu-ui" href={telHref} dir="ltr">
                {rawPhone}
              </a>
            )}
            {whatsappHref ? (
              <a className="mu-link mu-ui" href={whatsappHref} target="_blank" rel="noreferrer">
                {t.sections.whatsapp}
              </a>
            ) : (
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={(e) => openSheet("admin", e, "identity")}
              >
                {t.sections.addWhatsapp}
              </button>
            )}
            {emailHref ? (
              <a className="mu-link mu-ui" href={emailHref}>
                {portfolio.identity.email}
              </a>
            ) : (
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={(e) => openSheet("admin", e, "identity")}
              >
                {t.sections.addEmail}
              </button>
            )}
          </div>

          <section className="mu-subblock">
            <h3>{t.sections.inquiryTitle}</h3>
            <ContactForm lang={lang} />
          </section>

          <footer className="mu-footer">
            <div className="mu-footer-id">
              <span className="mu-monogram" aria-hidden="true">
                <TaMonogram className="w-[20px] h-[20px]" />
              </span>
              <div>
                <strong dir="ltr">{portfolio.identity.name}</strong>
                <small>
                  {t.brandSubtitle} · <span dir="ltr">{portfolio.identity.brandStatement}</span>
                </small>
              </div>
            </div>
            <div className="mu-footer-links">
              <button type="button" className="mu-link mu-ui" onClick={goHome}>
                {t.sections.returnAtrium}
              </button>
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={(e) => openSheet("works", e)}
              >
                {t.nav.works}
              </button>
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={(e) => openSheet("services", e)}
              >
                {t.nav.services}
              </button>
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={(e) => openSheet("socials", e)}
              >
                {t.nav.socials}
              </button>
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={(e) => openSheet("admin", e, "identity")}
              >
                {t.nav.studioEditor}
              </button>
            </div>
          </footer>
        </>
      );
    }

    if (sheet === "admin") {
      return (
        <AdminPanel
          data={rawPortfolio}
          initialTab={adminTab}
          onChange={handlePortfolioChange}
          onReset={handlePortfolioReset}
        />
      );
    }

    return null;
  };

  const sheetLabel =
    focused >= 0
      ? (portfolio.projects[focused]?.title ?? t.nav.works)
      : sheet === "admin"
        ? t.nav.studioEditor
        : sheet === "contact"
          ? t.nav.contact
          : sheet === "blog"
            ? t.nav.blog
            : sheet === "socials"
              ? t.nav.socials
              : (navPages.find(([id]) => id === sheet)?.[1] ?? t.nav.menu);

  const layer = open ? (
    <div className="mu-layer">
      <button
        type="button"
        className="mu-scrim"
        aria-label={t.controls.closePanel}
        tabIndex={-1}
        onClick={() => closeSheet()}
      />
      <div ref={drawerRef} className="mu-drawer mu-glass-drawer">
        <button
          type="button"
          className="mu-tab mu-glass"
          aria-label={t.controls.closePanel}
          onClick={() => closeSheet()}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
        <div
          ref={sheetRef}
          className="mu-sheet"
          role="dialog"
          aria-label={sheetLabel}
          tabIndex={-1}
        >
          <div className="mu-page" key={`${sheet}-${focused}-${activeArticle?.id ?? ""}`}>
            {page()}
          </div>
        </div>
      </div>
    </div>
  ) : null;

  if (fallback) {
    return (
      <section className="mu-room mu-fallback" dir={t.dir}>
        {header}
        <p className="mu-kicker">
          {t.brandSubtitle} · <span dir="ltr">{portfolio.identity.brandStatement}</span>
        </p>
        <h1 dir="ltr" className="mu-brand-heading">
          {portfolio.identity.name}
        </h1>
        <p className="mu-lead">{portfolio.identity.intro}</p>
        <div className="mu-intro-actions">
          <button type="button" className="mu-btn mu-ui" onClick={(e) => openSheet("works", e)}>
            {t.intro.exploreCta}
          </button>
          <button type="button" className="mu-link mu-ui" onClick={(e) => openSheet("contact", e)}>
            {t.intro.contactCta}
          </button>
        </div>
        <div className="mu-fallback-grid">
          {portfolio.projects.map((p, i) => (
            <button key={p.id} type="button" className="mu-glass-card" onClick={() => openWork(i)}>
              <div className="mu-fallback-img">
                <ResilientImage
                  src={p.image}
                  alt={p.title}
                  fallbackTitle={p.title}
                  fallbackMeta={`${p.category} · ${p.year}`}
                />
              </div>
              <strong>{p.title}</strong>
              <span>
                {p.category} · {p.year}
              </span>
            </button>
          ))}
        </div>
        {layer}
      </section>
    );
  }

  const quoteLeadWords =
    lang === "ar"
      ? [
          "بعض",
          "المواقع",
          "لا",
          "تدخلها",
          "لتتصفّحها،",
          "بل",
          "لتعيش",
          "تجربة",
          "من",
          "الدهشة",
          "والانبهار...",
        ]
      : [
          "Some",
          "websites",
          "aren’t",
          "meant",
          "to",
          "be",
          "browsed,",
          "but",
          "lived",
          "in",
          "pure",
          "wonder...",
        ];

  const quoteClimaxWords =
    lang === "ar"
      ? ["حيث", "يتحوّل", "الكود", "إلى", "فن،", "والتصميم", "إلى", "تجربة", "لا", "تُنسى."]
      : [
          "Where",
          "code",
          "turns",
          "into",
          "art,",
          "and",
          "design",
          "into",
          "an",
          "unforgettable",
          "experience.",
        ];

  const leadAccentStart = quoteLeadWords.length - 2;

  const loadingStatusLabel =
    lang === "ar"
      ? sceneReady
        ? "القاعة جاهزة — اضغط في أي مكان للدخول"
        : "جارٍ تجهيز القاعة ثلاثية الأبعاد والإضاءة المعمارية..."
      : sceneReady
        ? "Studio ready — click anywhere to enter"
        : "Preparing the 3D architectural studio and lighting...";

  return (
    <section className="mu-room" dir={t.dir}>
      <div ref={stageRef} className="mu-stage">
        <canvas ref={canvasRef} aria-hidden="true" className="mu-canvas" />
        <div
          className={[
            "mu-load",
            loaded ? "mu-loaded" : "",
            sceneReady && !loaded ? "mu-load-can-skip" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          role="status"
          aria-live="polite"
          aria-hidden={loaded}
          onClick={dismissLoader}
        >
          <div className="mu-load-aura" aria-hidden="true" />
          <div className="mu-load-inner">
            <div className="mu-load-emblem" aria-hidden="true">
              <span className="mu-load-halo" />
              <span className="mu-load-ring mu-load-ring-outer" />
              <span className="mu-load-ring mu-load-ring-inner" />
              <span className="mu-load-mark">
                <TaMonogram />
              </span>
            </div>
            <div className="mu-load-copy">
              <p className="mu-load-brand" dir="ltr">
                {portfolio.identity.name}
              </p>
              <p className="mu-load-sub">{t.brandSubtitle}</p>
            </div>

            <div className="mu-load-divider" aria-hidden="true">
              <span className="mu-load-divider-line" />
              <span className="mu-load-divider-gem" />
              <span className="mu-load-divider-line" />
            </div>

            <blockquote className="mu-load-quote">
              <p className="mu-load-quote-lead">
                {quoteLeadWords.map((word, idx) => (
                  <span
                    key={`lead-${lang}-${idx}`}
                    className={
                      idx >= leadAccentStart ? "mu-load-word mu-load-word-accent" : "mu-load-word"
                    }
                    style={{ "--d": `${(0.18 + idx * 0.068).toFixed(3)}s` } as CSSProperties}
                  >
                    {word}
                  </span>
                ))}
              </p>
              <p className="mu-load-quote-climax">
                {quoteClimaxWords.map((word, idx) => (
                  <span
                    key={`climax-${lang}-${idx}`}
                    className="mu-load-word mu-load-word-gold"
                    style={{ "--d": `${(1.04 + idx * 0.072).toFixed(3)}s` } as CSSProperties}
                  >
                    {word}
                  </span>
                ))}
                <span
                  className="mu-load-spark"
                  style={{ "--d": "1.82s" } as CSSProperties}
                  aria-hidden="true"
                >
                  ✨
                </span>
              </p>
            </blockquote>

            <div className="mu-load-bar" aria-hidden="true">
              <i className={sceneReady ? "mu-load-bar-done" : ""} />
            </div>
            <p className={sceneReady ? "mu-load-status mu-load-status-ready" : "mu-load-status"}>
              {loadingStatusLabel}
            </p>
          </div>
        </div>
        {!zenMode && header}
        {sideDirectory}

        {/* Glassmorphism Section 01 — Compact Welcome Overlay (preserves clear view of sculpture & architecture) */}
        <div
          className={showIntro ? "mu-intro mu-glass" : "mu-intro mu-glass mu-off"}
          inert={!showIntro}
        >
          <p className="mu-kicker">
            {t.brandSubtitle} · <span dir="ltr">{portfolio.identity.brandStatement}</span>
          </p>
          <h1 dir="ltr" className="mu-brand-heading">
            {portfolio.identity.name}
          </h1>
          <p>{portfolio.identity.headline}</p>
          <div className="mu-intro-actions">
            <button
              type="button"
              className="mu-btn mu-ui"
              onClick={() => {
                if (apiRef.current) apiRef.current.goTo(0);
                else enterQueued.current = true;
              }}
            >
              <span>{t.intro.exploreCta}</span>
              <Arrow />
            </button>
            <button
              type="button"
              className="mu-link mu-ui"
              onClick={(e) => openSheet("contact", e)}
            >
              {t.intro.contactCta}
            </button>
          </div>
          <p className="mu-scroll-hint">{t.intro.scrollHint}</p>
        </div>

        {/* Glassmorphism Active Framed Exhibit Prompt */}
        {shown && (
          <aside
            className={showCard ? "mu-card mu-glass" : "mu-card mu-glass mu-off"}
            inert={!showCard}
            aria-live="polite"
          >
            <button
              key={current}
              type="button"
              className="mu-card-b mu-swap"
              aria-label={`${getCardActionLabel(current)}: ${shown.title}`}
              onClick={(e) => openExhibit(current, e.currentTarget)}
            >
              <span className="mu-card-idx mu-num">{String(current + 1).padStart(2, "0")}</span>
              <strong>{shown.title}</strong>
              <span className="mu-card-cta mu-ui">{getCardActionLabel(current)}</span>
              <Arrow />
            </button>
          </aside>
        )}

        {/* Glassmorphism Miniature Studio Map + Prev / Next + Hide Controls */}
        {plan && !open && (
          <div className="mu-dock-right">
            {!zenMode && (
              <nav className="mu-plan mu-glass" aria-label={t.controls.mapAria}>
                <svg viewBox="0 0 27 20" role="presentation">
                  {plan.walls.map((wall, i) => (
                    <polyline
                      key={`w${i}`}
                      points={wall.map((p) => `${12.5 - p[1]},${p[0] + 8.5}`).join(" ")}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={0.45}
                    />
                  ))}
                  {plan.plinths.map((c, i) => (
                    <circle
                      key={`p${i}`}
                      cx={12.5 - c[1]}
                      cy={c[0] + 8.5}
                      r={c[2]}
                      fill="none"
                      className="mu-plan-plinth"
                      strokeWidth={0.48}
                    />
                  ))}
                  {plan.circles.map((c, i) => (
                    <circle
                      key={`c${i}`}
                      cx={12.5 - c[1]}
                      cy={c[0] + 8.5}
                      r={c[2]}
                      fill="currentColor"
                      opacity={0.18}
                    />
                  ))}
                  <polyline
                    points={plan.route.map((p) => `${12.5 - p[1]},${p[0] + 8.5}`).join(" ")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={0.25}
                    opacity={0.4}
                  />
                  <g ref={arrowRef}>
                    <path
                      d="M1.1 0 L-0.78 0.82 L-0.34 0 L-0.78 -0.82 Z"
                      className="mu-plan-arrow"
                    />
                  </g>
                </svg>
                <div className="mu-ticks">
                  {plan.works.map((w, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={exhibits[i]?.title ?? `${i + 1}`}
                      aria-current={current === i && active >= 0 ? "true" : undefined}
                      style={{
                        left: `${((12.5 - w.z) / 27) * 100}%`,
                        top: `${((w.x + 8.5) / 20) * 100}%`,
                      }}
                      onClick={() => apiRef.current?.goTo(i)}
                    >
                      <i />
                    </button>
                  ))}
                </div>
                <div className="mu-track">
                  <div ref={trackRef} />
                </div>
                <div className="mu-walk">
                  <button
                    type="button"
                    className="mu-link mu-ui"
                    onClick={() => apiRef.current?.stepWork(-1)}
                  >
                    {t.controls.previous}
                  </button>
                  <button
                    type="button"
                    className="mu-link mu-ui"
                    onClick={() => apiRef.current?.stepWork(1)}
                  >
                    {t.controls.next}
                  </button>
                </div>
              </nav>
            )}
            <button
              type="button"
              className="mu-zen-toggle mu-glass mu-ui"
              onClick={() => setZenMode((v) => !v)}
            >
              {zenMode ? t.controls.showControls : t.controls.hideControls}
            </button>
          </div>
        )}

        {layer}
      </div>
    </section>
  );
}
