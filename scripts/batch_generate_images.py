import argparse
import base64
import io
import json
import os
import subprocess
import sys
import time
from pathlib import Path
from PIL import Image
import requests

ROOT_DIR = Path(__file__).resolve().parent.parent
DOCS_DIR = ROOT_DIR / "docs"
MEDIA_DIR = ROOT_DIR / "public" / "media"
REFERENCE_IMAGE = MEDIA_DIR / "referencia" / "IA - Verões e Invernos.png"

DEFAULT_MODEL = "gemini-2.5-flash-image"
MAX_SIDE_PX = 2048


def load_reference_b64(ref_path: Path) -> str:
    # Redimensiona cópia leve da referência em memória preservando a proporção original
    with Image.open(ref_path) as im:
        im = im.convert("RGB")
        im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=90)
        return base64.b64encode(buf.getvalue()).decode("ascii")


def save_high_quality_png(raw_bytes: bytes, dest_path: Path, max_side: int = MAX_SIDE_PX) -> tuple:
    with Image.open(io.BytesIO(raw_bytes)) as im:
        im = im.convert("RGB")
        # Preserva integralmente a proporção natural da imagem (sem recorte rígido)
        if max_side and max(im.size) > max_side:
            im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        im.save(dest_path, format="PNG", optimize=True)
        return im.size


def call_gemini_image(api_key: str, model: str, prompt: str, ref_b64: str) -> bytes:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": (
                            "Use a imagem anexada abaixo APENAS como referência de estilo artístico, "
                            "acabamento a nanquim, atmosfera gradiente e design editorial de revista científica. "
                            "NÃO copie o conteúdo textual dela; crie uma nova imagem 100% original seguindo o prompt a seguir."
                        )
                    },
                    {
                        "inline_data": {
                            "mime_type": "image/jpeg",
                            "data": ref_b64,
                        }
                    },
                    {"text": prompt},
                ]
            }
        ],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
        },
    }

    resp = requests.post(url, json=payload, timeout=180)
    if resp.status_code == 429:
        raise RuntimeError(f"RATE_LIMIT_429: {resp.text[:300]}")
    if resp.status_code >= 400:
        raise RuntimeError(f"HTTP_{resp.status_code}: {resp.text[:400]}")

    data = resp.json()
    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return base64.b64decode(inline["data"])

    raise RuntimeError(f"Nenhuma imagem retornada pela API: {json.dumps(data)[:400]}")


def remove_old_siblings(dest_png: Path) -> None:
    for ext in (".svg", ".jpg", ".jpeg", ".webp"):
        old = dest_png.with_suffix(ext)
        if old.exists():
            old.unlink()


def main():
    parser = argparse.ArgumentParser(
        description="Gera imagens editoriais ilustradas realistas (PNG em proporção natural) em lote usando Gemini API + imagem de referência."
    )
    parser.add_argument("--disciplina", default="introdia", help="ID da disciplina (padrão: introdia)")
    parser.add_argument("--aula", type=int, help="Gerar apenas para uma aula específica (ex.: 32)")
    parser.add_argument("--modulo", type=int, help="Gerar apenas para um módulo específico (1 a 4)")
    parser.add_argument("--stem", help="Gerar apenas um recurso específico (ex.: aula-32-rv-02)")
    parser.add_argument("--only-missing", action="store_true", help="Pular recursos que já possuem .png em public/media/")
    parser.add_argument("--all", action="store_true", help="Regerar todos os recursos selecionados")
    parser.add_argument("--model", default=DEFAULT_MODEL, help=f"Modelo Gemini de imagem (padrão: {DEFAULT_MODEL})")
    parser.add_argument("--delay", type=float, default=6.0, help="Pausa em segundos entre chamadas (padrão: 6.0)")
    parser.add_argument("--dry-run", action="store_true", help="Apenas listar o que seria gerado, sem chamar a API")
    args = parser.parse_args()

    manifest_path = DOCS_DIR / f"prompts-imagens-{args.disciplina}.json"
    if not manifest_path.exists():
        print(f"Manifesto não encontrado: {manifest_path}. Execute primeiro: python scripts/generate_image_prompts.py")
        sys.exit(1)

    if not REFERENCE_IMAGE.exists():
        print(f"Imagem de referência não encontrada: {REFERENCE_IMAGE}")
        sys.exit(1)

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    selected = []
    for item in manifest:
        if args.stem and item["stem"] != args.stem:
            continue
        if args.aula is not None and item["aula"] != args.aula:
            continue
        if args.modulo is not None and item["modulo"] != args.modulo:
            continue
        dest = ROOT_DIR / item["arquivo_destino"]
        if args.only_missing and dest.exists():
            continue
        if not args.all and not args.only_missing and not args.aula and not args.modulo and not args.stem:
            # Padrão seguro: só pendentes
            if dest.exists():
                continue
        selected.append(item)

    print(f"Selecionados: {len(selected)} recursos | Modelo: {args.model} | Referência: {REFERENCE_IMAGE.name}")
    if args.dry_run:
        for it in selected:
            print(f"  [DRY-RUN] {it['stem']}.png — {it['titulo']}")
        return

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERRO: Defina a variável de ambiente GEMINI_API_KEY antes de executar.")
        print('  PowerShell: $env:GEMINI_API_KEY="sua_chave_ai_studio"')
        sys.exit(1)

    ref_b64 = load_reference_b64(REFERENCE_IMAGE)
    ok_count = 0
    fail_count = 0

    for idx, item in enumerate(selected, start=1):
        dest = ROOT_DIR / item["arquivo_destino"]
        print(f"[{idx}/{len(selected)}] Gerando {item['stem']}.png — {item['titulo'][:60]}...")
        try:
            raw_bytes = call_gemini_image(api_key, args.model, item["prompt"], ref_b64)
            w, h = save_high_quality_png(raw_bytes, dest)
            remove_old_siblings(dest)
            ok_count += 1
            print(f"   OK -> {dest} ({w}x{h}, {dest.stat().st_size // 1024} KB)")
        except RuntimeError as exc:
            fail_count += 1
            print(f"   ERRO: {exc}")
            if "RATE_LIMIT_429" in str(exc):
                print("   Cota atingida. Interrompendo lote com segurança (retome depois com --only-missing).")
                break

        if idx < len(selected) and args.delay > 0:
            time.sleep(args.delay)

    print(f"\nResumo do lote: {ok_count} geradas | {fail_count} falhas.")
    if ok_count > 0:
        print("Sincronizando JSONs via build_curriculum.py e atualizando relatório de migração...")
        subprocess.run([sys.executable, str(ROOT_DIR / "scripts" / "build_curriculum.py")], check=False)
        subprocess.run([sys.executable, str(ROOT_DIR / "scripts" / "convert_and_sync_media.py")], check=False)


if __name__ == "__main__":
    main()
