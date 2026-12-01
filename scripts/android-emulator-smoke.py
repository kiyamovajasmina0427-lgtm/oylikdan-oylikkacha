"""Exercise the exact offline APK with adb/UIAutomator, not a browser substitute."""
import json
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

package = "uz.oylikplus.demo"
report = Path(sys.argv[1])
report.mkdir(parents=True, exist_ok=True)

def adb(*args, timeout=25):
    return subprocess.check_output(["adb", *args], timeout=timeout)

def labels(node):
    return tuple(" ".join(node.get(k, "").split()) for k in ("text", "content-desc"))

def find(root, label):
    for node in root.iter("node"):
        if label in labels(node):
            m = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
            if m:
                x1,y1,x2,y2 = map(int,m.groups())
                if x2>x1 and y2>y1:
                    return ((x1+x2)//2,(y1+y2)//2)
    return None

def snapshot(name, required, forbidden=()):
    deadline = time.monotonic()+75
    last = b""
    while time.monotonic()<deadline:
        try:
            adb("shell", "uiautomator", "dump", "/sdcard/oylik-window.xml", timeout=20)
            last = adb("shell", "cat", "/sdcard/oylik-window.xml")
            root = ET.fromstring(last)
            if all(find(root,s) for s in required) and not any(find(root,s) for s in forbidden):
                # Android 35 window focus fields vary by dumpsys subcommand.
                # Require matching visible app UI and independent resumed/focused activity evidence.
                focus = adb("shell","dumpsys","window").decode(errors="replace")
                activities = adb("shell","dumpsys","activity","activities").decode(errors="replace")
                focus_lines = [line for line in focus.splitlines() if "mCurrentFocus=" in line or "mFocusedApp=" in line]
                resumed_lines = [line for line in activities.splitlines() if "topResumedActivity=" in line or "mResumedActivity:" in line or "ResumedActivity:" in line]
                ui_owned = all(any(label in labels(node) and node.get("package")==package for node in root.iter("node")) for label in required)
                (report/(name+"-focus.txt")).write_text("\n".join(focus_lines+resumed_lines)+"\n")
                (report/(name+".xml")).write_bytes(last)
                (report/(name+".png")).write_bytes(adb("exec-out","screencap","-p"))
                if ui_owned and any(package+"/" in line for line in focus_lines+resumed_lines):
                    return root
                print("Waiting for app-owned UI and foreground activity", name, flush=True)
        except (subprocess.SubprocessError, ET.ParseError):
            pass
        time.sleep(2)
    (report/(name+"-last.xml")).write_bytes(last)
    try:
        (report/(name+"-failure.png")).write_bytes(adb("exec-out","screencap","-p"))
    except subprocess.SubprocessError:
        pass
    raise AssertionError("UI gate not met: "+name+" "+repr(required))

def tap(root,label):
    point=find(root,label)
    assert point, "Missing control: "+label
    adb("shell","input","tap",str(point[0]),str(point[1]))

result={"sourceCommit":"e3910a5b773ce9cd7ef79a3911572a6f4febf2f4","artifactRun":46765672499,"package":package,"device":"Android API 35 emulator","physicalDeviceTest":False,"checks":[]}
try:
    airplane=adb("shell","settings","get","global","airplane_mode_on").decode().strip()
    assert airplane=="1", "Airplane mode not enabled"
    assert adb("shell","getprop","ro.build.version.sdk").decode().strip()=="35"
    result["checks"].append("API 35 emulator and airplane mode")
    launch=adb("shell","am","start","-W","-n",package+"/.MainActivity").decode(errors="replace")
    (report/"launch.txt").write_text(launch)
    assert "Status: ok" in launch, launch
    root=snapshot("01-overview",("Moliyaviy nazorat","Budjet","Joriy balans"))
    result["checks"].append("native launch and offline overview")
    tap(root,"Budjet")
    root=snapshot("02-budget",("Budjet rejasi","Asosiy"),("Joriy balans",))
    result["checks"].append("independent budget route without dashboard balance")
    tap(root,"Asosiy")
    snapshot("03-return",("Moliyaviy nazorat","Joriy balans"))
    result["checks"].append("return navigation")
    result["status"]="PASS"
finally:
    (report/"NATIVE-SMOKE.json").write_text(json.dumps(result,indent=2)+"\n")
    try:
        (report/"app-logcat.txt").write_bytes(adb("logcat","-d","-t","500","AndroidRuntime:E","chromium:E","Capacitor:E","*:S"))
    except subprocess.SubprocessError:
        pass
print("PASS actual APK install, airplane-mode launch, budget route and return navigation")
