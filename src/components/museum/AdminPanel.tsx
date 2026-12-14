import { useState, type ChangeEvent, type FormEvent } from "react";

import type {
  PortfolioData,
  PortfolioProject,
  ServiceItem,
  SkillGroup,
  SocialLinkItem,
} from "@/lib/museum/content";
import {
  DEFAULT_PASSCODE,
  getAdminPasscode,
  mergePortfolioData,
  setAdminPasscode,
} from "@/lib/museum/portfolio-store";

export type AdminTab =
  "identity" | "projects" | "about" | "skills" | "services" | "socials" | "settings";

interface AdminPanelProps {
  data: PortfolioData;
  initialTab?: AdminTab;
  onChange: (next: PortfolioData) => void;
  onReset: () => void;
}

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(img.width * scale));
        cv.height = Math.max(1, Math.round(img.height * scale));
        const ctx = cv.getContext("2d");
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function AdminPanel({ data, initialTab = "identity", onChange, onReset }: AdminPanelProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [passError, setPassError] = useState("");
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [selectedProj, setSelectedProj] = useState(0);
  const [status, setStatus] = useState("");
  const [newPass, setNewPass] = useState("");

  const notify = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus((cur) => (cur === msg ? "" : cur)), 3200);
  };

  const handleUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === getAdminPasscode()) {
      setUnlocked(true);
      setPassError("");
    } else {
      setPassError("Incorrect passcode. Please try again.");
    }
  };

  if (!unlocked) {
    return (
      <div className="mu-admin-gate">
        <p className="mu-kicker">Protected Studio CMS · THABET ALSOHIPY</p>
        <h2>Studio Editor</h2>
        <p className="mu-lead">
          Sign in with your studio passcode to edit personal identity, 3D architectural wall text,
          portfolio projects, artwork images, skills, services, social links, and CV details.
        </p>
        <form className="mu-form" onSubmit={handleUnlock}>
          <label>
            <span>Studio Passcode</span>
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="Enter passcode"
              autoFocus
            />
          </label>
          <div className="mu-admin-actions">
            <button type="submit" className="mu-btn mu-ui">
              Unlock Editor
            </button>
          </div>
          {passError && (
            <p className="mu-form-note" role="alert">
              {passError}
            </p>
          )}
        </form>
        <p className="mu-admin-hint">
          Default passcode: <code>{DEFAULT_PASSCODE}</code> (changeable in Settings once unlocked).
        </p>
      </div>
    );
  }

  const updateIdentity = <K extends keyof PortfolioData["identity"]>(
    key: K,
    value: PortfolioData["identity"][K],
  ) => {
    onChange({ ...data, identity: { ...data.identity, [key]: value } });
  };

  const updateAbout = <K extends keyof PortfolioData["about"]>(
    key: K,
    value: PortfolioData["about"][K],
  ) => {
    onChange({ ...data, about: { ...data.about, [key]: value } });
  };

  const updateProject = (idx: number, patch: Partial<PortfolioProject>) => {
    const next = data.projects.map((p, i) => (i === idx ? { ...p, ...patch } : p));
    onChange({ ...data, projects: next });
  };

  const updateSkill = (idx: number, patch: Partial<SkillGroup>) => {
    const next = data.skills.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...data, skills: next });
  };

  const updateService = (idx: number, patch: Partial<ServiceItem>) => {
    const next = data.services.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...data, services: next });
  };

  const updateSocial = (idx: number, patch: Partial<SocialLinkItem>) => {
    const next = data.socials.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...data, socials: next });
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    apply: (url: string) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      apply(dataUrl);
      notify("Image updated live in the 3D studio.");
    } catch {
      notify("Could not read image file.");
    }
    e.target.value = "";
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "thabet-alsohipy-studio-data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Exported studio configuration JSON.");
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = mergePortfolioData(JSON.parse(text));
      onChange(parsed);
      notify("Imported studio configuration.");
    } catch {
      notify("Invalid JSON file.");
    }
    e.target.value = "";
  };

  const activeProj = data.projects[selectedProj] ?? data.projects[0];

  const tabs: [AdminTab, string][] = [
    ["identity", "Identity"],
    ["projects", "Portfolio"],
    ["about", "About"],
    ["skills", "Skills"],
    ["services", "Services"],
    ["socials", "Socials"],
    ["settings", "Settings"],
  ];

  return (
    <div className="mu-admin">
      <div className="mu-admin-head">
        <div>
          <p className="mu-kicker">Studio CMS</p>
          <h2>Studio Editor</h2>
        </div>
        <button type="button" className="mu-link mu-ui" onClick={() => setUnlocked(false)}>
          Lock
        </button>
      </div>

      <div className="mu-admin-tabs" role="tablist" aria-label="Editor sections">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "mu-admin-tab mu-admin-tab-on mu-ui" : "mu-admin-tab mu-ui"}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {status && (
        <p className="mu-admin-status" role="status">
          {status}
        </p>
      )}

      {tab === "identity" && (
        <div className="mu-form">
          <label>
            <span>Personal Name (Displayed on 3D Wall & Navigation)</span>
            <input
              type="text"
              value={data.identity.name}
              onChange={(e) => updateIdentity("name", e.target.value)}
            />
          </label>
          <div className="mu-admin-row">
            <label>
              <span>Studio Identity Label</span>
              <input
                type="text"
                value={data.identity.studioLabel}
                onChange={(e) => updateIdentity("studioLabel", e.target.value)}
              />
            </label>
            <label>
              <span>Monogram Initials</span>
              <input
                type="text"
                maxLength={4}
                value={data.identity.monogram}
                onChange={(e) => updateIdentity("monogram", e.target.value)}
              />
            </label>
          </div>
          <label>
            <span>Brand Statement</span>
            <input
              type="text"
              value={data.identity.brandStatement}
              onChange={(e) => updateIdentity("brandStatement", e.target.value)}
            />
          </label>
          <label>
            <span>Architectural Wall Headline</span>
            <input
              type="text"
              value={data.identity.headline}
              onChange={(e) => updateIdentity("headline", e.target.value)}
            />
          </label>
          <label>
            <span>Entrance Introduction</span>
            <textarea
              value={data.identity.intro}
              onChange={(e) => updateIdentity("intro", e.target.value)}
            />
          </label>
          <label>
            <span>Profile Portrait URL</span>
            <input
              type="text"
              value={data.identity.portraitImage}
              onChange={(e) => updateIdentity("portraitImage", e.target.value)}
              placeholder="Paste image URL or upload below"
            />
          </label>
          <label className="mu-upload-label">
            <span>Upload Profile Portrait</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                void handleImageUpload(e, (url) => updateIdentity("portraitImage", url))
              }
            />
          </label>
          <label>
            <span>Location</span>
            <input
              type="text"
              value={data.identity.location}
              onChange={(e) => updateIdentity("location", e.target.value)}
            />
          </label>
          <div className="mu-admin-row">
            <label>
              <span>Email Address</span>
              <input
                type="email"
                value={data.identity.email}
                onChange={(e) => updateIdentity("email", e.target.value)}
                placeholder="name@yourdomain.com"
              />
            </label>
            <label>
              <span>WhatsApp Link or Number</span>
              <input
                type="text"
                value={data.identity.whatsapp}
                onChange={(e) => updateIdentity("whatsapp", e.target.value)}
                placeholder="https://wa.me/... or +1234567890"
              />
            </label>
          </div>
          <label>
            <span>Availability Status</span>
            <input
              type="text"
              value={data.identity.availability}
              onChange={(e) => updateIdentity("availability", e.target.value)}
            />
          </label>
          <label>
            <span>CV / Resume URL (leave blank to download dossier)</span>
            <input
              type="url"
              value={data.identity.cvUrl}
              onChange={(e) => updateIdentity("cvUrl", e.target.value)}
              placeholder="https://.../cv.pdf"
            />
          </label>
        </div>
      )}

      {tab === "projects" && activeProj && (
        <div className="mu-admin-section">
          <div className="mu-admin-pills">
            {data.projects.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className={
                  i === selectedProj ? "mu-admin-tab mu-admin-tab-on mu-ui" : "mu-admin-tab mu-ui"
                }
                onClick={() => setSelectedProj(i)}
              >
                {String(i + 1).padStart(2, "0")} · {p.title}
              </button>
            ))}
          </div>

          <div className="mu-form">
            <label>
              <span>Project Title</span>
              <input
                type="text"
                value={activeProj.title}
                onChange={(e) => updateProject(selectedProj, { title: e.target.value })}
              />
            </label>
            <div className="mu-admin-row">
              <label>
                <span>Category</span>
                <input
                  type="text"
                  value={activeProj.category}
                  onChange={(e) => updateProject(selectedProj, { category: e.target.value })}
                />
              </label>
              <label>
                <span>Year</span>
                <input
                  type="text"
                  value={activeProj.year}
                  onChange={(e) => updateProject(selectedProj, { year: e.target.value })}
                />
              </label>
            </div>
            <div className="mu-admin-row">
              <label>
                <span>Client</span>
                <input
                  type="text"
                  value={activeProj.client}
                  onChange={(e) => updateProject(selectedProj, { client: e.target.value })}
                />
              </label>
              <label>
                <span>Role</span>
                <input
                  type="text"
                  value={activeProj.role}
                  onChange={(e) => updateProject(selectedProj, { role: e.target.value })}
                />
              </label>
            </div>
            <label>
              <span>Project Image URL (leave empty for studio exhibition graphic)</span>
              <input
                type="text"
                value={activeProj.image}
                onChange={(e) => updateProject(selectedProj, { image: e.target.value })}
              />
            </label>
            <label className="mu-upload-label">
              <span>Upload Project Image to 3D Display</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  void handleImageUpload(e, (url) => updateProject(selectedProj, { image: url }))
                }
              />
            </label>
            <label>
              <span>Summary</span>
              <textarea
                value={activeProj.summary}
                onChange={(e) => updateProject(selectedProj, { summary: e.target.value })}
              />
            </label>
            <label>
              <span>Challenge</span>
              <textarea
                value={activeProj.challenge}
                onChange={(e) => updateProject(selectedProj, { challenge: e.target.value })}
              />
            </label>
            <label>
              <span>Approach</span>
              <textarea
                value={activeProj.approach}
                onChange={(e) => updateProject(selectedProj, { approach: e.target.value })}
              />
            </label>
            <label>
              <span>Outcome</span>
              <textarea
                value={activeProj.outcome}
                onChange={(e) => updateProject(selectedProj, { outcome: e.target.value })}
              />
            </label>
            <label>
              <span>Technologies (comma-separated)</span>
              <input
                type="text"
                value={activeProj.technologies.join(", ")}
                onChange={(e) =>
                  updateProject(selectedProj, {
                    technologies: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <div className="mu-admin-row">
              <label>
                <span>Live Demo URL</span>
                <input
                  type="url"
                  value={activeProj.liveUrl}
                  onChange={(e) => updateProject(selectedProj, { liveUrl: e.target.value })}
                  placeholder="https://..."
                />
              </label>
              <label>
                <span>Source Code URL</span>
                <input
                  type="url"
                  value={activeProj.repoUrl}
                  onChange={(e) => updateProject(selectedProj, { repoUrl: e.target.value })}
                  placeholder="https://github.com/..."
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {tab === "about" && (
        <div className="mu-form">
          <label>
            <span>Opening Lead Statement</span>
            <textarea
              value={data.about.lead}
              onChange={(e) => updateAbout("lead", e.target.value)}
            />
          </label>
          <label>
            <span>Biography (separate paragraphs with a blank line)</span>
            <textarea
              value={data.about.biography.join("\n\n")}
              onChange={(e) =>
                updateAbout(
                  "biography",
                  e.target.value
                    .split(/\n\s*\n/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                )
              }
            />
          </label>
          <label>
            <span>Professional Background</span>
            <textarea
              value={data.about.background}
              onChange={(e) => updateAbout("background", e.target.value)}
            />
          </label>
          <label>
            <span>Creative Philosophy</span>
            <textarea
              value={data.about.philosophy}
              onChange={(e) => updateAbout("philosophy", e.target.value)}
            />
          </label>
          <label>
            <span>Highlights (one per line)</span>
            <textarea
              value={data.about.achievements.join("\n")}
              onChange={(e) =>
                updateAbout(
                  "achievements",
                  e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                )
              }
            />
          </label>
        </div>
      )}

      {tab === "skills" && (
        <div className="mu-admin-section">
          {data.skills.map((group, idx) => (
            <div key={group.id} className="mu-admin-block">
              <h4>
                {String(idx + 1).padStart(2, "0")}. {group.title}
              </h4>
              <div className="mu-form">
                <label>
                  <span>Focus Statement</span>
                  <input
                    type="text"
                    value={group.focus}
                    onChange={(e) => updateSkill(idx, { focus: e.target.value })}
                  />
                </label>
                <label>
                  <span>Capabilities (comma-separated)</span>
                  <input
                    type="text"
                    value={group.capabilities.join(", ")}
                    onChange={(e) =>
                      updateSkill(idx, {
                        capabilities: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "services" && (
        <div className="mu-admin-section">
          {data.services.map((service, idx) => (
            <div key={service.id} className="mu-admin-block">
              <h4>
                {String(idx + 1).padStart(2, "0")}. {service.title}
              </h4>
              <div className="mu-form">
                <label>
                  <span>Service Title</span>
                  <input
                    type="text"
                    value={service.title}
                    onChange={(e) => updateService(idx, { title: e.target.value })}
                  />
                </label>
                <label>
                  <span>Description</span>
                  <textarea
                    value={service.summary}
                    onChange={(e) => updateService(idx, { summary: e.target.value })}
                  />
                </label>
                <label>
                  <span>Deliverables (comma-separated)</span>
                  <input
                    type="text"
                    value={service.deliverables.join(", ")}
                    onChange={(e) =>
                      updateService(idx, {
                        deliverables: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "socials" && (
        <div className="mu-admin-section">
          {data.socials.map((item, idx) => (
            <div key={item.platform} className="mu-admin-block">
              <h4>{item.label}</h4>
              <div className="mu-admin-row">
                <label>
                  <span>Display Handle / Label</span>
                  <input
                    type="text"
                    value={item.handle}
                    onChange={(e) => updateSocial(idx, { handle: e.target.value })}
                    placeholder="@handle"
                  />
                </label>
                <label>
                  <span>URL (or email / wa.me link)</span>
                  <input
                    type="text"
                    value={item.url}
                    onChange={(e) => updateSocial(idx, { url: e.target.value })}
                    placeholder={
                      item.platform === "email" ? "mailto:you@domain.com" : "https://..."
                    }
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "settings" && (
        <div className="mu-form">
          <label>
            <span>Change Studio Passcode</span>
            <div className="mu-admin-row">
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New passcode"
              />
              <button
                type="button"
                className="mu-btn mu-ui"
                onClick={() => {
                  if (!newPass.trim()) return;
                  setAdminPasscode(newPass);
                  setNewPass("");
                  notify("Studio passcode updated.");
                }}
              >
                Update Passcode
              </button>
            </div>
          </label>

          <div className="mu-admin-block">
            <h4>Backup & Restore</h4>
            <div className="mu-admin-actions">
              <button type="button" className="mu-btn mu-ui" onClick={handleExportJson}>
                Export JSON
              </button>
              <label className="mu-link mu-ui mu-import-btn">
                Import JSON
                <input
                  type="file"
                  accept="application/json"
                  onChange={(e) => void handleImportJson(e)}
                />
              </label>
              <button
                type="button"
                className="mu-link mu-ui"
                onClick={() => {
                  onReset();
                  notify("Restored default THABET ALSOHIPY studio data.");
                }}
              >
                Reset to Defaults
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
