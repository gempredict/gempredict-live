"""Package the reviewed APP1–APP4 runtime with the APP5 owner kit."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

RUNTIME = "50b8caf42d2d2a7a4d8f2dfb4b17171ec988adec"
ROOT = Path(__file__).resolve().parents[1]
DOCS = (
    "docs/app1-native-foundation.md", "docs/app2-device-and-library.md",
    "docs/app3-native-integration.md", "docs/app4-commercial-foundation.md",
    "docs/app5-private-beta.md", "docs/app5-financial-forecast.md", "docs/beta/collector-feedback.md",
)
SOURCES = (
    "apps/mobile/App.jsx", "apps/mobile/Scan.jsx", "apps/mobile/Library.jsx",
    "apps/mobile/Membership.jsx", "apps/mobile/index.js", "apps/mobile/app.json",
    "apps/mobile/metro.config.js", "apps/mobile/package.json", "apps/mobile/package-lock.json",
    "apps/mobile/README.md", "apps/mobile/foundation.test.mjs", "apps/mobile/library.test.mjs",
    "apps/mobile/nativeScan.test.mjs", "apps/commercial-sandbox/server.mjs",
    "apps/commercial-sandbox/commercial.test.mjs",
)
SOURCE_AREAS = ("apps/mobile/", "apps/commercial-sandbox/", "lib/", "data/")
RELATIVE_IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\(\s*)['"](\.[^'"]+)['"]""")
CREDENTIAL = re.compile(rb"(?:sb_secret_[A-Za-z0-9_-]{18,}|AIza[A-Za-z0-9_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY-----)")


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def import_path(current, relative):
    base = (current.parent / relative).resolve()
    for path in [base, *(Path(str(base) + ext) for ext in (".js", ".jsx", ".mjs", ".json"))]:
        if not path.is_file():
            continue
        name = path.relative_to(ROOT).as_posix()
        if not name.startswith(SOURCE_AREAS) or any(part.startswith(".") for part in path.relative_to(ROOT).parts):
            raise ValueError(f"source outside kit: {name}")
        return name
    raise FileNotFoundError(f"{current}: {relative}")


def sources():
    contents = {}
    pending = list(SOURCES)
    while pending:
        name = pending.pop()
        if name in contents:
            continue
        reviewed = git("show", f"{RUNTIME}:{name}")
        path = ROOT / name
        if path.read_bytes() != reviewed:
            raise ValueError(f"runtime differs from approved revision: {name}")
        if CREDENTIAL.search(reviewed):
            raise ValueError(f"unexpected credential-shaped data: {name}")
        contents[name] = reviewed
        if path.suffix in {".mjs", ".js", ".jsx", ".cjs"}:
            pending.extend(import_path(path, name) for name in RELATIVE_IMPORT.findall(reviewed.decode()))
    return contents


def package(output, workbook):
    if workbook.suffix != ".xlsx" or not workbook.is_file():
        raise ValueError("supply the generated empty beta workbook")
    files = sources()
    files.update({name:(ROOT/name).read_bytes() for name in DOCS})
    files["feedback/GemPredict-APP5-feedback.xlsx"] = workbook.read_bytes()
    files["START-HERE.txt"] = (
        "GemPredict APP5 device kit. Node 24 and matching Expo Go SDK 58.\n"
        "Use the phone and computer on the same trusted Wi-Fi.\n"
        "From this folder: cd apps/mobile, npm ci, then npx expo start --go --offline.\n"
        "Scan the QR. Start with synthetic reports and do not enter real account credentials.\n"
        "For instructed Preview Library testing see docs/app2-device-and-library.md.\n"
        "For the loopback billing simulator see docs/app4-commercial-foundation.md.\n"
        "Use docs/app5-private-beta.md for acceptance and feedback/GemPredict-APP5-feedback.xlsx for review.\n"
        "The kit contains no signed app, production access, paid billing or live native grading.\n"
    ).encode()
    manifest = {
        "runtime_commit": RUNTIME, "sdk": 58, "mode": "synthetic by default",
        "sha256": {name:sha256(file).hexdigest() for name,file in sorted(files.items())},
    }
    files["release.json"] = (json.dumps(manifest, indent=2) + "\n").encode()
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "w") as archive:
        for name, data in sorted(files.items()):
            info = ZipInfo("GemPredict-APP5/" + name)
            info.external_attr = 0o644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    print(f"{output}: {len(files)} files")


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
parser.add_argument("workbook", type=Path)
args = parser.parse_args()
package(args.output, args.workbook)
