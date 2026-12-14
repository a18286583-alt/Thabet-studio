import { defaultPortfolioData, type PortfolioData } from "./content";

const STORAGE_KEY = "thabet_alsohipy_studio_v2";
const PASSCODE_KEY = "thabet_alsohipy_passcode_v1";
export const DEFAULT_PASSCODE = "thabet2026";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function mergePortfolioData(raw: unknown): PortfolioData {
  if (!isRecord(raw)) return structuredClone(defaultPortfolioData);

  const identity = isRecord(raw["identity"])
    ? {
        ...defaultPortfolioData.identity,
        ...(raw["identity"] as Partial<PortfolioData["identity"]>),
      }
    : { ...defaultPortfolioData.identity };

  if (
    identity.portraitImage.startsWith("/assets/") &&
    !identity.portraitImage.startsWith("/assets/studio/")
  ) {
    identity.portraitImage = defaultPortfolioData.identity.portraitImage;
  }

  const about = isRecord(raw["about"])
    ? { ...defaultPortfolioData.about, ...(raw["about"] as Partial<PortfolioData["about"]>) }
    : { ...defaultPortfolioData.about };

  const contact = isRecord(raw["contact"])
    ? { ...defaultPortfolioData.contact, ...(raw["contact"] as Partial<PortfolioData["contact"]>) }
    : { ...defaultPortfolioData.contact };

  const projects =
    Array.isArray(raw["projects"]) && raw["projects"].length > 0
      ? (raw["projects"] as PortfolioData["projects"])
      : structuredClone(defaultPortfolioData.projects);

  const skills =
    Array.isArray(raw["skills"]) && raw["skills"].length > 0
      ? (raw["skills"] as PortfolioData["skills"])
      : structuredClone(defaultPortfolioData.skills);

  const services =
    Array.isArray(raw["services"]) && raw["services"].length > 0
      ? (raw["services"] as PortfolioData["services"])
      : structuredClone(defaultPortfolioData.services);

  const socials =
    Array.isArray(raw["socials"]) && raw["socials"].length > 0
      ? (raw["socials"] as PortfolioData["socials"])
      : structuredClone(defaultPortfolioData.socials);

  const halls =
    Array.isArray(raw["halls"]) && raw["halls"].length === 3
      ? (raw["halls"] as [string, string, string])
      : ([...defaultPortfolioData.halls] as [string, string, string]);

  return {
    identity,
    about,
    projects,
    skills,
    services,
    socials,
    contact,
    halls,
  };
}

export function loadPortfolioData(): PortfolioData {
  if (typeof window === "undefined") return structuredClone(defaultPortfolioData);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultPortfolioData);
    return mergePortfolioData(JSON.parse(raw));
  } catch {
    return structuredClone(defaultPortfolioData);
  }
}

export function savePortfolioData(data: PortfolioData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn("Could not persist studio edits to localStorage", err);
  }
}

export function resetPortfolioData(): PortfolioData {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore storage errors */
    }
  }
  return structuredClone(defaultPortfolioData);
}

export function getAdminPasscode(): string {
  if (typeof window === "undefined") return DEFAULT_PASSCODE;
  try {
    return window.localStorage.getItem(PASSCODE_KEY) || DEFAULT_PASSCODE;
  } catch {
    return DEFAULT_PASSCODE;
  }
}

export function setAdminPasscode(next: string): void {
  if (typeof window === "undefined") return;
  const trimmed = next.trim();
  if (!trimmed) return;
  try {
    window.localStorage.setItem(PASSCODE_KEY, trimmed);
  } catch {
    /* ignore storage errors */
  }
}

export function downloadPortfolioCv(data: PortfolioData): void {
  if (typeof window === "undefined") return;
  const external = data.identity.cvUrl.trim();
  if (external) {
    const a = document.createElement("a");
    a.href = external;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.download = `${data.identity.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-cv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }

  const lines: string[] = [
    data.identity.name.toUpperCase(),
    data.identity.studioLabel,
    data.identity.brandStatement,
    data.identity.headline,
    data.identity.location,
    data.identity.email ? `Email: ${data.identity.email}` : "",
    data.identity.whatsapp ? `WhatsApp: ${data.identity.whatsapp}` : "",
    `Status: ${data.identity.availability}`,
    "",
    "ABOUT",
    data.about.lead,
    ...data.about.biography,
    "",
    "PHILOSOPHY",
    data.about.philosophy,
    "",
    "EXPERIENCE",
    ...data.about.experience.map(
      (item) => `${item.period} | ${item.role} — ${item.organization}\n  ${item.summary}`,
    ),
    "",
    "PORTFOLIO",
    ...data.projects.map(
      (p) =>
        `${p.title} (${p.year}) — ${p.category}\n  ${p.summary}\n  Technologies: ${p.technologies.join(", ")}`,
    ),
    "",
    "SKILLS",
    ...data.skills.map((s) => `${s.title}: ${s.capabilities.join(", ")}`),
    "",
    "SERVICES",
    ...data.services.map((svc) => `${svc.title}: ${svc.summary}`),
  ].filter((line) => line !== undefined);

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${data.identity.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-cv.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
