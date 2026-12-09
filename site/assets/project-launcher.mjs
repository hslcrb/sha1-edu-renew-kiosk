import { catalogFromPaths, catalogFromTree, foregroundFor, encodePath } from "./project-catalog.mjs";

const REPO_PATH = "hslcrb/sha1-edu-renew-kiosk";
const REPO = "https://github.com/" + REPO_PATH;
const API = "https://api.github.com/repos/" + REPO_PATH + "/git/trees/main?recursive=1";
const CACHE_KEY = "ax-hanbom:project-tree:v2:" + REPO_PATH;
const CACHE_TTL = 60_000;
const MARK = "M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656";
const list = document.querySelector(".proposal-list");
const status = document.querySelector(".catalog-status");

// Preserve checked-in demo links as a no-API fallback, including other agents' additions.
const fallbackPaths = [...list.querySelectorAll("a.proposal-link[href]")].flatMap(anchor => {
  const href = anchor.dataset.catalogPath || anchor.getAttribute("href");
  if (!href || /^(?:[a-z]+:|\/|#)/i.test(href)) return [];
  try { return ["site/" + decodeURIComponent(href.split(/[?#]/)[0].replace(/^\.\//, ""))]; }
  catch { return []; }
});

function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function mark() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("github-mark");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", MARK);
  svg.append(path);
  return svg;
}

function link(className, title, href, key, external = false) {
  const anchor = node("a", className);
  anchor.href = href;
  anchor.dataset.focusKey = key;
  if (external) {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.setAttribute("aria-label", title + " (새 탭)");
  }
  anchor.append(mark(), node("span", "pill-label", title));
  const arrow = node("span", "pill-arrow", external ? "↗" : "→");
  arrow.setAttribute("aria-hidden", "true");
  anchor.append(arrow);
  return anchor;
}

let fingerprint;
function render(projects) {
  const next = JSON.stringify(projects);
  if (fingerprint === next) return;
  fingerprint = next;
  const opened = new Set([...list.querySelectorAll("details[open]")].map(el => el.dataset.project));
  const focus = list.contains(document.activeElement) ? document.activeElement.dataset.focusKey : undefined;
  const fragment = document.createDocumentFragment();
  for (const project of projects) {
    const detail = node("details", "project-group");
    detail.dataset.project = project.key;
    detail.open = opened.has(project.key);
    detail.style.setProperty("--project-accent", project.accent);
    detail.style.setProperty("--project-foreground", foregroundFor(project.accent));

    const summary = node("summary", "project-pill");
    summary.dataset.focusKey = "project:" + project.key;
    const copy = node("span", "project-copy");
    copy.append(node("strong", "", project.title));
    if (project.description) copy.append(node("small", "", project.description));
    const end = node("span", "project-end");
    end.append(node("span", "project-count", project.stages.length ? project.stages.length + "개 시안" : "프로젝트"));
    const chevron = node("span", "project-chevron", "⌄");
    chevron.setAttribute("aria-hidden", "true");
    end.append(chevron);
    summary.append(mark(), copy, end);
    detail.append(summary);

    const panel = node("div", "project-stages");
    if (project.landingPath) panel.append(link("stage-pill", "프로젝트 열기", "./" + encodePath(project.landingPath.replace(/index\.html$/i,"")), "landing:" + project.key));
    for (const stage of project.stages) {
      panel.append(link("stage-pill", stage.label, "./" + encodePath(stage.path), "stage:" + stage.path));
    }
    const source = !project.isFolder && project.stages.length === 1
      ? REPO + "/blob/main/site/" + encodePath(project.stages[0].path)
      : REPO + "/tree/main/" + encodePath(project.sourcePath);
    panel.append(link("stage-pill source-pill", "GitHub 소스 보기", source, "source:" + project.key, true));
    detail.append(panel);
    fragment.append(detail);
  }
  if (!projects.length) fragment.append(node("p", "catalog-empty", "현재 공개된 프로젝트가 없습니다."));
  list.replaceChildren(fragment);
  if (focus) {
    [...list.querySelectorAll("[data-focus-key]")].find(el => el.dataset.focusKey === focus)?.focus({preventScroll:true});
  }
}

function readCache() {
  try {
    const entry = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (!entry || !Number.isFinite(entry.time)) return null;
    return {time:entry.time, projects:catalogFromTree(entry.tree)};
  } catch { return null; }
}

function writeCache(tree) {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({time:Date.now(), tree})); }
  catch { /* Storage can be blocked or full; live list remains usable. */ }
}

async function load() {
  const cached = readCache();
  const fallback = catalogFromPaths(fallbackPaths);
  render(cached?.projects ?? fallback);
  if (cached && Date.now() - cached.time < CACHE_TTL) {
    status.textContent = cached.projects.length + "개 프로젝트 · GitHub 목록";
    return;
  }
  status.textContent = "GitHub 프로젝트 목록을 확인하고 있습니다.";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const response = await fetch(API, {headers:{Accept:"application/vnd.github+json"}, signal:controller.signal, cache:"no-cache"});
    if (!response.ok) throw new Error("GitHub HTTP " + response.status);
    const tree = await response.json();
    const projects = catalogFromTree(tree);
    writeCache(tree);
    render(projects);
    status.textContent = projects.length + "개 프로젝트 · GitHub 목록";
  } catch {
    status.textContent = (cached ? cached.projects.length : fallback.length) + "개 프로젝트 · 저장된 목록 (GitHub 연결 불가)";
  } finally {
    clearTimeout(timer);
  }
}

load();
