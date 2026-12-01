"""Run only from mobile/native after cap add/sync, no remote backend."""
import json, re
from pathlib import Path
import xml.etree.ElementTree as ET
ns = "http://schemas.android.com/apk/res/android"
key = lambda name: "{"+ns+"}"+name
ET.register_namespace("android", ns)
config = json.loads(Path("capacitor.config.json").read_text())
assert config["appId"] == "uz.oylikplus.demo"
assert config["server"] == {"androidScheme": "https", "cleartext": False}
manifest = Path("android/app/src/main/AndroidManifest.xml")
tree = ET.parse(manifest)
root = tree.getroot()
for node in list(root):
    if node.tag in ("uses-permission", "uses-permission-sdk-23") and node.get(key("name")) == "android.permission.INTERNET":
        root.remove(node)
app = root.find("application")
assert app is not None
app.set(key("allowBackup"), "false")
app.set(key("usesCleartextTraffic"), "false")
tree.write(manifest, encoding="utf-8", xml_declaration=True)
gradle = Path("android/app/build.gradle")
text = gradle.read_text()
text, n = re.subn(r'\bversionCode\s+\d+', 'versionCode 10002', text)
assert n == 1, "Unexpected versionCode template"
text, n = re.subn(r'\bversionName\s+["\x27][^"\x27]+["\x27]', 'versionName "1.0.0-rc.2"', text)
assert n == 1, "Unexpected versionName template"
gradle.write_text(text)
print("PASS native source manifest hardening and RC version")
