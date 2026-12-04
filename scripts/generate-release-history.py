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


def release_entry(release):
    tag = release["tag_name"]
    match = IOS_TAG.fullmatch(tag)
    if not match:
        raise ValueError(f"{tag}: expected ios-<version>-build-<number>")

    version = match["version"]
    build = int(match["build"])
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
        "downloadURL": download_url,
        "manifestURL": manifest_url,
    }


def main():
    try:
        pages = json.load(sys.stdin)
        entries = [
            release_entry(release)
            for page in pages
            for release in page
            if release["tag_name"].startswith("ios-") and not release["draft"]
        ]
    except (KeyError, OSError, TypeError, ValueError, plistlib.InvalidFileException) as error:
        raise SystemExit(f"Cannot generate iOS release history: {error}") from error

    entries.sort(key=lambda entry: (entry["publishedAt"], entry["build"]), reverse=True)
    print(json.dumps(entries, indent=2))


if __name__ == "__main__":
    main()
