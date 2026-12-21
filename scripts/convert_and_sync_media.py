import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from PIL import Image

ROOT_DIR = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT_DIR / "src" / "content"
MEDIA_DIR = ROOT_DIR / "public" / "media"
DOCS_DIR = ROOT_DIR / "docs"

DEFAULT_MAX_SIDE = 2400
RASTER_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def convert_preserving_aspect(src: Path, dest_png: Path, max_side: int = DEFAULT_MAX_SIDE) -> str:
    """Converte para PNG otimizado preservando 100% a proporção natural da imagem (sem recorte rígido)."""
    with Image.open(src) as im:
        orig_w, orig_h = im.size
        needs_resize = bool(max_side and max(orig_w, orig_h) > max_side)
        needs_format = src.suffix.lower() != ".png"

        if not needs_resize and not needs_format and src.resolve() == dest_png.resolve():
            return f"preservado ({orig_w}×{orig_h} PNG)"

        rgb = im.convert("RGB")
        if needs_resize:
            rgb.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)

        dest_png.parent.mkdir(parents=True, exist_ok=True)
        rgb.save(dest_png, format="PNG", optimize=True)
        new_w, new_h = rgb.size
        if (new_w, new_h) != (orig_w, orig_h):
            return f"convertido {orig_w}×{orig_h} → {new_w}×{new_h} PNG (proporção preservada)"
        return f"convertido para PNG ({new_w}×{new_h}, qualidade original)"


def ingest_inbox(inbox_dir: Path, disc_media_dir: Path, max_side: int, clean_old: bool = True) -> int:
    if not inbox_dir.exists():
        print(f"Pasta de entrada não encontrada: {inbox_dir}")
        return 0

    count = 0
    for f in sorted(inbox_dir.iterdir()):
        if not f.is_file() or f.suffix.lower() not in RASTER_EXTS:
            continue
        m = re.search(r"aula[_\-]?(\d{1,2})[_\-]?rv[_\-]?(\d{1,2})", f.stem, re.I)
        if not m:
            print(f"  [IGNORADO] Nome fora do padrão aula-XX-rv-YY: {f.name}")
            continue
        stem = f"aula-{int(m.group(1)):02d}-rv-{int(m.group(2)):02d}"
        dest_png = disc_media_dir / f"{stem}.png"
        status = convert_preserving_aspect(f, dest_png, max_side=max_side)
        if clean_old:
            for ext in (".svg", ".jpg", ".jpeg", ".webp"):
                old = disc_media_dir / f"{stem}{ext}"
                if old.exists():
                    old.unlink()
        print(f"  [INBOX] {f.name} -> {dest_png.name} ({status})")
        count += 1
    return count


def optimize_existing_media(disc_media_dir: Path, max_side: int, convert_jpgs: bool = False) -> int:
    converted = 0
    for f in sorted(disc_media_dir.iterdir()):
        if not f.is_file():
            continue
        ext = f.suffix.lower()
        if ext == ".png" and max_side:
            with Image.open(f) as im:
                if max(im.size) > max_side:
                    st = convert_preserving_aspect(f, f, max_side=max_side)
                    print(f"  [OTIMIZADO] {f.name}: {st}")
                    converted += 1
        elif convert_jpgs and ext in (".jpg", ".jpeg", ".webp"):
            dest_png = f.with_suffix(".png")
            st = convert_preserving_aspect(f, dest_png, max_side=max_side)
            f.unlink()
            print(f"  [CONVERTIDO] {f.name} -> {dest_png.name}: {st}")
            converted += 1
    return converted


def generate_migration_report(disc_id: str) -> Path:
    disc_content = CONTENT_DIR / disc_id
    disc_media = MEDIA_DIR / disc_id
    report_path = DOCS_DIR / f"media-migration-report-{disc_id}.md"

    rows = []
    png_realista = 0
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
            png_p = disc_media / f"{stem}.png"
            jpg_p = disc_media / f"{stem}.jpg"
            svg_p = disc_media / f"{stem}.svg"

            if png_p.exists():
                with Image.open(png_p) as im:
                    dims = f"{im.size[0]}×{im.size[1]}"
                status = f"✅ PNG Editorial Realista ({dims})"
                png_realista += 1
            elif jpg_p.exists():
                status = "🔄 JPG Anterior (aguardando novo padrão realista)"
                legacy_jpg += 1
            elif svg_p.exists():
                status = "🔄 SVG Anterior (aguardando novo padrão realista)"
                legacy_svg += 1
            else:
                status = "❌ Ausente"
                missing += 1

            short_title = re.sub(r"\s*\(Descri[çc][ãa]o Textual[^)]*\)", "", b.get("titulo", ""), flags=re.I)[:64]
            rows.append(f"| {aula_num:02d} | `{stem}` | {short_title} | {status} |")

    total = png_realista + legacy_jpg + legacy_svg + missing
    lines = [
        f"# Relatório de Migração Visual (Padrão Editorial Realista · Proporção Natural) — `{disc_id}`",
        "",
        f"- **Total de recursos visuais nas 40 aulas:** {total}",
        f"- **No novo padrão PNG Editorial Realista (`IA - Verões e Invernos.png`):** **{png_realista}/{total}**",
        f"- **Em formato anterior (JPG/SVG) prontos para substituição:** {legacy_jpg + legacy_svg} ({legacy_jpg} JPG + {legacy_svg} SVG)",
        f"- **Ausentes:** {missing}",
        "",
        "> **Regra de proporção:** nenhuma imagem sofre recorte rígido; cada recurso preserva a proporção natural ideal ao seu conteúdo e máxima nitidez.",
        "",
        "| Aula | ID do Recurso | Título | Status Atual |",
        "| :---: | :--- | :--- | :--- |",
        *rows,
        "",
    ]
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    report_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Relatório salvo em {report_path} ({png_realista}/{total} no padrão PNG Editorial Realista).")
    return report_path


def main():
    parser = argparse.ArgumentParser(
        description="Converte imagens para PNG preservando a proporção natural (sem recorte rígido), importa pasta inbox e sincroniza JSONs do EPTech."
    )
    parser.add_argument("--disciplina", default="introdia", help="ID da disciplina (padrão: introdia)")
    parser.add_argument("--inbox", type=Path, help="Pasta com novas imagens nomeadas como aula-XX-rv-YY.{png,jpg,webp}")
    parser.add_argument(
        "--max-side",
        type=int,
        default=DEFAULT_MAX_SIDE,
        help=f"Limite máximo opcional do lado maior preservando a proporção (0 = sem redimensionamento; padrão: {DEFAULT_MAX_SIDE})",
    )
    parser.add_argument("--convert-existing-jpg", action="store_true", help="Converter também JPGs atuais para PNG sem alterar proporção")
    parser.add_argument("--skip-build-curriculum", action="store_true", help="Não reexecutar build_curriculum.py")
    args = parser.parse_args()

    disc_media = MEDIA_DIR / args.disciplina
    disc_media.mkdir(parents=True, exist_ok=True)

    if args.inbox:
        ingest_inbox(args.inbox, disc_media, max_side=args.max_side)

    optimize_existing_media(disc_media, max_side=args.max_side, convert_jpgs=args.convert_existing_jpg)

    if not args.skip_build_curriculum:
        subprocess.run([sys.executable, str(ROOT_DIR / "scripts" / "build_curriculum.py")], check=True)

    generate_migration_report(args.disciplina)


if __name__ == "__main__":
    main()
