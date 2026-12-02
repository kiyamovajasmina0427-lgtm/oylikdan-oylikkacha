"""Native Android connected test: real Better Auth, PostgreSQL and finance API via adb reverse."""
import json, re, subprocess, sys, time, uuid
import xml.etree.ElementTree as ET
from pathlib import Path

report = Path(sys.argv[1])
report.mkdir(parents=True, exist_ok=True)
package = "uz.oylikplus.connectedtest"

def adb(*args, timeout=25):
    return subprocess.check_output(["adb", *args], timeout=timeout)

def dump():
    adb("shell","uiautomator","dump","/sdcard/g1-window.xml",timeout=20)
    return ET.fromstring(adb("shell","cat","/sdcard/g1-window.xml"))

def find(root, label, field=False):
    for n in root.iter("node"):
        if n.get("package") != package: continue
        if field and n.get("class") != "android.widget.EditText": continue
        if not field and n.get("class") == "android.widget.EditText": continue
        if label not in (n.get("text"),n.get("content-desc")): continue
        m=re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]",n.get("bounds",""))
        if m:
            x1,y1,x2,y2=map(int,m.groups())
            if x2>x1 and y2>y1:return (x1+x2)//2,(y1+y2)//2
    return None

def wait(label,field=False):
    until=time.monotonic()+75
    while time.monotonic()<until:
        try:
            root=dump()
            if find(root,label,field):return root
        except (subprocess.SubprocessError,ET.ParseError):pass
        time.sleep(1)
    raise AssertionError("Missing native control: "+label)

def tap(label,field=False):
    pt=find(wait(label,field),label,field)
    adb("shell","input","tap",str(pt[0]),str(pt[1]))

def fill(label,value,replace=False):
    tap(label,True)
    if replace:
        adb("shell","input","keyevent","KEYCODE_MOVE_END")
        adb("shell","input","keyevent",*["KEYCODE_DEL"]*20)
    adb("shell","input","text",value)
    adb("shell","input","keyevent","4")
    time.sleep(.3)

def setup_pin():
    wait("PIN kod o‘rnatish")
    fill("Yangi PIN","583921")
    fill("PIN kodni takrorlang","583921")
    tap("PIN kodni saqlash")

def evidence(name,label):
    root=wait(label)
    # Only post-auth synthetic screens; no credential screenshots.
    (report/(name+".xml")).write_bytes(ET.tostring(root))
    (report/(name+".png")).write_bytes(adb("exec-out","screencap","-p"))

result={"package":package,"mode":"isolated loopback test","physicalDeviceTest":False,"checks":[],"status":"FAIL"}
try:
    assert "Status: ok" in adb("shell","am","start","-W","-n",package+"/.MainActivity").decode()
    wait("Tizimga kirish")
    tap("Ro‘yxatdan o‘tish")
    wait("OneID orqali tasdiqlash")
    tap("OneID orqali tasdiqlash")
    wait("OneID hali ulanmagan. Faqat demo ma’lumotlardan foydalaning.")
    tap("MyID orqali tasdiqlash")
    wait("MyID hali ulanmagan. Kamera yoki biometrik ma’lumot olinmaydi.")
    tap("Demo ma’lumotlar bilan davom etish")
    wait("Pasport va shaxsiy ma’lumotlar")
    adb("shell","input","swipe","540","1700","540","500","350")
    tap("Demo ma’lumotlarni davom ettirish")
    wait("Telefon va SMS kodi")
    tap("SMS kod yuborish")
    wait("SMS provayder ulanmagan. Hech qanday SMS yuborilmadi.")
    tap("Demo kodni tasdiqlash")
    wait("Akkaunt yaratish")
    result["checks"].append("OneID/MyID placeholders, synthetic passport and SMS steps; no real verification")
    email="native"+uuid.uuid4().hex[:12]+"@example.test"
    password="SyntheticNativeTest12345"
    fill("Test email",email)
    fill("Parol",password)
    fill("Parolni takrorlang",password)
    tap("Akkaunt yaratish")
    setup_pin()
    evidence("01-registered","Joriy balans")
    result["checks"].append("native registration and authenticated backend workspace")
    tap("Budjet")
    fill("Boshlang‘ich balans","2000000",True)
    fill("Zaxira","500000",True)
    fill("Kunlik xarajat","50000",True)
    tap("Rejani saqlash")
    evidence("02-budget-saved","2 000 000 so‘m")
    result["checks"].append("native profile write and backend read")
    tap("Tranzaksiyalar")
    fill("Xarajat nomi","SyntheticExpense")
    fill("Summa","200000")
    tap("Xarajatni saqlash")
    evidence("03-ledger","SyntheticExpense · 200 000 so‘m")
    tap("Asosiy")
    evidence("04-balance","1 800 000 so‘m")
    result["checks"].append("native expense persisted and balance recalculated")
    adb("shell","input","keyevent","KEYCODE_HOME")
    time.sleep(2)
    adb("shell","am","start","-W","-n",package+"/.MainActivity")
    root=wait("Ilova qulflangan")
    assert not find(root,"Joriy balans"), "Balance visible behind lock"
    fill("PIN kod","111111")
    tap("Qulfni ochish")
    wait("PIN noto‘g‘ri. Qolgan urinishlar: 4")
    fill("PIN kod","583921")
    tap("Qulfni ochish")
    evidence("04b-unlocked","1 800 000 so‘m")
    result["checks"].append("background lock, incorrect PIN denial and correct PIN unlock")
    tap("Profil")
    tap("Chiqish")
    wait("Tizimga kirish")
    fill("Test email",email)
    fill("Parol",password)
    tap("Kirish")
    setup_pin()
    evidence("05-relogin","1 800 000 so‘m")
    result["checks"].append("logout, re-login and persisted account balance")
    tap("Moliyaviy vositalar")
    tap("Daromadlar")
    fill("Daromad nomi","SyntheticIncome")
    fill("Daromad summasi","100000")
    tap("Daromadni saqlash")
    wait("SyntheticIncome · +100 000 so‘m")
    tap("Asosiy")
    evidence("06-income","1 900 000 so‘m")
    tap("Moliyaviy vositalar")
    tap("Jamg‘arma maqsadlari")
    fill("Maqsad nomi","SyntheticGoal")
    fill("Maqsad summasi","500000")
    tap("Maqsad yaratish")
    wait("SyntheticGoal · 0 so‘m / 500 000 so‘m")
    tap("Asosiy")
    tap("Moliyaviy vositalar")
    tap("Moliyaviy statistika")
    evidence("07-analytics","100 000 so‘m")
    tap("Asosiy")
    tap("Moliyaviy vositalar")
    tap("Maoshgacha prognoz")
    evidence("08-forecast","Maoshgacha prognoz")
    result["checks"].append("separate income, goals, analytics and server forecast screens")
    result["status"]="PASS"
finally:
    (report/"G1-CONNECTED.json").write_text(json.dumps(result,indent=2)+"\n")
print("PASS native account registration, profile, expense, logout, login and persisted balance")
