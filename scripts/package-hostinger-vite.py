from pathlib import Path
import stat
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'blumaq-usersite-HOSTINGER-ACCOUNT-PASSWORD8-DASHBOARD-2026-12-21.zip'
FILES = ('package.json', 'package-lock.json', 'vite.config.js', 'index.html', '.env.production', 'README.md')
DIRECTORIES = ('src', 'public')


def add_file(archive, path):
    relative = path.relative_to(ROOT).as_posix()
    info = zipfile.ZipInfo(relative)
    info.create_system = 3
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = (stat.S_IFREG | 0o644) << 16
    archive.writestr(info, path.read_bytes())


def add_directory(archive, path):
    relative = path.relative_to(ROOT).as_posix().rstrip('/') + '/'
    info = zipfile.ZipInfo(relative)
    info.create_system = 3
    info.external_attr = ((stat.S_IFDIR | 0o755) << 16) | 0x10
    archive.writestr(info, b'')


with zipfile.ZipFile(OUTPUT, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    for name in FILES:
        add_file(archive, ROOT / name)
    for name in DIRECTORIES:
        directory = ROOT / name
        add_directory(archive, directory)
        for path in sorted(directory.rglob('*')):
            if path.is_dir():
                add_directory(archive, path)
            elif path.is_file():
                add_file(archive, path)

print(OUTPUT)
