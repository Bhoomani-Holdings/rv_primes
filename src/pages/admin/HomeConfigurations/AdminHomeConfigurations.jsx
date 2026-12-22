import { useEffect, useRef, useState } from "react";
import { apiAssetUrl } from "../../../config/api";
import { HOME_MEDIA_SLOTS } from "../../../config/homeMedia";
import { getProjects } from "../../../services/dashboardService";
import {
  getHomeMedia,
  resetHomeMediaSlot,
  saveHomeMediaSlot,
  saveProjectCover,
} from "../../../services/homeMediaService";
import SiteStatistics from "../SiteStatistics/SiteStatistics";
import "./AdminHomeConfigurations.css";

const mediaUrl = (media) => {
  const url = typeof media === "string" ? media : media?.url;
  return url ? apiAssetUrl(url) : "";
};

function MediaSlotCard({ slot, currentMedia, onSave, onReset }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const previewUrlRef = useRef("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const currentUrl = mediaUrl(currentMedia);
  const displayedUrl = previewUrl || currentUrl || slot.defaultAsset;
  const isCustom = Boolean(currentUrl);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const clearSelection = () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = "";
    setPreviewUrl("");
    setFile(null);
  };

  const selectFile = (event) => {
    const nextFile = event.target.files?.[0] || null;
    event.target.value = "";
    setError("");
    if (!nextFile) return;

    const extension = nextFile.name.split(".").pop()?.toLowerCase();
    const allowedExtensions = slot.type === "image"
      ? ["jpg", "jpeg", "png", "webp"]
      : ["mp4", "webm", "mov"];
    const maxSize = slot.type === "image" ? 5 * 1024 * 1024 : 50 * 1024 * 1024;
    if (!allowedExtensions.includes(extension) || nextFile.size > maxSize) {
      clearSelection();
      setError(slot.type === "image"
        ? "Choose a JPG, PNG, or WEBP image under 5 MB."
        : "Choose an MP4, WEBM, or MOV video under 50 MB.");
      return;
    }
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = URL.createObjectURL(nextFile);
    setPreviewUrl(previewUrlRef.current);
    setFile(nextFile);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await onSave(slot, file);
      clearSelection();
    } catch (saveError) {
      setError(saveError.message || "Unable to save this media.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setBusy(true);
    setError("");
    try {
      await onReset(slot.key);
      clearSelection();
    } catch (resetError) {
      setError(resetError.message || "Unable to reset this media.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="home-media-card">
      <div className="home-media-card-heading">
        <h3>{slot.title}</h3>
        <span className={`home-media-type home-media-type-${slot.type}`}>{slot.type}</span>
      </div>
      <div className="home-media-preview">
        {displayedUrl && slot.type === "image" ? (
          <img src={displayedUrl} alt={`Preview: ${slot.title}`} />
        ) : displayedUrl ? (
          <video src={displayedUrl} controls playsInline preload="metadata" />
        ) : (
          <p>No video set. The homepage will show its existing placeholder.</p>
        )}
      </div>
      <p className="home-media-status">
        {previewUrl ? "Unsaved selection" : isCustom ? "Custom media in use" : "Using bundled default"}
      </p>
      <label className="home-media-file-label">
        <span>{slot.type === "image" ? "Choose image" : "Choose video"}</span>
        <input
          type="file"
          accept={slot.type === "image" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm,video/quicktime"}
          onChange={selectFile}
          disabled={busy}
        />
      </label>
      {file && <p className="home-media-filename">{file.name}</p>}
      {error && <p className="home-media-error" role="alert">{error}</p>}
      <div className="home-media-actions">
        <button type="button" onClick={save} disabled={!file || busy}>
          {busy ? "Saving..." : "Save media"}
        </button>
        {isCustom && (
          <button type="button" className="home-media-reset" onClick={reset} disabled={busy}>
            Use default
          </button>
        )}
      </div>
    </article>
  );
}

function ProjectCoverCard({ project, onSave }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const previewUrlRef = useRef("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const currentUrl = apiAssetUrl(project.photos?.[0]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const selectFile = (event) => {
    const nextFile = event.target.files?.[0] || null;
    event.target.value = "";
    setError("");
    if (!nextFile) return;

    const extension = nextFile.name.split(".").pop()?.toLowerCase();
    if (!["jpg", "jpeg", "png", "webp"].includes(extension) || nextFile.size > 5 * 1024 * 1024) {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
      setPreviewUrl("");
      setFile(null);
      setError("Choose a JPG, PNG, or WEBP image under 5 MB.");
      return;
    }
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = URL.createObjectURL(nextFile);
    setPreviewUrl(previewUrlRef.current);
    setFile(nextFile);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await onSave(project, file);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
      setPreviewUrl("");
      setFile(null);
    } catch (saveError) {
      setError(saveError.message || "Unable to update this project image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="home-media-card project-cover-card">
      <div className="home-media-card-heading">
        <h3>{project.name || "Untitled project"}</h3>
        <span className="home-media-type home-media-type-image">project cover</span>
      </div>
      <div className="home-media-preview">
        {previewUrl || currentUrl ? (
          <img src={previewUrl || currentUrl} alt={`${project.name || "Project"} cover preview`} />
        ) : (
          <p>No cover image uploaded. The homepage will show its illustration fallback.</p>
        )}
      </div>
      <label className="home-media-file-label">
        <span>{currentUrl ? "Choose replacement" : "Choose cover image"}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={selectFile}
          disabled={busy}
        />
      </label>
      {file && <p className="home-media-filename">{file.name}</p>}
      {error && <p className="home-media-error" role="alert">{error}</p>}
      <div className="home-media-actions">
        <button type="button" onClick={save} disabled={!file || busy}>
          {busy ? "Saving..." : "Save cover image"}
        </button>
      </div>
    </article>
  );
}

export default function AdminHomeConfigurations({ accessToken }) {
  const [homeMedia, setHomeMedia] = useState({});
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mediaError, setMediaError] = useState("");
  const [projectsError, setProjectsError] = useState("");
  const [previewVersion, setPreviewVersion] = useState(0);
  const [siteStatsOpen, setSiteStatsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPage = async () => {
      const [mediaResult, projectsResult] = await Promise.allSettled([getHomeMedia(), getProjects()]);
      if (!active) return;
      if (mediaResult.status === "fulfilled") setHomeMedia(mediaResult.value);
      else setMediaError(mediaResult.reason.message || "Unable to load homepage media settings.");
      if (projectsResult.status === "fulfilled") setProjects(Array.isArray(projectsResult.value) ? projectsResult.value : []);
      else setProjectsError(projectsResult.reason.message || "Unable to load project cover images.");
      setLoading(false);
    };
    loadPage();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveMedia = async (slot, file) => {
    const updatedMedia = await saveHomeMediaSlot(slot, file, accessToken);
    setHomeMedia(updatedMedia);
    setPreviewVersion((version) => version + 1);
  };

  const handleResetMedia = async (slotKey) => {
    const updatedMedia = await resetHomeMediaSlot(slotKey, accessToken);
    setHomeMedia(updatedMedia);
    setPreviewVersion((version) => version + 1);
  };

  const handleSaveProjectCover = async (project, file) => {
    const result = await saveProjectCover(project.id, file, accessToken);
    setProjects((current) => current.map((item) => item.id === result.project.id ? result.project : item));
    setPreviewVersion((version) => version + 1);
  };

  return (
    <section className="admin-home-configurations">
      <div className="home-configurations-heading">
        <div>
          <p className="home-configurations-eyebrow">Website content</p>
          <h1>Home Configurations</h1>
          <p>Update homepage images, videos, and the Why Choose Us statistics, then preview the live page.</p>
        </div>
      </div>

      {/* Site Statistics — collapsible panel */}
      <div className={`home-config-accordion${siteStatsOpen ? " is-open" : ""}`}>
        <button
          type="button"
          className="home-config-accordion-trigger"
          aria-expanded={siteStatsOpen}
          onClick={() => setSiteStatsOpen((open) => !open)}
        >
          <div className="home-config-accordion-copy">
            <span className="home-configurations-eyebrow">Automation</span>
            <h2>Site Statistics</h2>
            <p>
              Years of Excellence, Assets Managed, Satisfied Investors, and Active Projects shown on the homepage.
              Turn automation on so numbers update from live data, or set them manually.
            </p>
          </div>
          <span className="home-config-accordion-chevron" aria-hidden="true">
            {siteStatsOpen ? "▾" : "▸"}
          </span>
        </button>
        {siteStatsOpen && (
          <div className="home-config-accordion-body">
            <SiteStatistics accessToken={accessToken} />
          </div>
        )}
      </div>

      <div className="home-configurations-preview">
        <div className="home-configurations-section-heading">
          <div>
            <h2>Homepage preview</h2>
            <p>Changes appear here after they are saved.</p>
          </div>
          <button type="button" onClick={() => setPreviewVersion((version) => version + 1)}>
            Refresh preview
          </button>
        </div>
        <iframe key={previewVersion} src="/" title="Live homepage preview" />
      </div>

      <div className="home-configurations-section-heading">
        <div>
          <h2>Homepage images and videos</h2>
          <p>Replace an item or restore its bundled default.</p>
        </div>
      </div>
      {loading ? (
        <p className="home-configurations-message" role="status">Loading homepage media...</p>
      ) : (
        <>
          {mediaError && <p className="home-configurations-message error" role="alert">{mediaError}</p>}
          <div className="home-media-grid">
            {HOME_MEDIA_SLOTS.map((slot) => (
              <MediaSlotCard
                key={slot.key}
                slot={slot}
                currentMedia={homeMedia[slot.key]}
                onSave={handleSaveMedia}
                onReset={handleResetMedia}
              />
            ))}
          </div>

          <div className="home-configurations-section-heading project-covers-heading">
            <div>
              <h2>Featured project cover images</h2>
              <p>These are the project photos shown on the homepage. Other project media remains in Projects.</p>
            </div>
          </div>
          {projectsError ? (
            <p className="home-configurations-message error" role="alert">{projectsError}</p>
          ) : projects.length > 0 ? (
            <div className="home-media-grid">
              {projects.map((project) => (
                <ProjectCoverCard
                  key={project.id}
                  project={project}
                  onSave={handleSaveProjectCover}
                />
              ))}
            </div>
          ) : (
            <p className="home-configurations-message">There are no projects to configure.</p>
          )}
        </>
      )}
    </section>
  );
}
