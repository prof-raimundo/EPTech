import argparse
import json
import re
import shutil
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
    stop = {
        "de", "da", "do", "das", "dos", "e", "em", "na", "no", "nas", "nos",
        "para", "por", "com", "sem", "uma", "uns", "umas", "que", "seu", "sua",
        "aula", "aulas", "infografico", "ilustracao", "figura", "diagrama",
        "descricao", "textual", "detalhada", "contextualizada", "visual",
    }
    return {w for w in re.findall(r"[a-z0-9]+", norm(s)) if len(w) >= 3 and w not in stop}


def extract_kind_tag(text_norm: str) -> str:
    m = re.search(
        r"(figura|infografico|ilustracao|mapa conceitual|fluxograma|diagrama|sintese visual)\s*(\d*)",
        text_norm,
    )
    return f"{m.group(1)} {m.group(2)}".strip() if m else ""


def build_slot_catalog(disc_id: str) -> list:
    disc_content = CONTENT_DIR / disc_id
    slots = []
    for aula_file in sorted(disc_content.glob("aula-*.json")):
        d = json.loads(aula_file.read_text(encoding="utf-8"))
        aula_num = d["ordem"]
        rv_idx = 0
        box_idx = 0
        prev_heading = ""
        for b in d.get("blocos", []):
            btipo = b.get("tipo")
            if btipo == "heading":
                prev_heading = b.get("texto", "")
                continue
            if btipo == "recurso-visual":
                rv_idx += 1
                title = b.get("titulo", "")
                det_text = " ".join(b.get("detalhes", [])[:4])
                full_t = f"{prev_heading} {title} {det_text}"
                slots.append({
                    "slot_type": "rv",
                    "aula": aula_num,
                    "idx": rv_idx,
                    "stem": f"aula-{aula_num:02d}-rv-{rv_idx:02d}",
                    "title": title,
                    "prev_heading": prev_heading,
                    "kind_tag": extract_kind_tag(norm(title)),
                    "fig_tag": extract_kind_tag(norm(f"{title} {det_text[:120]}")),
                    "tokens": tokenize(full_t),
                    "title_tokens": tokenize(f"{prev_heading} {title}"),
                })
            elif btipo == "box":
                box_idx += 1
                conteudo = b.get("conteudo", "")
                rotulo = b.get("rotulo", "")
                slots.append({
                    "slot_type": "box",
                    "aula": aula_num,
                    "idx": box_idx,
                    "stem": f"aula-{aula_num:02d}-box-{box_idx:02d}",
                    "title": f"[{rotulo}] {conteudo[:110]}",
                    "prev_heading": prev_heading,
                    "kind_tag": norm(rotulo),
                    "fig_tag": "",
                    "tokens": tokenize(f"{rotulo} {conteudo[:260]}"),
                    "title_tokens": tokenize(f"{rotulo} {conteudo[:140]}"),
                })
    return slots


