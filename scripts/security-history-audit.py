#!/usr/bin/env python3
"""Scan unique reachable Git blobs, never print secret values or raw matching lines."""
import subprocess, re, sys, pathlib
root=pathlib.Path(__file__).resolve().parents[1]
def git(*args):
    return subprocess.check_output(["git",*args],cwd=root)
if git("rev-parse","--is-shallow-repository").strip()!=b"false":
    raise SystemExit("FAIL shallow history")
patterns={
 "private-key": re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----"),
 "github-token": re.compile(rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b"),
 "aws-access-key": re.compile(rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"),
 "google-api-key": re.compile(rb"\bAIza[A-Za-z0-9_-]{35}\b"),
 "stripe-live": re.compile(rb"\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b"),
}
objects={}
for row in git("rev-list","--objects","HEAD").splitlines():
    sha,_,name=row.partition(b" ")
    objects[sha]=name
checks=subprocess.check_output(["git","cat-file","--batch-check=%(objectname) %(objecttype) %(objectsize)"],input=b"\n".join(objects)+b"\n",cwd=root)
blobs=[];large=0;findings=0
for row in checks.splitlines():
    parts=row.split()
    if len(parts)!=3 or parts[1]==b"missing": raise SystemExit("FAIL Git object unavailable")
    sha,kind,size=parts
    if kind!=b"blob":continue
    if pathlib.PurePosixPath(objects[sha].decode("utf-8","replace")).suffix.lower() in {".jks",".keystore",".p12",".pfx",".key"}:
        print("FAIL tracked key material blob",sha.decode());findings+=1
    if int(size)>5_000_000: large+=1;continue
    blobs.append(sha)
if len(blobs)>50000:raise SystemExit("FAIL history scan scope exceeds safe limit; partition review required")
process=subprocess.Popen(["git","cat-file","--batch"],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
binary=0;scanned=0
try:
    for sha in blobs:
        process.stdin.write(sha+b"\n");process.stdin.flush()
        header=process.stdout.readline().split()
        if len(header)!=3 or header[0]!=sha or header[1]!=b"blob":raise RuntimeError("Unexpected Git blob")
        size=int(header[2]);content=process.stdout.read(size)
        if len(content)!=size or process.stdout.read(1)!=b"\n":raise RuntimeError("Truncated Git blob")
        if b"\0" in content:binary+=1;continue
        scanned+=1
        for rule,regex in patterns.items():
            if regex.search(content):print("FAIL",sha.decode(),rule);findings+=1
finally:
    process.stdin.close();process.stdout.close()
    if process.wait()!=0:raise SystemExit("FAIL Git object reader")
print(f"Reachable HEAD history: {scanned} text blobs, {binary} binary and {large} oversized blobs not searched; {findings} findings. Pattern scan only, not all refs or all secret types.")
sys.exit(bool(findings))
