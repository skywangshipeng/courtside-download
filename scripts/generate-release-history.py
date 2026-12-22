import argparse
import json
import zipfile
import plistlib
import re
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo


ROOT = Path(__file__).resolve().parents[1]
IOS_TAG = re.compile(r"ios-(?P<version>\d+\.\d+\.\d+)-build-(?P<build>[1-9]\d*)")
MAC_TAG = re.compile(r"macos-(?P<version>\d+\.\d+(?:\.\d+)?)-build-(?P<build>[1-9]\d*)")
MAC_PACKAGE = "CourtSide-Mac-Intake.zip"
RELEASE_ROOT = "https://github.com/skywangshipeng/courtside-download/releases/download"
SHANGHAI = ZoneInfo("Asia/Shanghai")
BULLET = re.compile(r"^(?:[-*+]|\d+[.)])\s+(.+)$")
MARKDOWN_LINK = re.compile(r"!?\[([^\]]*)\]\([^)]*\)")
NOTE_LABEL = re.compile(r"^\*\*(.+?)\*\*\s*[：:]\s*(.+)$")


def release_notes(release):
    bullets, paragraphs = [], []
    for raw_line in (release.get("body") or "").splitlines():
        line = raw_line.strip()
        if not line or line == release.get("name") or line.startswith(("#", "<!--")):
            continue
        bullet = BULLET.fullmatch(line)
        content = bullet[1] if bullet else line
        if not MARKDOWN_LINK.sub("", content).strip(" ·|-"):
            continue
        label = NOTE_LABEL.fullmatch(content)
        text = MARKDOWN_LINK.sub(r"\1", label[2] if label else content).replace("**", "").replace("`", "")
        if text.strip():
            entry = {"text": text.strip()}
            if label:
                entry["label"] = label[1]
            (bullets if bullet else paragraphs).append(entry)
    return bullets or paragraphs


def uploaded_asset(release, asset_name):
    assets = [asset for asset in release["assets"] if asset["name"] == asset_name]
    if len(assets) != 1 or assets[0]["state"] != "uploaded" or assets[0]["size"] <= 0:
        raise ValueError(f"{release['tag_name']}: missing uploaded asset {asset_name}")
    return assets[0]


def release_entry(release, platform, version, build):
    tag = release["tag_name"]
    published_at = datetime.strptime(release["published_at"], "%Y-%m-%dT%H:%M:%S%z")
    entry = {
        "platform": platform,
        "version": version,
        "build": build,
        "date": published_at.astimezone(SHANGHAI).date().isoformat(),
        "publishedAt": published_at.isoformat(),
    }
    if platform == "macos":
        asset = uploaded_asset(release, MAC_PACKAGE)
        url = f"{RELEASE_ROOT}/{tag}/{MAC_PACKAGE}"
        if asset["browser_download_url"] != url:
            raise ValueError(f"{tag}: unexpected Mac package URL")
        if "<!-- courtside:mac-signing=adhoc -->" in (release.get("body") or ""):
            entry["unnotarized"] = True
        return dict(entry, downloadURL=url, bytes=asset["size"], notes=release_notes(release))

    asset_name = f"CourtSide-iOS-{version}-build-{build}.ipa"
    download_url = uploaded_asset(release, asset_name)["browser_download_url"]
    manifest_url = f"releases/ios/{version}-build-{build}/manifest.plist"
    with (ROOT / manifest_url).open("rb") as file:
        manifest = plistlib.load(file)

    item, = manifest["items"]
    package_urls = [
        asset["url"] for asset in item["assets"] if asset["kind"] == "software-package"
    ]
    if package_urls != [download_url] or item["metadata"]["bundle-version"] != version:
        raise ValueError(f"{tag}: {manifest_url} does not match the release IPA and version")

    entry["manifestURL"] = manifest_url
    entry["notes"] = release_notes(release)
    return entry


def local_mac_entry(path):
    root = "CourtSide-Mac/"
    with zipfile.ZipFile(path) as package:
        for name in ("README.md", "InstallCourtSide.command", "InstallCourtSideIntake.command",
                     "courtside-intake/SKILL.md", "courtside-intake/scripts/courtside",
                     "CourtSideDesk.app/Contents/MacOS/CourtSideDesk"):
            if package.getinfo(root + name).file_size <= 0:
                raise ValueError(f"Empty package file: {name}")
        info = plistlib.loads(package.read(root + "CourtSideDesk.app/Contents/Info.plist"))
    version, build = info["CFBundleShortVersionString"], info["CFBundleVersion"]
    if (info["CFBundleIdentifier"] != "com.skywangshipeng.courtside.maclibrary"
            or not MAC_TAG.fullmatch(f"macos-{version}-build-{build}")):
        raise ValueError("Unrecognized Mac app or version")
    return {
        "platform": "macos", "version": version, "build": int(build), "preview": True,
        "date": datetime.fromtimestamp(path.stat().st_mtime, SHANGHAI).date().isoformat(),
        "downloadURL": MAC_PACKAGE, "bytes": path.stat().st_size,
        "notes": json.loads(Path(__file__).with_name("mac-preview-notes.json").read_text(encoding="utf-8")),
    }


def latest_builds(pages, preview=None):
    entries = []
    for platform, pattern in (("ios", IOS_TAG), ("macos", MAC_TAG)):
        versions = {}
        for page in pages:
            for release in page:
                tag = release["tag_name"]
                if release["draft"] or release.get("prerelease") or not tag.startswith(platform + "-"):
                    continue
                match = pattern.fullmatch(tag)
                if not match:
                    raise ValueError(f"{tag}: expected {platform}-<version>-build-<number>")
                version, build = match["version"], int(match["build"])
                if version not in versions or build > versions[version][0]:
                    versions[version] = (build, release)
        if platform == "macos" and preview:
            local = local_mac_entry(preview)
            if local["build"] >= versions.get(local["version"], (0,))[0]:
                versions[local["version"]] = (local["build"], None)
        for version in sorted(versions, key=lambda v: tuple(map(int, v.split("."))), reverse=True):
            build, release = versions[version]
            entries.append(local if release is None else release_entry(release, platform, version, build))
    return entries


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview-mac", type=Path, help="Use a local Mac ZIP for loopback preview only")
    args = parser.parse_args()
    try:
        entries = latest_builds(json.load(sys.stdin), args.preview_mac)
    except (KeyError, OSError, TypeError, ValueError, plistlib.InvalidFileException, zipfile.BadZipFile) as error:
        raise SystemExit(f"Cannot generate release history: {error}") from error

    print(json.dumps(entries, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
