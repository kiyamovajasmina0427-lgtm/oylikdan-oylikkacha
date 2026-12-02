"""Verify explicit backup exclusions and safe manifest settings in source; actual OS behavior requires device QA."""
import pathlib, xml.etree.ElementTree as ET
root=pathlib.Path(__file__).resolve().parents[1]/"mobile/connected-test/app/src/main"
ns="{http://schemas.android.com/apk/res/android}"
app=ET.parse(root/"AndroidManifest.xml").getroot().find("application")
assert app is not None and app.get(ns+"allowBackup")=="false"
assert app.get(ns+"usesCleartextTraffic")=="false"
assert app.get(ns+"fullBackupContent")=="@xml/backup_rules"
assert app.get(ns+"dataExtractionRules")=="@xml/data_extraction_rules"
assert app.get(ns+"icon")=="@drawable/ic_test_app"
domains=set("root file database sharedpref external device_root device_file device_database device_sharedpref".split())
def verify(node):
    assert node is not None
    assert {x.get("domain") for x in node.findall("exclude") if x.get("path")=="."}==domains
    assert not node.findall("include")
verify(ET.parse(root/"res/xml/backup_rules.xml").getroot())
rules=ET.parse(root/"res/xml/data_extraction_rules.xml").getroot()
verify(rules.find("cloud-backup"));verify(rules.find("device-transfer"))
hosted=ET.parse(root/"res/xml/network_security_hosted.xml").getroot()
assert hosted.find("base-config").get("cleartextTrafficPermitted")=="false"
assert hosted.find("base-config/trust-anchors/certificates").get("src")=="system"
assert not hosted.findall("domain-config") and not hosted.findall("debug-overrides")
print("PASS explicit backup exclusions and hosted network source configuration")

# Compatibility policy: no biometric hardware is a mandatory install feature.
features=ET.parse(root/"AndroidManifest.xml").getroot().findall("uses-feature")
for name in ("android.hardware.fingerprint","android.hardware.biometrics.face","android.hardware.biometrics.iris"):
    matching=[feature for feature in features if feature.get(ns+"name")==name]
    assert len(matching)==1 and matching[0].get(ns+"required")=="false", name
activity=(root/"java/uz/oylikplus/connectedtest/MainActivity.java").read_text()
assert 'startupBlocked("SEC-01",e);return;' in activity
assert activity.index("FLAG_SECURE") < activity.index("api=new Api()") < activity.index("showWelcome();startupReady=true")
assert 'if(!startupReady)return;foreground=true;' in activity
assert 'catch(RuntimeException|LinkageError unavailable){return false;}' in activity
print("PASS optional biometric features and fail-closed startup source policy (not runtime validation)")
