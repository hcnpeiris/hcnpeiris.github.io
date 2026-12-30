#!/usr/bin/env python3
"""Trim CISA's Known Exploited Vulnerabilities catalog into data/kev.json for the Patch Alerts feed.

Usage: python3 scripts/update_kev.py <path-to-cisa-kev.json> <output-path>
"""
import json
import sys

LATEST = 8


def main(src, dst):
    with open(src, encoding="utf-8") as f:
        catalog = json.load(f)

    vulns = sorted(catalog["vulnerabilities"], key=lambda v: (v["dateAdded"], v["cveID"]), reverse=True)
    items = []
    for v in vulns[:LATEST]:
        desc = v.get("shortDescription", "").strip()
        if len(desc) > 220:
            desc = desc[:217].rsplit(" ", 1)[0] + "…"
        items.append({
            "cve": v["cveID"],
            "vendor": v.get("vendorProject", ""),
            "product": v.get("product", ""),
            "name": v.get("vulnerabilityName", ""),
            "added": v["dateAdded"],
            "due": v.get("dueDate", ""),
            "ransomware": v.get("knownRansomwareCampaignUse", "Unknown") == "Known",
            "summary": desc,
        })

    out = {
        "source": "CISA Known Exploited Vulnerabilities Catalog",
        "catalogVersion": catalog.get("catalogVersion"),
        "released": catalog.get("dateReleased"),
        "total": catalog.get("count", len(catalog["vulnerabilities"])),
        "items": items,
    }
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
