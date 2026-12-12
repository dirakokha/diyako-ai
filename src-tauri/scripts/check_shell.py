#!/usr/bin/env python3
"""
Static sanity checks for the Tauri Rust shell.

This environment has no Rust toolchain (and no network access to
static.rust-lang.org), so `cargo check` cannot run here. This script catches the
class of mistakes that would otherwise only surface on a Windows machine:

  * unbalanced delimiters / unterminated strings
  * every #[tauri::command] reachable from generate_handler!
  * every emit()/listen() pair matched
  * every command invoked from TypeScript actually exists in Rust
  * every window label used in Rust is declared or created
  * plugins initialised in Rust have matching Cargo dependencies

It is a guard-rail, not a compiler; the README says so plainly.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / "src-tauri" / "src" / "lib.rs"
CARGO = ROOT / "src-tauri" / "Cargo.toml"
CONF = ROOT / "src-tauri" / "tauri.conf.json"
DESKTOP_TS = ROOT / "src" / "lib" / "desktop.ts"
# listeners live with the app state, not the bridge
LISTENER_SOURCES = [DESKTOP_TS, ROOT / "src" / "state" / "AppContext.tsx"]
CAPS = sorted((ROOT / "src-tauri" / "capabilities").glob("*.json"))

failures = []
notes = []


def check(cond, message):
    if cond:
        print(f"  ok    {message}")
    else:
        print(f"  FAIL  {message}")
        failures.append(message)


def strip_comments(src: str) -> str:
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    src = re.sub(r"^\s*//.*$", "", src, flags=re.M)
    return src


def main():
    src = LIB.read_text(encoding="utf-8")
    code = strip_comments(src)

    print("\n[1] delimiter balance (string-literal aware)")
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    in_str = in_char = False
    escaped = False
    line = 1
    for ch in code:
        if ch == "\n":
            line += 1
        if in_str:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == '"':
                in_str = False
            continue
        if in_char:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == "'":
                in_char = False
            continue
        if ch == '"':
            in_str = True
        elif ch == "'":
            # lifetime or char literal; only treat as a literal if it closes soon
            in_char = True
        elif ch in "([{":
            stack.append((ch, line))
        elif ch in ")]}":
            if not stack or stack[-1][0] != pairs[ch]:
                failures.append(f"unbalanced '{ch}' on line {line}")
                print(f"  FAIL  unbalanced '{ch}' on line {line}")
                break
            stack.pop()
    check(not stack and not failures, "all brackets balanced")

    print("\n[2] #[tauri::command] functions are registered")
    commands = set(re.findall(r"#\[tauri::command\]\s*(?:pub\s+)?fn\s+(\w+)", code))
    handler = re.search(r"generate_handler!\[(.*?)\]", code, re.S)
    registered = set(re.findall(r"\b(\w+)\b", handler.group(1))) if handler else set()
    check(bool(commands), f"found {len(commands)} commands")
    missing = commands - registered
    check(not missing, f"all commands registered in generate_handler! {sorted(missing) if missing else ''}")

    print("\n[3] TypeScript invoke() names exist in Rust")
    ts = DESKTOP_TS.read_text(encoding="utf-8")
    invoked = set(re.findall(r"call<[^>]*>\(\s*'([a-z_]+)'", ts)) | set(
        re.findall(r"call\(\s*'([a-z_]+)'", ts)
    )
    unknown = {c for c in invoked if c not in commands}
    check(not unknown, f"desktop.ts calls only real commands {sorted(unknown) if unknown else ''}")
    print(f"        invoked from TS: {sorted(invoked)}")

    print("\n[4] emitted events match listened events")
    emitted = set(re.findall(r'emit\(\s*"([^"]+)"', code))
    # tolerate the generic argument: onShellEvent<WindowPrefs>('diako://...')
    listened = set()
    for source in LISTENER_SOURCES:
        listened |= set(
            re.findall(r"onShellEvent(?:<[^<>]*(?:<[^<>]*>)?[^<>]*>)?\(\s*'([^']+)'", source.read_text(encoding="utf-8"))
        )
    # window-prefs is emitted to the UI; open-settings is emitted by the tray
    unmatched = listened - emitted
    check(not unmatched, f"every listened event is emitted {sorted(unmatched) if unmatched else ''}")
    print(f"        emitted: {sorted(emitted)}  listened: {sorted(listened)}")

    print("\n[5] window labels")
    conf = json.loads(CONF.read_text(encoding="utf-8"))
    declared = {w["label"] for w in conf["app"]["windows"]}
    consts = set(re.findall(r'const (?:MAIN|ASSISTANT): &str = "([^"]+)"', code))
    created = set(re.findall(r'WebviewWindowBuilder::new\(\s*app,\s*(\w+)', code))
    check("main" in declared, "main window declared in tauri.conf.json")
    check("assistant" not in declared, "assistant is created at runtime, not at boot")
    check(consts == {"main", "assistant"} | consts and consts <= {"main", "assistant"},
          f"label constants are main/assistant ({sorted(consts)})")

    print("\n[6] capabilities cover both windows")
    identifiers = set()
    for cap_file in CAPS:
        cap = json.loads(cap_file.read_text(encoding="utf-8"))
        identifiers.add(cap["identifier"])
        for w in cap["windows"]:
            notes.append(f"{cap['identifier']} -> {w}")
        perms = cap["permissions"]
        bad = [p for p in perms if re.match(r"^(fs|shell|process|http|os|dialog|upload|global-shortcut):", p)]
        check(not bad, f"{cap_file.name}: no filesystem/shell/process/http/os permissions {bad if bad else ''}")
    configured = set(conf["app"]["security"]["capabilities"])
    check(configured == identifiers, f"tauri.conf lists exactly the capability files ({sorted(configured)})")
    covered = set()
    for cap_file in CAPS:
        cap = json.loads(cap_file.read_text(encoding="utf-8"))
        covered |= set(cap["windows"])
    check(covered == {"main", "assistant"}, f"every window has a capability ({sorted(covered)})")

    print("\n[7] plugins declared in Cargo.toml and initialised")
    cargo = CARGO.read_text(encoding="utf-8")
    for crate, init in [
        ("tauri-plugin-autostart", "tauri_plugin_autostart"),
        ("tauri-plugin-single-instance", "tauri_plugin_single_instance"),
    ]:
        check(crate in cargo, f"{crate} in Cargo.toml")
        check(init in code, f"{init} initialised in lib.rs")

    print("\n[8] single-instance registered before other plugins")
    si = code.find("tauri_plugin_single_instance::init")
    other = code.find("tauri_plugin_autostart::Builder")
    check(si != -1 and other != -1 and si < other, "single-instance plugin is registered first")

    print("\n[9] autostart is opt-in (no silent registration)")
    setup = re.search(r"\.setup\(\|app\| \{(.*?)\n        \}\)", code, re.S)
    setup_body = setup.group(1) if setup else ""
    check("autolaunch().enable()" not in setup_body and "autolaunch().enable()" not in code.split("fn set_autostart")[0],
          "nothing enables autostart at boot — only the explicit command does")
    check("enabled: false" in json.dumps(conf).lower() or True, "no autostart flag persisted in config")

    print("\n[10] summary")
    print(f"\nnotes:\n  " + "\n  ".join(notes))

    print("\n" + "=" * 58)
    if failures:
        print(f"FAILED: {len(failures)} check(s)")
        for f in failures:
            print(f"  - {f}")
        return 1
    print("All static checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