def score_file_against_slot(filename: str, slot: dict) -> float:
    stem_raw = Path(filename).stem
    # 1. Padrão direto: aula-XX-rv-YY ou aula-XX-box-YY
    m_direct = re.search(r"aula[_\-]?(\d{1,2})[_\-]?(rv|box)[_\-]?(\d{1,2})", stem_raw, re.I)
    if m_direct:
        target = f"aula-{int(m_direct.group(1)):02d}-{m_direct.group(2).lower()}-{int(m_direct.group(3)):02d}"
        return 1000.0 if slot["stem"] == target else -1000.0

    fn = norm(stem_raw)
    m_aula = re.search(r"aula\s*0?(\d{1,2})\b", fn)
    aula_hint = int(m_aula.group(1)) if m_aula else None
    kind_hint = extract_kind_tag(fn)
    file_tokens = tokenize(stem_raw)

    is_box_file = bool(re.search(r"\b(atividade pratica|roteiro de execucao)\b", fn))
    if slot["slot_type"] == "box" and not is_box_file:
        return -100.0
    if slot["slot_type"] == "rv" and is_box_file:
        return -50.0

    # Restringe drasticamente saltos entre aulas distantes
    if aula_hint is not None and abs(slot["aula"] - aula_hint) > 1:
        return -100.0

    overlap_all = len(file_tokens & slot["tokens"])
    overlap_title = len(file_tokens & slot["title_tokens"])

    # Se for aula adjacente (±1), exige forte coincidência temática no título
    if aula_hint is not None and slot["aula"] != aula_hint:
        if overlap_title < 4:
            return -100.0

    score = overlap_title * 4.5 + overlap_all * 2.0

    if aula_hint is not None:
        if slot["aula"] == aula_hint:
            score += 14.0
        else:
            score += 4.0

    if kind_hint:
        if slot["kind_tag"] == kind_hint:
            score += 8.0
        elif slot["fig_tag"] == kind_hint:
            score += 6.0
        elif slot["kind_tag"] and slot["kind_tag"].split()[0] == kind_hint.split()[0]:
            score += 3.0
        elif kind_hint.split()[0] in norm(slot["title"] + " " + slot["prev_heading"]):
            score += 2.5

    return score


def match_all_files_to_slots(files: list, slots: list) -> tuple[list, list]:
    """Atribuição global 1-para-1 por maior pontuação (evita que um arquivo mais fraco roube o slot de outro)."""
    candidates = []
    for f in files:
        for s in slots:
            sc = score_file_against_slot(f.name, s)
            if sc >= 10.0:
                candidates.append((sc, f, s))

    candidates.sort(key=lambda item: (-item[0], item[2]["stem"], item[1].name))

    used_files = set()
    used_stems = set()
    assignments = []

    for sc, f, s in candidates:
        if f in used_files or s["stem"] in used_stems:
            continue
        used_files.add(f)
        used_stems.add(s["stem"])
        assignments.append((f, s, sc))

    unmatched = [f for f in files if f not in used_files]
    assignments.sort(key=lambda item: item[1]["stem"])
    return assignments, unmatched


def convert_to_webp_preserving_aspect(src: Path, dest_webp: Path, max_side: int = DEFAULT_MAX_SIDE, quality: int = 90) -> str:
    """Converte para WebP de alta nitidez preservando 100% a proporção natural da imagem (zero recorte).
    Se a origem já for WebP dentro do limite de resolução, copia diretamente sem recompressão com perdas."""
    with Image.open(src) as im:
        orig_w, orig_h = im.size

    dest_webp.parent.mkdir(parents=True, exist_ok=True)
    orig_kb = src.stat().st_size // 1024

    if src.suffix.lower() == ".webp" and (not max_side or max(orig_w, orig_h) <= max_side):
        shutil.copy2(src, dest_webp)
        return f"{orig_w}×{orig_h} WebP original ({orig_kb} KB · cópia direta sem recompressão)"

    with Image.open(src) as im:
        rgb = im.convert("RGB")
        if max_side and max(orig_w, orig_h) > max_side:
            rgb.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        rgb.save(dest_webp, format="WEBP", quality=quality, method=6)
        new_w, new_h = rgb.size
        size_kb = dest_webp.stat().st_size // 1024
        return f"{orig_w}×{orig_h} ({orig_kb} KB) → {new_w}×{new_h} WebP ({size_kb} KB)"


