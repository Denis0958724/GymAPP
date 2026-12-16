# -*- coding: utf-8 -*-
"""UI Consistency Checker for GymAPP design system (#11) and 60+ guidelines."""

import argparse
import functools
import json
import os
import re
import subprocess
import sys
import threading
from html.parser import HTMLParser
from http.server import HTTPServer, SimpleHTTPRequestHandler

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]

MANDATORY_DISCLAIMER = "Контент про вправи демонстраційний, це не медична порада"
MANDATORY_PRIVACY = "Політика конфіденційності"

FORBIDDEN_PATTERNS = [
    ("hex #fff/#ffffff", re.compile(r"#fff(?:fff)?\b", re.IGNORECASE)),
    ("css word white", re.compile(r"\bwhite\b", re.IGNORECASE)),
    ("rgb(255", re.compile(r"rgb\(\s*255", re.IGNORECASE)),
    ("gradient", re.compile(r"gradient\(", re.IGNORECASE)),
    ("box-shadow", re.compile(r"box-shadow", re.IGNORECASE)),
    ("text-shadow", re.compile(r"text-shadow", re.IGNORECASE)),
    ("backdrop-filter", re.compile(r"backdrop-filter", re.IGNORECASE)),
    ("blur(", re.compile(r"blur\(", re.IGNORECASE)),
    ("border-left", re.compile(r"border-left", re.IGNORECASE)),
    ("Inter/Geist/Space Grotesk", re.compile(r"\b(Inter|Geist|Space Grotesk)\b")),
    ("lucide", re.compile(r"lucide", re.IGNORECASE)),
    ("sparkles", re.compile(r"sparkle", re.IGNORECASE)),
    ("em-dash", re.compile(r"\u2014")),
    ("checkmark", re.compile(r"\u2713")),
    (
        "border-radius >= 24px or pill",
        re.compile(
            r"border-radius\s*:\s*(?:[2-9][4-9]px|[3-9]\dpx|\d{3,}px|999px|50%)",
            re.IGNORECASE,
        ),
    ),
]

EMOJI_RE = re.compile(
    "[\U0001F300-\U0001F9FF\U00002600-\U000027BF\U0001FA70-\U0001FAFF]+",
    flags=re.UNICODE,
)


def find_browser():
    for path in CHROME_CANDIDATES:
        if os.path.exists(path):
            return path
    return None


