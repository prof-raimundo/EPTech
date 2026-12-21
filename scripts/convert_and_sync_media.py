import argparse
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path
from PIL import Image

ROOT_DIR = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT_DIR / "src" / "content"
MEDIA_DIR = ROOT_DIR / "public" / "media"
DOCS_DIR = ROOT_DIR / "docs"

DEFAULT_MAX_SIDE = 2200
RASTER_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def strip_accents(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", s or "") if not unicodedata.combining(c))


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", strip_accents(s).lower()).strip()


def tokenize(s: str) -> set:
    stop = {"de", "da", "do", "das", "dos", "e", "em", "na", "no", "para", "por", "com", "a", "o", "os", "as", "aula", "infografico", "ilustracao", "figura", "descricao", "textual", "detalhada", "contextualizada"}
    return {w for w in re.findall(r"[a-z0-9]+", norm(s)) if len(w) >= 3 and w not in stop}


def build_slot_catalog(disc_id: str) -> list:
    disc_content = CONTENT_DIR / disc_id
    slots = []
    for aula_file in sorted(disc_content.glob("aula-*.json")):
        d = json.loads(aula_file.read_text(encoding="utf-8"))
        aula_num = d["ordem"]
        rv_idx = 0
        for b in d.get("blocos", []):
            if b.get("tipo") != "recurso-visual":
                continue
            rv_idx += 1
            title = b.get("titulo", "")
            det0 = b.get("detalhes", [""])[0] if b.get("detalhes") else ""
            full_t = f"{title} {det0}"
            kind_match = re.search(r"(infografico|ilustracao|mapa conceitual|fluxograma)\s*(\d*)", norm(title))
            kind_tag = f"{kind_match.group(1)} {kind_match.group(2)}".strip() if kind_match else ""
            slots.append({
                "aula": aula_num,
                "rv_idx": rv_idx,
                "stem": f"aula-{aula_num:02d}-rv-{rv_idx:02d}",
                "title": title,
                "kind_tag": kind_tag,
                "tokens": tokenize(full_t),
            })
    return slots


def match_filename_to_slot(filename: str, slots: list, used_stems: set):
    stem_raw = Path(filename).stem
    # 1. Padrão direto: aula-XX-rv-YY
    m_direct = re.search(r"aula[_\-]?(\d{1,2})[_\-]?rv[_\-]?(\d{1,2})", stem_raw, re.I)
    if m_direct:
        target = f"aula-{int(m_direct.group(1)):02d}-rv-{int(m_direct.group(2)):02d}"
        for s in slots:
            if s["stem"] == target:
                return s

    # 2. Padrão humano: "Aula 02 — Infográfico 2 — Fluxo de Decisão..."
    fn = norm(stem_raw)
    m_aula = re.search(r"aula\s*0?(\d{1,2})\b", fn)
    aula_hint = int(m_aula.group(1)) if m_aula else None
    m_kind = re.search(r"(infografico|ilustracao|mapa conceitual|fluxograma)\s*(\d*)", fn)
    kind_hint = f"{m_kind.group(1)} {m_kind.group(2)}".strip() if m_kind else ""
    file_tokens = tokenize(stem_raw)

    best_slot = None
    best_score = -1.0

    for s in slots:
        score = 0.0
        overlap = len(file_tokens & s["tokens"])
        score += overlap * 3.0

        if aula_hint is not None and s["aula"] == aula_hint:
            score += 6.0
        elif aula_hint is not None and abs(s["aula"] - aula_hint) == 1 and overlap >= 3:
            # Permite capturar arquivos com número de aula trocado por 1 (ex.: Aula 15 -> Cadeia de Responsabilidade da Aula 16)
            score += 4.5

        if kind_hint and s["kind_tag"] == kind_hint:
            score += 5.0
        elif kind_hint and s["kind_tag"].startswith(kind_hint.split()[0]):
            score += 2.0

        if s["stem"] in used_stems:
            score -= 10.0

        if score > best_score:
            best_score = score
            best_slot = s

    if best_slot and best_score >= 7.0:
        return best_slot
    return None


def convert_to_webp_preserving_aspect(src: Path, dest_webp: Path, max_side: int = DEFAULT_MAX_SIDE, quality: int = 90) -> str:
    """Converte para WebP de alta nitidez preservando 100% a proporção natural da imagem (zero recorte)."""
    with Image.open(src) as im:
        orig_w, orig_h = im.size
        rgb = im.convert("RGB")
        if max_side and max(orig_w, orig_h) > max_side:
            rgb.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        dest_webp.parent.mkdir(parents=True, exist_ok=True)
        rgb.save(dest_webp, format="WEBP", quality=quality, method=6)
        new_w, new_h = rgb.size
        size_kb = dest_webp.stat().st_size // 1024
        orig_kb = src.stat().st_size // 1024
        return f"{orig_w}×{orig_h} ({orig_kb} KB) → {new_w}×{new_h} WebP ({size_kb} KB)"


def ingest_inbox(inbox_dir: Path, disc_id: str, max_side: int, quality: int, clean_old: bool = True) -> int:
    if not inbox_dir.exists():
        print(f"Pasta de entrada não encontrada: {inbox_dir}")
        return 0

    disc_media_dir = MEDIA_DIR / disc_id
    disc_media_dir.mkdir(parents=True, exist_ok=True)
    slots = build_slot_catalog(disc_id)
    used_stems = set()
    imported = 0

    for f in sorted(inbox_dir.iterdir()):
        if not f.is_file() or f.suffix.lower() not in RASTER_EXTS:
            continue
        if f.name.startswith("_"):
            continue
        slot = match_filename_to_slot(f.name, slots, used_stems)
        if not slot:
            print(f"  [SEM CORRESPONDÊNCIA] {f.name}")
            continue
        used_stems.add(slot["stem"])
        dest_webp = disc_media_dir / f"{slot['stem']}.webp"
        info = convert_to_webp_preserving_aspect(f, dest_webp, max_side=max_side, quality=quality)
        if clean_old:
            for ext in (".svg", ".jpg", ".jpeg", ".png"):
                old = disc_media_dir / f"{slot['stem']}{ext}"
                if old.exists():
                    old.unlink()
        print(f"  [OK] {slot['stem']}.webp ← {f.name}  ({info})")
        imported += 1

    print(f"Total importado da inbox: {imported} imagens.")
    return imported


def generate_migration_report(disc_id: str) -> Path:
    disc_content = CONTENT_DIR / disc_id
    disc_media = MEDIA_DIR / disc_id
    report_path = DOCS_DIR / f"media-migration-report-{disc_id}.md"

    rows = []
    official_count = 0
    legacy_jpg = 0
    legacy_svg = 0
    missing = 0

    for aula_file in sorted(disc_content.glob("aula-*.json")):
        d = json.loads(aula_file.read_text(encoding="utf-8"))
        aula_num = d["ordem"]
        rv_idx = 0
        for b in d.get("blocos", []):
            if b.get("tipo") != "recurso-visual":
                continue
            rv_idx += 1
            stem = f"aula-{aula_num:02d}-rv-{rv_idx:02d}"
            webp_p = disc_media / f"{stem}.webp"
            png_p = disc_media / f"{stem}.png"
            jpg_p = disc_media / f"{stem}.jpg"
            svg_p = disc_media / f"{stem}.svg"

            if webp_p.exists():
                with Image.open(webp_p) as im:
                    w, h = im.size
                orient = "Retrato" if h > w else "Paisagem"
                status = f"✅ Oficial WebP ({w}×{h} · {orient} · {webp_p.stat().st_size // 1024} KB)"
                official_count += 1
            elif png_p.exists():
                with Image.open(png_p) as im:
                    w, h = im.size
                orient = "Retrato" if h > w else "Paisagem"
                status = f"✅ Oficial PNG ({w}×{h} · {orient} · {png_p.stat().st_size // 1024} KB)"
                official_count += 1
            elif jpg_p.exists():
                status = "🔄 Provisório JPG (aguardando novo padrão)"
                legacy_jpg += 1
            elif svg_p.exists():
                status = "🔄 Provisório SVG (aguardando novo padrão)"
                legacy_svg += 1
            else:
                status = "❌ Ausente"
                missing += 1

            short_title = re.sub(r"\s*\(Descri[çc][ãa]o Textual[^)]*\)", "", b.get("titulo", ""), flags=re.I)[:64]
            rows.append(f"| {aula_num:02d} | `{stem}` | {short_title} | {status} |")

    total = official_count + legacy_jpg + legacy_svg + missing
    lines = [
        f"# Relatório de Migração Visual (Padrão Editorial Oficial · Proporção Natural) — `{disc_id}`",
        "",
        f"- **Total de recursos visuais nas 40 aulas:** {total}",
        f"- **No padrão oficial (WebP/PNG em proporção natural):** **{official_count}/{total}**",
        f"- **Provisórios aguardando geração (Aulas 16–40):** {legacy_jpg + legacy_svg} ({legacy_jpg} JPG + {legacy_svg} SVG)",
        f"- **Ausentes:** {missing}",
        "",
        "> **Regra de proporção:** nenhuma imagem sofre recorte rígido; cada recurso preserva sua orientação natural (paisagem ou retrato) e máxima nitidez em WebP otimizado.",
        "",
        "| Aula | ID do Recurso | Título | Status Atual |",
        "| :---: | :--- | :--- | :--- |",
        *rows,
        "",
    ]
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    report_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Relatório salvo em {report_path} ({official_count}/{total} no padrão oficial).")
    return report_path


def main():
    parser = argparse.ArgumentParser(
        description="Importa imagens por nome automático ou aula-XX-rv-YY, otimiza em WebP preservando 100% da proporção natural e sincroniza os JSONs."
    )
    parser.add_argument("--disciplina", default="introdia", help="ID da disciplina (padrão: introdia)")
    parser.add_argument("--inbox", type=Path, help="Pasta com imagens novas para importar e mapear automaticamente")
    parser.add_argument("--max-side", type=int, default=DEFAULT_MAX_SIDE, help=f"Lado maior máximo preservando proporção (0 = sem limite; padrão: {DEFAULT_MAX_SIDE})")
    parser.add_argument("--quality", type=int, default=90, help="Qualidade WebP (padrão: 90)")
    parser.add_argument("--skip-build-curriculum", action="store_true", help="Não reexecutar build_curriculum.py")
    args = parser.parse_args()

    if args.inbox:
        ingest_inbox(args.inbox, args.disciplina, max_side=args.max_side, quality=args.quality)

    if not args.skip_build_curriculum:
        subprocess.run([sys.executable, str(ROOT_DIR / "scripts" / "build_curriculum.py")], check=True)

    generate_migration_report(args.disciplina)


if __name__ == "__main__":
    main()
