#!/usr/bin/env python3
"""Targeted source-policy and high-confidence secret checks. No secret values printed."""
import pathlib, re, subprocess, sys
root=pathlib.Path(__file__).resolve().parents[1]
findings=[]
def fail(path,line,rule):
    findings.append((str(path),line,rule))
rules={
    "private-key":re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----"),
    "github-token":re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b"),
    "aws-access-key":re.compile(r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"),
    "google-api-key":re.compile(r"\bAIza[A-Za-z0-9_-]{35}\b"),
    "stripe-live":re.compile(r"\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b"),
}
for name in subprocess.check_output(["git","ls-files","-z"],cwd=root).decode().split("\0"):
    if not name: continue
    p=root/name
    if not p.is_file(): continue
    if p.suffix.lower() in {".jks",".keystore",".p12",".pfx",".key"}: fail(name,0,"tracked-key-material")
    if p.stat().st_size>5_000_000: continue
    raw=p.read_bytes()
    if b"\0" in raw: continue
    try: lines=raw.decode("utf-8").splitlines()
    except UnicodeDecodeError: continue
    for i,line in enumerate(lines,1):
        # Pattern definitions do not contain any matching concrete token.
        for rule,pattern in rules.items():
            if pattern.search(line): fail(name,i,rule)
        if name.startswith(("app/","lib/","shared/")) and p.suffix in {".ts",".tsx",".mjs",".js"}:
            if re.search(r"\$(?:queryRawUnsafe|executeRawUnsafe)\s*\(",line): fail(name,i,"unsafe-sql")
            if re.search(r"\b(?:eval|new Function)\s*\(",line): fail(name,i,"dynamic-code")
        if name.startswith("mobile/connected-test/") and p.suffix==".java":
            if re.search(r"setHostnameVerifier\s*\(|setDefaultHostnameVerifier\s*\(|setSSLSocketFactory\s*\(|setDefaultSSLSocketFactory\s*\(",line): fail(name,i,"custom-tls-verification-review")
            if re.search(r"\bLog\.[vdiew]\s*\(",line): fail(name,i,"native-log-review")
for path,line,rule in findings: print(f"FAIL {path}:{line} {rule}")
print(f"Targeted source checks: {len(findings)} finding(s); not a full SAST or history scan.")
sys.exit(bool(findings))
