import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT_DIR = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT_DIR / "src" / "content"
MEDIA_DIR = ROOT_DIR / "public" / "media"
DOCS_DIR = ROOT_DIR / "docs"

TARGET_SIZE = (1408, 768)
RASTER_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def normalize_raster_to_png(src: Path, dest_png: Path, convert_existing: bool = False) -> str:
    with Image.open(src) as im:
        orig_size = im.size
        needs_resize = orig_size != TARGET_SIZE
        needs_format = src.suffix.lower() != ".png"

        if not needs_resize and not needs_format and src.resolve() == dest_png.resolve() and not convert_existing:
            return f"ok ({orig_size[0]}x{orig_size[1]})"

        rgb = im.convert("RGB")
        fitted = ImageOps.fit(rgb, TARGET_SIZE, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
        dest_png.parent.mkdir(parents=True, exist_ok=True)
        fitted.save(dest_png, format="PNG", optimize=True)
        return f"convertido {orig_size[0]}x{orig_size[1]} -> {TARGET_SIZE[0]}x{TARGET_SIZE[1]} PNG"


def ingest_inbox(inbox_dir: Path, disc_media_dir: Path, clean_old: bool = True) -> int:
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
        status = normalize_raster_to_png(f, dest_png, convert_existing=True)
        if clean_old:
            for ext in (".svg", ".jpg", ".jpeg", ".webp"):
                old = disc_media_dir / f"{stem}{ext}"
                if old.exists():
                    old.unlink()
        print(f"  [INBOX] {f.name} -> {dest_png.name} ({status})")
        count += 1
    return count


def convert_all_rasters_in_media(disc_media_dir: Path, convert_jpgs: bool = False) -> int:
    converted = 0
    for f in sorted(disc_media_dir.iterdir()):
        if not f.is_file():
            continue
        ext = f.suffix.lower()
        if ext == ".png":
            with Image.open(f) as im:
                if im.size != TARGET_SIZE:
                    st = normalize_raster_to_png(f, f, convert_existing=True)
                    print(f"  [PADRONIZADO] {f.name}: {st}")
                    converted += 1
        elif convert_jpgs and ext in (".jpg", ".jpeg", ".webp"):
            dest_png = f.with_suffix(".png")
            st = normalize_raster_to_png(f, dest_png, convert_existing=True)
            f.unlink()
            print(f"  [CONVERTIDO] {f.name} -> {dest_png.name}: {st}")
            converted += 1
    return converted


def generate_migration_report(disc_id: str) -> Path:
    disc_content = CONTENT_DIR / disc_id
    disc_media = MEDIA_DIR / disc_id
    report_path = DOCS_DIR / f"media-migration-report-{disc_id}.md"

    rows = []
    png_1408 = 0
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
                status = f"✅ PNG Ilustrado ({dims})"
                png_1408 += 1
            elif jpg_p.exists():
                status = "🔄 JPG Anterior (aguardando novo padrão)"
                legacy_jpg += 1
            elif svg_p.exists():
                status = "🔄 SVG Anterior (aguardando novo padrão)"
                legacy_svg += 1
            else:
                status = "❌ Ausente"
                missing += 1

            short_title = re.sub(r"\s*\(Descri[çc][ãa]o Textual[^)]*\)", "", b.get("titulo", ""), flags=re.I)[:64]
            rows.append(f"| {aula_num:02d} | `{stem}` | {short_title} | {status} |")

    total = png_1408 + legacy_jpg + legacy_svg + missing
    lines = [
        f"# Relatório de Migração Visual (`1408×768` Padrão Editorial Ilustrado) — `{disc_id}`",
        "",
        f"- **Total de recursos visuais nas 40 aulas:** {total}",
        f"- **No novo padrão PNG `1408×768` (`IA - Verões e Invernos.png`):** **{png_1408}/{total}**",
        f"- **Em formato anterior (JPG/SVG) prontos para substituição:** {legacy_jpg + legacy_svg} ({legacy_jpg} JPG + {legacy_svg} SVG)",
        f"- **Ausentes:** {missing}",
        "",
        "| Aula | ID do Recurso | Título | Status Atual |",
        "| :---: | :--- | :--- | :--- |",
        *rows,
        "",
    ]
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    report_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Relatório salvo em {report_path} ({png_1408}/{total} no novo padrão PNG 1408x768).")
    return report_path


def main():
    parser = argparse.ArgumentParser(
        description="Padroniza imagens em 1408x768 PNG, importa pasta inbox e sincroniza JSONs do EPTech."
    )
    parser.add_argument("--disciplina", default="introdia", help="ID da disciplina (padrão: introdia)")
    parser.add_argument("--inbox", type=Path, help="Pasta com novas imagens nomeadas como aula-XX-rv-YY.{png,jpg,webp}")
    parser.add_argument("--convert-existing-jpg", action="store_true", help="Converter também JPGs atuais em PNG 1408x768")
    parser.add_argument("--skip-build-curriculum", action="store_true", help="Não reexecutar build_curriculum.py")
    args = parser.parse_args()

    disc_media = MEDIA_DIR / args.disciplina
    disc_media.mkdir(parents=True, exist_ok=True)

    if args.inbox:
        ingest_inbox(args.inbox, disc_media)

    convert_all_rasters_in_media(disc_media, convert_jpgs=args.convert_existing_jpg)

    if not args.skip_build_curriculum:
        subprocess.run([sys.executable, str(ROOT_DIR / "scripts" / "build_curriculum.py")], check=True)

    generate_migration_report(args.disciplina)


if __name__ == "__main__":
    main()
