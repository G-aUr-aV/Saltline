"""Build and check Saltline's offline copy, Sites archive, and source archive."""

import shutil
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent.parent
RELEASE = ROOT / "release"
GAME = ROOT / "dist/index.html"


def archive(label, files):
    output = RELEASE / f"Saltline - {label}.zip"
    contents = sorted((path.relative_to(ROOT).as_posix(), path) for path in files)
    with ZipFile(output, "w") as bundle:
        for name, path in contents:
            if path.is_symlink() or not path.is_file():
                raise ValueError(f"Missing or invalid release file {name}")
            # A fixed timestamp keeps repeated builds of unchanged inputs identical.
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = (0o100755 if name.endswith(".sh") else 0o100644) << 16
            bundle.writestr(info, path.read_bytes(), ZIP_DEFLATED, compresslevel=9)
    with ZipFile(output) as bundle:
        if bundle.testzip() or bundle.namelist() != [name for name, _ in contents]:
            raise ValueError(f"Corrupt archive {output}")
        for name, path in contents:
            if bundle.read(name) != path.read_bytes():
                raise ValueError(f"Incorrect bytes for {name}")
    print(
        f"{output.relative_to(ROOT)}  {len(contents)} files  {output.stat().st_size:,} bytes"
    )


def package_site():
    RELEASE.mkdir(exist_ok=True)
    standalone = RELEASE / "Saltline.html"
    shutil.copyfile(GAME, standalone)
    if standalone.read_bytes() != GAME.read_bytes():
        raise ValueError("Standalone and Sites builds differ")
    archive("Sites", [GAME, ROOT / "SITES.md"])


def package_source():
    files = [
        ROOT / name
        for name in (
            "README.md",
            "ART.md",
            "SITES.md",
            "package.json",
            "package-lock.json",
            "design/directions.html",
            "design/directions.png",
            "design/operations.html",
            "design/operations.jpg",
            "design/whitewater.jpg",
            "screenshots/air-support.jpg",
            "screenshots/cold-storage.jpg",
            "screenshots/crossing-fire.jpg",
            "screenshots/dead-air.jpg",
            "screenshots/loadout.jpg",
            "screenshots/pressure-hatch.jpg",
            "screenshots/saltline.jpg",
            "screenshots/training.jpg",

        )
    ]
    for folder, suffixes in {
        "src": {".js", ".json", ".html", ".css", ".c"},
        "assets": {".woff2", ".webp", ".wasm", ".glb"},
        "assets/radio": {".mp3"},
        "licenses": {".txt"},
        "tools": {".cjs", ".py", ".sh"},
    }.items():
        files.extend(
            p
            for p in (ROOT / folder).iterdir()
            if not p.name.startswith(".") and p.suffix in suffixes
        )
    files.extend(
        p for p in (ROOT / "online").rglob("*")
        if p.is_file() and p.suffix in {".cjs", ".mjs", ".ts", ".sql", ".md", ".json"}
    )
    archive("Source", files)


if __name__ == "__main__":
    package_site()
    package_source()
