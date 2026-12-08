#!/usr/bin/env python3
"""Leak check for the public demo. Scans every file in the repo or a live base URL. Prints file:line and the matched
PATTERN NAME only, never the matched text of secret patterns. Exit 1 on any finding."""
import re, sys, pathlib, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
# Generic patterns are public. Private deny patterns (names, places, private hosts, private feature names)
# live in tools/denylist.local.txt, which is git-ignored: one "label<TAB>regex" per line.
PATTERNS = {
  "email": r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "phone": r"\b\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b",
  "ipv4": r"(?<![\d.\-])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.])", "drive-id": r"\b1[A-Za-z0-9_-]{32,}\b",
  "api-key": r"xai-[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_|-----BEGIN [A-Z ]*PRIVATE KEY|AIza[0-9A-Za-z_-]{30,}|xox[abp]-|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}",
}
_DENY = ROOT / "tools" / "denylist.local.txt"
if _DENY.exists():
    for _ln in _DENY.read_text().splitlines():
        if "\t" in _ln and not _ln.startswith("#"):
            _k, _v = _ln.split("\t", 1); PATTERNS[_k] = _v
else:
    print("note: tools/denylist.local.txt not found; running generic patterns only", file=sys.stderr)
# Allowed on purpose: author credit, and the requested architecture explainer on the About page.
ALLOW = [r"Everett Clary", r"Onyxia", r"Black Dragonfly"]
ARCH = ["Everett Clary", "Onyxia", "Black Dragonfly", "The Heart of Eve", "Heart of Eve", "Inner Monologue", "Lounge", "memory notes", "Eve", "public.ourfamilycommons.com"]
ALLOW_FILES = {"site/index.html": ["Everett Clary"], "site/app.js": ["Everett Clary", "Onyxia", "Black Dragonfly"],
               "tests/e2e.py": ["Onyxia", "Black Dragonfly"], "README.md": ARCH, "REFERENCES.md": ARCH, "ABOUT.md": ["Everett Clary"]}
ALLOW_PREFIX = {"docs/": ARCH}
SKIP_DIRS = {".git", "__pycache__", "screens", "node_modules"}
SKIP_FILES = {"leak_check.py", "denylist.local.txt"}  # the pattern list itself
def scan_text(label, text, allowed):
    hits = []
    for i, line in enumerate(text.splitlines(), 1):
        work = line
        for a in allowed: work = work.replace(a, "")
        for name, pat in PATTERNS.items():
            for m in re.finditer(pat, work):
                v = m.group(0)
                if name == "ipv4" and (v.startswith("127.") or v == "0.0.0.0" or v.count(".") == 3 and all(len(x) <= 3 for x in v.split(".")) and re.match(r"^\d+\.\d+\.\d+\.\d+$", v) and v.startswith("2026.")): continue
                if name == "email" and v.endswith((".png", ".js")): continue
                shown = "<redacted>" if name in ("email", "phone", "ipv4", "drive-id", "api-key") else v
                hits.append(f"{label}:{i}: {name}: {shown}")
    return hits
def scan_files(paths):
    out = []
    for p in paths:
        rel = str(p.relative_to(ROOT))
        if p.suffix in (".png", ".jpg", ".gif", ".webp", ".ico", ".woff2", ".woff", ".ttf", ".mp4"): continue
        allowed = ALLOW_FILES.get(rel) or next((v for k, v in ALLOW_PREFIX.items() if rel.startswith(k)), [])
        text = p.read_text(errors="replace")
        if rel == "site/icons.js": text = re.sub(r'd=\\"[^\\"]*\\"', 'd=\\"\\"', text)  # SVG path numbers only
        out += scan_text(rel, text, allowed)
    return out
def walk(base):
    for p in sorted(base.rglob("*")):
        if p.is_file() and not (set(p.relative_to(ROOT).parts) & SKIP_DIRS) and p.name not in SKIP_FILES: yield p
def scan_url(base):
    import json
    out = []
    files = ["/", "/index.html", "/app.js", "/styles.css", "/data/fixtures.json", "/robots.txt", "/404.html", "/does-not-exist", "/.git/config", "/data/", "/app.js.map"]
    for f in files:
        try:
            r = urllib.request.urlopen(urllib.request.Request(base + f, headers={"User-Agent": "leak-check"}), timeout=20); body, hdrs, code = r.read().decode(errors="replace"), r.headers, r.status
        except urllib.error.HTTPError as e: body, hdrs, code = e.read().decode(errors="replace"), e.headers, e.code
        allowed = ["Everett Clary", "Onyxia", "Black Dragonfly"] if f in ("/", "/index.html", "/app.js") else []
        out += scan_text(f"{base}{f} [body {code}]", body, allowed)
        out += scan_text(f"{base}{f} [headers]", "\n".join(f"{k}: {v}" for k, v in hdrs.items() if k.lower() not in ("date",)), [])
        if f in ("/.git/config", "/app.js.map") and code == 200 and "<title>Not found" not in body: out.append(f"{base}{f}: exposed ({code})")
    return out
if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1].startswith("http"): hits = scan_url(sys.argv[1].rstrip("/"))
    else: hits = scan_files(walk(ROOT))
    print("\n".join(hits) if hits else "LEAK CHECK: 0 findings"); sys.exit(1 if hits else 0)