def hex_to_rgb(hex_str):
    h = hex_str.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def rel_luminance(rgb):
    def chan(v):
        s = v / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    r, g, b = (chan(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast_ratio(hex1, hex2):
    l1 = rel_luminance(hex_to_rgb(hex1))
    l2 = rel_luminance(hex_to_rgb(hex2))
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


class IconAndCopyParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.html_lang = None
        self.interactive_stack = []
        self.svg_stack = []
        self.icon_issues = []

    def handle_starttag(self, tag, attrs):
        attr_map = dict(attrs)
        if tag == "html":
            self.html_lang = attr_map.get("lang")
        if tag in ("a", "button"):
            self.interactive_stack.append({"tag": tag, "text": [], "has_icon": False})
        if tag == "svg" and "icon" in (attr_map.get("class") or "").split():
            self.svg_stack.append(attr_map)
            if attr_map.get("aria-hidden") != "true":
                self.icon_issues.append("SVG .icon missing aria-hidden='true'")
            if self.interactive_stack:
                self.interactive_stack[-1]["has_icon"] = True

    def handle_endtag(self, tag):
        if tag == "svg" and self.svg_stack:
            self.svg_stack.pop()
        if tag in ("a", "button") and self.interactive_stack:
            node = self.interactive_stack.pop()
            if node["has_icon"]:
                txt = "".join(node["text"]).strip()
                if not txt:
                    self.icon_issues.append(f"Icon-only <{node['tag']}> without text label")

    def handle_data(self, data):
        if self.interactive_stack and not self.svg_stack:
            self.interactive_stack[-1]["text"].append(data)


def parse_css_tokens(css_text):
    tokens = {}
    m_root = re.search(r":root\s*\{([^}]*)\}", css_text, re.DOTALL)
    if m_root:
        for m in re.finditer(r"(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;", m_root.group(1)):
            tokens[m.group(1)] = m.group(2).upper()
    hc_tokens = dict(tokens)
    m_hc = re.search(r"\.phone-frame--high-contrast\s*\{([^}]*)\}", css_text, re.DOTALL)
    if m_hc:
        for m in re.finditer(r"(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;", m_hc.group(1)):
            hc_tokens[m.group(1)] = m.group(2).upper()
    return tokens, hc_tokens


def audit_static(target_dir):
    findings = []
    files = sorted(f for f in os.listdir(target_dir) if f.endswith((".html", ".css")))
    css_path = os.path.join(target_dir, "styles.css")
    css_text = open(css_path, encoding="utf-8").read() if os.path.exists(css_path) else ""

    for fname in files:
        fpath = os.path.join(target_dir, fname)
        text = open(fpath, encoding="utf-8").read()
        lines = text.splitlines()

        for label, pat in FORBIDDEN_PATTERNS:
            for idx, line in enumerate(lines, 1):
                if pat.search(line):
                    findings.append(
                        {"severity": "P1", "type": "prohibition", "file": fname, "line": idx, "detail": f"Forbidden {label}: {line.strip()[:80]}"}
                    )

        if EMOJI_RE.search(text):
            findings.append({"severity": "P1", "type": "prohibition", "file": fname, "line": 0, "detail": "Forbidden emoji detected"})

        cleaned = text.replace(MANDATORY_DISCLAIMER, "")
        if re.search(r"це не\s+[^,.<>]+,\s*(?:а\s+|це\s+)", cleaned, re.IGNORECASE):
            findings.append({"severity": "P2", "type": "copy", "file": fname, "line": 0, "detail": "Forbidden 'це не X, це Y' phrasing"})

        if fname.endswith(".html"):
            if MANDATORY_DISCLAIMER not in text:
                findings.append({"severity": "P1", "type": "mandatory", "file": fname, "line": 0, "detail": "Missing mandatory disclaimer"})
            if MANDATORY_PRIVACY not in text:
                findings.append({"severity": "P1", "type": "mandatory", "file": fname, "line": 0, "detail": "Missing privacy policy link"})

            parser = IconAndCopyParser()
            parser.feed(text)
            if parser.html_lang != "uk":
                findings.append({"severity": "P2", "type": "a11y", "file": fname, "line": 1, "detail": f"html lang={parser.html_lang!r} != 'uk'"})
            for iss in parser.icon_issues:
                findings.append({"severity": "P1", "type": "icons", "file": fname, "line": 0, "detail": iss})

            for idx, line in enumerate(lines, 1):
                for m in re.finditer(r'style="([^"]+)"', line):
                    val = m.group(1).strip()
                    if re.fullmatch(r"width\s*:\s*\d+(?:\.\d+)?%\s*;?", val):
                        continue
                    findings.append(
                        {"severity": "P2", "type": "token-drift", "file": fname, "line": idx, "detail": f"Inline style bypasses design tokens: style=\"{val}\""}
                    )

    # Check raw hex in styles.css outside :root, .phone-frame--high-contrast, and comments
    if css_text:
        scrubbed = re.sub(r"/\*.*?\*/", "", css_text, flags=re.DOTALL)
        scrubbed = re.sub(r":root\s*\{[^}]*\}", "", scrubbed, flags=re.DOTALL)
        scrubbed = re.sub(r"\.phone-frame--high-contrast\s*\{[^}]*\}", "", scrubbed, flags=re.DOTALL)
        for m in re.finditer(r"#[0-9a-fA-F]{3,6}\b", scrubbed):
            findings.append(
                {"severity": "P2", "type": "token-drift", "file": "styles.css", "line": 0, "detail": f"Raw hex outside token definitions: {m.group(0)}"}
            )

    tokens, hc_tokens = parse_css_tokens(css_text)
    pairs = [
        ("Primary text on screen", "--text-primary", "--bg-screen", tokens),
        ("Primary text on card", "--text-primary", "--bg-card", tokens),
        ("Secondary text on screen", "--text-secondary", "--bg-screen", tokens),
        ("Secondary text on card", "--text-secondary", "--bg-card", tokens),
        ("Secondary text on secondary", "--text-secondary", "--bg-secondary", tokens),
        ("Light text on green CTA", "--text-on-accent", "--accent-green", tokens),
        ("Light text on terracotta CTA", "--text-on-accent", "--accent-terracotta", tokens),
        ("Green text on green tint", "--accent-green", "--bg-green-tint", tokens),
        ("Terracotta active on tint", "--accent-terracotta-active", "--bg-terracotta-tint", tokens),
        ("Skeleton fill on card", "--bg-skeleton", "--bg-card", tokens),
        ("High-contrast text on card", "--text-primary", "--bg-card", hc_tokens),
        ("High-contrast secondary on card", "--text-secondary", "--bg-card", hc_tokens),
        ("High-contrast light on green", "--text-on-accent", "--accent-green", hc_tokens),
    ]
    contrast_table = []
    for label, fg_k, bg_k, tok in pairs:
        if fg_k in tok and bg_k in tok:
            ratio = contrast_ratio(tok[fg_k], tok[bg_k])
            if label == "Skeleton fill on card":
                status = "PASS (>=1.5 non-text)" if ratio >= 1.5 else "LOW"
            else:
                status = "AAA" if ratio >= 7.0 else ("AA" if ratio >= 4.5 else "FAIL")
                if ratio < 4.5:
                    findings.append({"severity": "P1", "type": "contrast", "file": "styles.css", "line": 0, "detail": f"{label} contrast {ratio:.2f}:1 < 4.5:1"})
            contrast_table.append({"label": label, "fg": tok[fg_k], "bg": tok[bg_k], "ratio": round(ratio, 2), "grade": status})

    return files, findings, contrast_table


def audit_browser(target_dir, screenshots_dir=None):
    chrome = find_browser()
    if not chrome:
        return {"error": "No headless Chromium/Edge found"}

    html_files = sorted(f for f in os.listdir(target_dir) if f.endswith(".html"))
    mobile_pages = [f for f in html_files if f != "index.html"]

    frames_html = "\n".join(
        f'<iframe data-page="{f}" src="/{f}" width="375" height="667"></iframe>' for f in mobile_pages
    )
    harness = f"""<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"></head><body>
{frames_html}
<iframe data-page="index.html" src="/index.html" width="1280" height="900"></iframe>
<pre id="out"></pre>
<script>
window.addEventListener('load', () => {{
  const out = {{}};
  for (const fr of document.querySelectorAll('iframe')) {{
    const page = fr.dataset.page;
    const doc = fr.contentDocument;
    const win = fr.contentWindow;
    const overflow = doc.documentElement.scrollWidth - doc.documentElement.clientWidth;
    const scope = page === 'index.html' ? doc.body : (doc.querySelector('.phone-frame') || doc.body);
    const btns = Array.from(scope.querySelectorAll('.btn, .review-nav-link')).map(el => {{
      const r = el.getBoundingClientRect();
      const cs = win.getComputedStyle(el);
      return {{t: el.innerText.trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), r: cs.borderTopLeftRadius}};
    }}).filter(x => x.w > 0);
    const smallBtns = btns.filter(x => x.w < 56 || x.h < 56);
    const badBtnRadii = btns.filter(x => x.r !== '10px');

    let minFont = 999;
    let minFontText = '';
    const walker = doc.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {{
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const el = node.parentElement;
      if (!el || el.closest('[aria-hidden="true"]') || el.closest('svg')) continue;
      const fs = parseFloat(win.getComputedStyle(el).fontSize);
      if (fs < minFont) {{ minFont = fs; minFontText = node.nodeValue.trim().slice(0, 35); }}
    }}

    let ctaBottom = null;
    if (page === 'screen-1-home.html' || page === 'screen-2-home-progress.html') {{
      const cta = doc.querySelector('.plan-cta-wrap .btn-primary');
      if (cta) ctaBottom = Math.round(cta.getBoundingClientRect().bottom);
    }}

    out[page] = {{
      overflow,
      minFontPx: minFont,
      minFontSample: minFontText,
      smallBtns,
      badBtnRadii,
      ctaBottom
    }};
  }}
  document.getElementById('out').textContent = JSON.stringify(out, null, 2);
}});
</script></body></html>"""

    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path == "/__ui_audit_harness.html":
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write(harness.encode("utf-8"))
                return
            if self.path.startswith("/__shot?"):
                from urllib.parse import parse_qs, urlparse
                qs = parse_qs(urlparse(self.path).query)
                pg = qs.get("p", ["screen-1-home.html"])[0]
                w = int(qs.get("w", ["375"])[0])
                h = int(qs.get("h", ["667"])[0])
                shot_doc = f'<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;"><iframe src="/{pg}" width="{w}" height="{h}" style="border:0;display:block;"></iframe></body></html>'
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write(shot_doc.encode("utf-8"))
                return
            super().do_GET()

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=target_dir, **kwargs)

        def log_message(self, format, *args):
            pass

    httpd = HTTPServer(("127.0.0.1", 0), Handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        dom = subprocess.check_output(
            [chrome, "--headless=new", "--disable-gpu", "--virtual-time-budget=3500", "--dump-dom", f"http://127.0.0.1:{port}/__ui_audit_harness.html"],
            text=True, encoding="utf-8", timeout=30
        )
        m = re.search(r'<pre id="out">(.*?)</pre>', dom, re.DOTALL)
        metrics = json.loads(m.group(1)) if m else {}

        if screenshots_dir:
            abs_shots = os.path.abspath(screenshots_dir)
            os.makedirs(abs_shots, exist_ok=True)
            shots = [
                ("__shot?p=screen-1-home.html&w=375&h=667", 540, 760, 375, 667, "01-audit-home-375.png"),
                ("__shot?p=screen-4-workout.html&w=375&h=860", 540, 960, 375, 860, "02-audit-workout-375.png"),
                ("index.html", 1280, 960, 1280, 900, "03-audit-index-1280.png"),
            ]
            for page, ww, wh, cw, ch, out_name in shots:
                out_png = os.path.join(abs_shots, out_name)
                raw_png = out_png + ".raw.png"
                subprocess.run(
                    [chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", f"--window-size={ww},{wh}", "--virtual-time-budget=3000", f"--screenshot={raw_png}", f"http://127.0.0.1:{port}/{page}"],
                    check=True, capture_output=True, timeout=25
                )
                ps = (
                    "Add-Type -AssemblyName System.Drawing; "
                    f"$src = [System.Drawing.Bitmap]::FromFile('{raw_png}'); "
                    f"$w = [Math]::Min({cw}, $src.Width); $h = [Math]::Min({ch}, $src.Height); "
                    "$dst = $src.Clone((New-Object System.Drawing.Rectangle(0,0,$w,$h)), $src.PixelFormat); "
                    "$src.Dispose(); "
                    f"$dst.Save('{out_png}', [System.Drawing.Imaging.ImageFormat]::Png); "
                    "$dst.Dispose(); "
                    f"Remove-Item -Force '{raw_png}'"
                )
                subprocess.run(["powershell", "-NoProfile", "-Command", ps], check=True, capture_output=True)
        return metrics
    finally:
        httpd.shutdown()
        httpd.server_close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("target_dir", nargs="?", default="design")
    ap.add_argument("--screenshots", default=None)
    ap.add_argument("--json-out", default=None)
    args = ap.parse_args()

    files, findings, contrast_table = audit_static(args.target_dir)
    browser_metrics = audit_browser(args.target_dir, args.screenshots)

    for page, m in browser_metrics.items():
        if isinstance(m, dict):
            if m.get("overflow", 0) != 0:
                findings.append({"severity": "P1", "type": "overflow", "file": page, "line": 0, "detail": f"Horizontal overflow {m['overflow']}px"})
            if m.get("minFontPx", 99) < 17:
                findings.append({"severity": "P2", "type": "typography", "file": page, "line": 0, "detail": f"Computed font-size {m['minFontPx']}px < 17px on {m['minFontSample']!r}"})
            if m.get("smallBtns"):
                findings.append({"severity": "P1", "type": "touch-target", "file": page, "line": 0, "detail": f"Buttons < 56px: {m['smallBtns']}"})
            if m.get("badBtnRadii"):
                findings.append({"severity": "P2", "type": "geometry", "file": page, "line": 0, "detail": f"Button border-radius != 10px: {m['badBtnRadii']}"})
            if m.get("ctaBottom") and m["ctaBottom"] > 667:
                findings.append({"severity": "P1", "type": "above-fold", "file": page, "line": 0, "detail": f"Primary CTA bottom {m['ctaBottom']}px > 667px"})

    report = {
        "files_checked": files,
        "findings_count": len(findings),
        "findings": findings,
        "contrast_table": contrast_table,
        "browser_metrics": browser_metrics,
    }
    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=2)

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
