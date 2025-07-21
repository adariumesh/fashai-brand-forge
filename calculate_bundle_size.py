#!/usr/bin/env python3
import os
import json
from pathlib import Path

# Paths
assets_dir = "/Users/adariprasad/weapon/Promptheos/fashai-brand-forge/dist/assets"
stats_dir = "/Users/adariprasad/weapon/Promptheos/fashai-brand-forge/stats"

print("🔍 PROMPTHEOS REAL BUNDLE SIZE ANALYSIS")
print("=" * 50)

# Create stats directory if needed
os.makedirs(stats_dir, exist_ok=True)

# Get all files
assets = []
total_size = 0
js_size = 0
css_size = 0

for file_path in Path(assets_dir).glob("*"):
    if file_path.is_file():
        size = file_path.stat().st_size
        total_size += size
        
        file_info = {
            "name": file_path.name,
            "size": size,
            "sizeKB": round(size / 1024, 2),
            "type": file_path.suffix[1:] if file_path.suffix else "unknown"
        }
        assets.append(file_info)
        
        if file_path.suffix == ".js":
            js_size += size
        elif file_path.suffix == ".css":
            css_size += size

# Sort by size (largest first)
assets.sort(key=lambda x: x["size"], reverse=True)

js_files = [f for f in assets if f["type"] == "js"]
css_files = [f for f in assets if f["type"] == "css"]

# Results
total_kb = round(total_size / 1024)
total_mb = round(total_size / 1024 / 1024, 2)
target_kb = 300  # Phase 1 target
estimated_kb = 280  # Previous estimate

print(f"\n📦 BUNDLE COMPOSITION:")
print(f"   Total Files: {len(assets)}")
print(f"   JavaScript Files: {len(js_files)} ({round(js_size / 1024)} KB)")
print(f"   CSS Files: {len(css_files)} ({round(css_size / 1024)} KB)")

print(f"\n📏 SIZE COMPARISON:")
print(f"   ACTUAL SIZE: {total_kb} KB ({total_mb} MB)")
print(f"   ESTIMATED SIZE: {estimated_kb} KB")
print(f"   PHASE 1 TARGET: {target_kb} KB")

# Target comparison
difference = total_kb - target_kb
if total_kb <= target_kb:
    print(f"   ✅ WITHIN TARGET by {target_kb - total_kb} KB")
else:
    print(f"   ⚠️  EXCEEDS TARGET by {difference} KB ({round((difference / target_kb) * 100)}%)")

# Estimate accuracy
estimate_diff = total_kb - estimated_kb
if estimate_diff != 0:
    print(f"   📊 ESTIMATE ERROR: {'+' if estimate_diff > 0 else ''}{estimate_diff} KB ({'+' if estimate_diff > 0 else ''}{round((estimate_diff / estimated_kb) * 100)}%)")

print(f"\n🔍 LARGEST FILES:")
for i, file in enumerate(assets[:8], 1):
    percentage = round((file["size"] / total_size) * 100, 1)
    print(f"   {i}. {file['name']} - {file['sizeKB']} KB ({percentage}%)")

# Key file analysis
vendor_file = next((f for f in assets if "vendor" in f["name"]), None)
canvas_file = next((f for f in assets if "canvas" in f["name"]), None)
main_file = next((f for f in assets if f["name"].startswith("index-") and f["type"] == "js"), None)

print(f"\n💡 KEY COMPONENTS:")
if vendor_file:
    vendor_pct = round((vendor_file["size"] / total_size) * 100, 1)
    print(f"   • Vendor (React, etc): {vendor_file['sizeKB']} KB ({vendor_pct}%)")

if canvas_file:
    canvas_pct = round((canvas_file["size"] / total_size) * 100, 1)
    print(f"   • Canvas/Fabric.js: {canvas_file['sizeKB']} KB ({canvas_pct}%)")

if main_file:
    main_pct = round((main_file["size"] / total_size) * 100, 1)
    print(f"   • Main application: {main_file['sizeKB']} KB ({main_pct}%)")

# Performance metrics
print(f"\n⚡ PERFORMANCE IMPACT:")
download_3g = round(total_size / 400)  # 400 KB/s
download_fast_3g = round(total_size / (1500 * 1024), 1)  # 1.5 MB/s
parse_time = round(js_size / 1024 / 100)  # Rough estimate

print(f"   • Download on 3G (~400 KB/s): {download_3g} seconds")
print(f"   • Download on Fast 3G (~1.5 MB/s): {download_fast_3g} seconds")
print(f"   • Estimated JS parse time: {parse_time} seconds")

# Recommendations
print(f"\n🚀 RECOMMENDATIONS:")
if total_kb > target_kb:
    print(f"   1. Reduce bundle by {difference} KB to meet Phase 1 target")
    
    if canvas_file and canvas_file["sizeKB"] > 100:
        print(f"   2. Lazy load canvas/fabric.js ({canvas_file['sizeKB']} KB)")
    
    if vendor_file and vendor_file["sizeKB"] > 150:
        print(f"   3. Split vendor bundle ({vendor_file['sizeKB']} KB)")
    
    print(f"   4. Enable tree shaking for unused code")
    print(f"   5. Use dynamic imports for route splitting")
else:
    print(f"   ✅ Bundle meets Phase 1 target!")
    print(f"   • Monitor size as features are added")
    print(f"   • Consider further optimization for mobile")

# Save results
results = {
    "timestamp": "2025-01-20T00:00:00Z",
    "summary": {
        "actualSizeKB": total_kb,
        "actualSizeMB": total_mb,
        "estimatedSizeKB": estimated_kb,
        "targetSizeKB": target_kb,
        "meetsTarget": total_kb <= target_kb,
        "estimateAccuracy": round(((estimated_kb - total_kb) / estimated_kb) * 100),
        "reductionNeeded": max(0, difference)
    },
    "breakdown": {
        "totalFiles": len(assets),
        "jsFiles": len(js_files),
        "cssFiles": len(css_files),
        "jsSizeKB": round(js_size / 1024),
        "cssSizeKB": round(css_size / 1024)
    },
    "largestFiles": assets[:10],
    "performance": {
        "downloadTime3G": download_3g,
        "downloadTimeFast3G": download_fast_3g,
        "estimatedParseTime": parse_time
    }
}

with open(f"{stats_dir}/real-bundle-metrics.json", "w") as f:
    json.dump(results, f, indent=2)

print(f"\n📄 Detailed metrics saved to stats/real-bundle-metrics.json")
print("=" * 50)
print(f"🎯 FINAL RESULT: {total_kb} KB ({'MEETS' if total_kb <= target_kb else 'EXCEEDS'} Phase 1 target)")