def ingest_inbox(inbox_dir: Path, disc_id: str, max_side: int, quality: int, clean_old: bool = True, dry_run: bool = False) -> int:
    if not inbox_dir.exists():
        print(f"Pasta de entrada não encontrada: {inbox_dir}")
        return 0

    disc_media_dir = MEDIA_DIR / disc_id
    if not dry_run:
        disc_media_dir.mkdir(parents=True, exist_ok=True)

    slots = build_slot_catalog(disc_id)
    files = sorted([
        f for f in inbox_dir.rglob("*")
        if f.is_file() and f.suffix.lower() in RASTER_EXTS and not f.name.startswith("_")
    ])

    assignments, unmatched = match_all_files_to_slots(files, slots)

    for f in unmatched:
        print(f"  [SEM CORRESPONDÊNCIA] {f.name}")

    imported = 0
    for f, slot, sc in assignments:
        dest_webp = disc_media_dir / f"{slot['stem']}.webp"
        if dry_run:
            print(f"  [DRY-RUN score={sc:.1f}] {slot['stem']}.webp ← {f.name}  |||  {slot['title'][:65]}")
        else:
            info = convert_to_webp_preserving_aspect(f, dest_webp, max_side=max_side, quality=quality)
            if clean_old:
                for ext in (".svg", ".jpg", ".jpeg", ".png"):
                    old = disc_media_dir / f"{slot['stem']}{ext}"
                    if old.exists():
                        old.unlink()
            print(f"  [OK] {slot['stem']}.webp ← {f.name}  ({info})")
        imported += 1

    print(f"Total {'mapeado (dry-run)' if dry_run else 'importado da inbox'}: {imported} imagens (sem correspondência: {len(unmatched)}).")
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
                status = "🔄 Provisório SVG (fallback vetorial)"
                legacy_svg += 1
            else:
                status = "❌ Ausente"
                missing += 1

            short_title = re.sub(r"\s*\(Descri[çc][ãa]o Textual[^)]*\)", "", b.get("titulo", ""), flags=re.I)[:64]
            rows.append(f"| {aula_num:02d} | `{stem}` | {short_title} | {status} |")

    box_extras = sorted(disc_media.glob("aula-*-box-*.webp"))

    total = official_count + legacy_jpg + legacy_svg + missing
    lines = [
        f"# Relatório de Migração Visual (Padrão Editorial Oficial · Proporção Natural) — `{disc_id}`",
        "",
        f"- **Total de recursos visuais nas 40 aulas:** {total}",
        f"- **No padrão oficial (WebP/PNG em proporção natural):** **{official_count}/{total}**",
        f"- **Provisórios em fallback vetorial/JPG:** {legacy_jpg + legacy_svg} ({legacy_jpg} JPG + {legacy_svg} SVG)",
        f"- **Recursos visuais extras anexados a Boxes pedagógicos:** {len(box_extras)}",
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
    print(f"Relatório salvo em {report_path} ({official_count}/{total} no padrão oficial, +{len(box_extras)} box extras).")
    return report_path


def main():
    parser = argparse.ArgumentParser(
        description="Importa imagens por nome automático ou aula-XX-rv-YY, otimiza em WebP preservando 100% da proporção natural e sincroniza os JSONs."
    )
    parser.add_argument("--disciplina", default="introdia", help="ID da disciplina (padrão: introdia)")
    parser.add_argument("--inbox", type=Path, help="Pasta com imagens novas para importar e mapear automaticamente")
    parser.add_argument("--max-side", type=int, default=DEFAULT_MAX_SIDE, help=f"Lado maior máximo preservando proporção (0 = sem limite; padrão: {DEFAULT_MAX_SIDE})")
    parser.add_argument("--quality", type=int, default=90, help="Qualidade WebP (padrão: 90)")
    parser.add_argument("--dry-run", action="store_true", help="Apenas simula o mapeamento sem gravar arquivos")
    parser.add_argument("--skip-build-curriculum", action="store_true", help="Não reexecutar build_curriculum.py")
    args = parser.parse_args()

    if args.inbox:
        ingest_inbox(args.inbox, args.disciplina, max_side=args.max_side, quality=args.quality, dry_run=args.dry_run)

    if args.dry_run:
        return

    if not args.skip_build_curriculum:
        subprocess.run([sys.executable, str(ROOT_DIR / "scripts" / "build_curriculum.py")], check=True)

    generate_migration_report(args.disciplina)


if __name__ == "__main__":
    main()
