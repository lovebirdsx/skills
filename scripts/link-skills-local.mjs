#!/usr/bin/env node
// Installs this repo's skills into the local harness skill directories by
// running scripts/link-skills.sh, after pruning links for skills that were
// removed or renamed from the repo.
// Run it after adding, removing, or renaming a skill: `npm run link-skills`.
// On Windows it forces native symlinks, because Git Bash's `ln -s` copies
// instead of linking without MSYS=winsymlinks:nativestrict, and copies stop
// following the repo.

import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readlinkSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillsRoot = join(repo, "skills");
const skipped = new Set(["deprecated", "misc", "node_modules"]);
const dests = [join(homedir(), ".claude", "skills"), join(homedir(), ".agents", "skills")];

const skills = findSkills(skillsRoot);

for (const dest of dests) pruneStaleLinks(dest);

process.exit(runLinkScript());

function findSkills(dir) {
  const found = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || skipped.has(entry.name)) continue;

    const path = join(dir, entry.name);

    if (existsSync(join(path, "SKILL.md"))) found.push(path);
    found.push(...findSkills(path));
  }

  return found;
}

function pruneStaleLinks(dest) {
  if (!existsSync(dest)) return;

  // link-skills.sh reports a destination that is itself a symlink into the repo.
  if (lstatSync(dest).isSymbolicLink()) return;

  for (const entry of readdirSync(dest, { withFileTypes: true })) {
    if (!entry.isSymbolicLink()) continue;

    const link = join(dest, entry.name);
    const target = resolve(dest, readlinkSync(link));

    if (!isInside(skillsRoot, target) || skills.includes(target)) continue;

    rmSync(link);
    console.log(`removed stale link ${entry.name} -> ${target}`);
  }
}

function isInside(parent, child) {
  const rel = relative(parent, child);

  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

function runLinkScript() {
  const env = { ...process.env };

  if (process.platform === "win32") env.MSYS = "winsymlinks:nativestrict";

  const bash = findBash();

  if (!bash) {
    console.error("Could not find Git Bash. Install Git for Windows, or run `bash scripts/link-skills.sh` from Git Bash.");
    return 1;
  }

  // Git Bash accepts forward slashes, and they survive argument passing on Windows.
  const script = join(repo, "scripts", "link-skills.sh").replaceAll("\\", "/");
  const result = spawnSync(bash, [script], { cwd: repo, env, stdio: "inherit" });

  if (result.error) {
    console.error(`Could not run ${script} with ${bash}: ${result.error.message}`);
    return 1;
  }

  return result.status ?? 1;
}

function findBash() {
  if (process.platform !== "win32") return "bash";

  // pwsh's `bash` is often WSL, which would install into the Linux home
  // directory. Prefer Git Bash, and only accept a PATH `bash` if it is MSYS.
  const candidates = [
    process.env.ProgramFiles && join(process.env.ProgramFiles, "Git", "bin", "bash.exe"),
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Programs", "Git", "bin", "bash.exe"),
    process.env.ProgramW6432 && join(process.env.ProgramW6432, "Git", "bin", "bash.exe"),
    process.env.ProgramFiles && join(process.env.ProgramFiles, "Git", "usr", "bin", "bash.exe"),
    "bash",
  ].filter(Boolean);

  for (const bash of candidates) {
    if (bash !== "bash" && !existsSync(bash)) continue;

    const probe = spawnSync(bash, ["-c", "uname -s"], { encoding: "utf8" });

    if (probe.status === 0 && /(MINGW|MSYS|CYGWIN)/i.test(probe.stdout)) return bash;
  }

  return null;
}
