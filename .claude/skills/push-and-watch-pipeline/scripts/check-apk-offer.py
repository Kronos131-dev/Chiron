#!/usr/bin/env python3

"""Check that the Android app can offer the APK built from a given commit.

The phone reads the latest GitHub release and stays silent whenever something in it is unexpected:
no error, no log. This replays its conditions, read from the app's own source, against the live
release.

Usage:  python3 .claude/skills/push-and-watch-pipeline/scripts/check-apk-offer.py [--sha <commit>]
The commit defaults to HEAD. Run it from the repository root, once `Build APK` is green.
Exits 0 when the release can be offered, 1 otherwise.
"""

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.request

SERVICE = os.path.join("chiron-front", "src", "app", "service", "maj-apk.service.ts")
SOURCE_APK = os.path.join(
    "chiron-front", "android", "app", "src", "main", "java",
    "com", "kronos", "chiron", "maj", "SourceApk.java",
)
TIMEOUT_SECONDS = 20


def fail(message):
    print(f"FAILED: {message}", file=sys.stderr)
    sys.exit(1)


def read(path):
    try:
        with open(path, encoding="utf-8") as source:
            return source.read()
    except FileNotFoundError:
        fail(f"{path} not found. Run this from the Chiron repository root.")


def constant(source, path, pattern):
    match = re.search(pattern, source)
    if not match:
        fail(f"{path} no longer matches /{pattern}/. Update this script to follow the app.")
    return match.group(1)


def head_commit():
    return subprocess.run(
        ["git", "rev-parse", "HEAD"], capture_output=True, text=True, check=True
    ).stdout.strip()


def latest_release(url):
    request = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json"})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return json.load(response)
    except OSError as error:
        fail(f"{url} did not answer: {error}. The phone would stay silent too; try again shortly.")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--sha", help="full commit the APK must come from (default: HEAD)")
    sha = parser.parse_args().sha or head_commit()

    service = read(SERVICE)
    url = constant(service, SERVICE, r"DERNIERE_VERSION = '([^']+)'")
    file_name = constant(service, SERVICE, r"FICHIER = '([^']+)'")
    tag_pattern = constant(service, SERVICE, r"ETIQUETTE = /(.+)/;")
    downloads = constant(read(SOURCE_APK), SOURCE_APK, r'PUBLICATIONS =\s*"([^"]+)"')

    release = latest_release(url)
    tag = release["tag_name"]
    problems = []

    if sha not in (release.get("body") or ""):
        problems.append(f"the latest release is {tag}, which was not built from {sha[:7]}")
    if not re.match(tag_pattern, tag):
        problems.append(f"the tag {tag} does not match /{tag_pattern}/, so the app ignores it")

    asset = next((a for a in release["assets"] if a["name"] == file_name), None)
    if asset is None:
        problems.append(f"{tag} carries no {file_name}")
    else:
        if not asset.get("digest"):
            problems.append(f"{file_name} has no digest yet, and the app waits for one")
        if not asset["browser_download_url"].startswith(downloads):
            problems.append(f"{asset['browser_download_url']} is refused by SourceApk")

    if problems:
        fail("; ".join(problems) + ".")
    print(f"SUCCESS: {tag} was built from {sha[:7]} and the app can offer it.")


if __name__ == "__main__":
    main()
