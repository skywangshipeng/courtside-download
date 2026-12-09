import json
import plistlib
import re
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo


ROOT = Path(__file__).resolve().parents[1]
IOS_TAG = re.compile(r"ios-(?P<version>\d+\.\d+\.\d+)-build-(?P<build>[1-9]\d*)")
SHANGHAI = ZoneInfo("Asia/Shanghai")
BULLET = re.compile(r"^(?:[-*+]|\d+[.)])\s+(.+)$")
MARKDOWN_LINK = re.compile(r"!?\[([^\]]*)\]\([^)]*\)")
NOTE_LABEL = re.compile(r"^\*\*(.+?)\*\*\s*[：:]\s*(.+)$")


def release_notes(release):
    bullets, paragraphs = [], []
    for raw_line in (release.get("body") or "").splitlines():
        line = raw_line.strip()
        if not line or line == release.get("name") or line.startswith("#"):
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


def release_entry(release, version, build):
    tag = release["tag_name"]
    asset_name = f"CourtSide-iOS-{version}-build-{build}.ipa"
    assets = [asset for asset in release["assets"] if asset["name"] == asset_name]
    if len(assets) != 1 or assets[0]["state"] != "uploaded" or assets[0]["size"] <= 0:
        raise ValueError(f"{tag}: missing uploaded asset {asset_name}")
    download_url = assets[0]["browser_download_url"]

    manifest_url = f"releases/ios/{version}-build-{build}/manifest.plist"
    with (ROOT / manifest_url).open("rb") as file:
        manifest = plistlib.load(file)

    item, = manifest["items"]
    package_urls = [
        asset["url"] for asset in item["assets"] if asset["kind"] == "software-package"
    ]
    if package_urls != [download_url] or item["metadata"]["bundle-version"] != version:
        raise ValueError(f"{tag}: {manifest_url} does not match the release IPA and version")

    published_at = datetime.strptime(release["published_at"], "%Y-%m-%dT%H:%M:%S%z")
    return {
        "platform": "ios",
        "version": version,
        "build": build,
        "date": published_at.astimezone(SHANGHAI).date().isoformat(),
        "publishedAt": published_at.isoformat(),
        "manifestURL": manifest_url,
        "notes": release_notes(release),
    }


def latest_builds(pages):
    versions = {}
    for page in pages:
        for release in page:
            tag = release["tag_name"]
            if not tag.startswith("ios-") or release["draft"] or release.get("prerelease"):
                continue
            match = IOS_TAG.fullmatch(tag)
            if not match:
                raise ValueError(f"{tag}: expected ios-<version>-build-<number>")
            version, build = match["version"], int(match["build"])
            if version not in versions or build > versions[version][0]:
                versions[version] = (build, release)

    newest_first = sorted(versions, key=lambda version: tuple(map(int, version.split("."))), reverse=True)
    return [release_entry(versions[version][1], version, versions[version][0]) for version in newest_first]


def main():
    try:
        entries = latest_builds(json.load(sys.stdin))
    except (KeyError, OSError, TypeError, ValueError, plistlib.InvalidFileException) as error:
        raise SystemExit(f"Cannot generate iOS release history: {error}") from error

    print(json.dumps(entries, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
