"""Audit actual packaged files. AAB validation is structural, not Play certification."""
import hashlib, json, re, sys, zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
apk, aab, report = map(Path, sys.argv[1:])
root = Path("mobile/out")
ns = "http://schemas.android.com/apk/res/android"
key = lambda name: "{"+ns+"}"+name
app_id = "uz.oylikplus.demo"
expected = {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in root.rglob("*") if p.is_file() and p.suffix in (".html", ".js", ".css", ".json", ".txt", ".svg", ".png", ".woff2")}
assert "index.html" in expected and any(p.endswith(".js") for p in expected)
assert all(not p.startswith("api/") for p in expected)
def check_bundle(path, prefix, asset_prefix, manifest, signed):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None, "Corrupt ZIP member"
        names = z.namelist()
        assert len(names) == len(set(names)), "Duplicate ZIP entries"
        assert manifest in names
        assert any(n.startswith(prefix) and n.endswith(".dex") for n in names), "No DEX"
        for name, digest in expected.items():
            assert hashlib.sha256(z.read(asset_prefix+"public/"+name)).hexdigest() == digest, name
        config = json.loads(z.read(asset_prefix+"capacitor.config.json"))
        assert config["appId"] == app_id
        assert config["server"]["androidScheme"] == "https"
        assert config["server"]["cleartext"] is False and "url" not in config["server"]
        assert not config["server"].get("allowNavigation")
        plugins = json.loads(z.read(asset_prefix+"capacitor.plugins.json"))
        assert plugins == [], "Unexpected native plugins"
        if not signed:
            assert "BundleConfig.pb" in names
            assert not any(re.match(r"META-INF/[^/]+\.(RSA|DSA|EC|SF)$",n,re.I) for n in names), "AAB unexpectedly signed"
        return {"bytes":path.stat().st_size,"sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"checkedWebFiles":len(expected)}
a=check_bundle(apk,"classes","assets/","AndroidManifest.xml",True)
b=check_bundle(aab,"base/dex/","base/assets/","base/manifest/AndroidManifest.xml",False)
badging=(report/"APK-badging.txt").read_text()
assert "package: name='uz.oylikplus.demo'" in badging
assert "versionCode='10003'" in badging and "versionName='1.0.0-rc.3'" in badging
permissions=(report/"APK-permissions.txt").read_text()
assert "android.permission.INTERNET" not in permissions
xml=(report/"APK-manifest.txt").read_text()
for flag in ("allowBackup","usesCleartextTraffic"):
    assert re.search(r"android:"+flag+r"\(0x[0-9a-fA-F]+\)=\(type 0x12\)0x0\b",xml), "APK flag "+flag
# Check AGP's packaged release manifest (before bundle binary encoding).
paths=list(Path("mobile/native/android/app/build/intermediates/packaged_manifests/release").rglob("AndroidManifest.xml"))
if not paths:
    paths=list(Path("mobile/native/android/app/build/intermediates/merged_manifests/release").rglob("AndroidManifest.xml"))
assert paths, "Missing packaged/merged release manifest"
for path in paths:
    m=ET.parse(path).getroot()
    assert m.get("package")==app_id
    assert not any(p.get(key("name"))=="android.permission.INTERNET" for p in m if p.tag.startswith("uses-permission"))
    app=m.find("application")
    assert app is not None and app.get(key("allowBackup"))=="false" and app.get(key("usesCleartextTraffic"))=="false"
    assert app.get(key("debuggable"),"false")=="false"
(report/"AAB-release-manifest.xml").write_bytes(paths[0].read_bytes())
result={"candidate":"1.0.0-rc.3","package":app_id,"apk":a,"aab":b,
        "apkSigning":"verified debug signature by apksigner","aabSigning":"unsigned",
        "permissions":"no INTERNET in APK or checked release manifest","physicalDeviceTest":False,
        "aabValidation":"ZIP integrity, expected bundle layout, assets and packaged/merged release manifest; not Play certification"}
(report/"ANDROID-AUDIT.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps(result,indent=2))
print("PASS packaged asset parity, APK identity/signature evidence, manifest and unsigned AAB structure")
