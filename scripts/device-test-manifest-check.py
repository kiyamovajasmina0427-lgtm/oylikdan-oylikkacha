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
