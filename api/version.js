// /api/version — 回傳目前部署的 Git Commit 短碼（Vercel 自動提供 VERCEL_GIT_COMMIT_SHA）
import { execSync } from "node:child_process";

let _cachedLocalSha = null;

function getLocalSha() {
  if (_cachedLocalSha !== null) return _cachedLocalSha;
  try {
    _cachedLocalSha = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    _cachedLocalSha = "";
  }
  return _cachedLocalSha;
}

export default async function handler(req, res) {
  const envSha = String(process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || "").trim();
  const sha = envSha ? envSha.slice(0, 7) : getLocalSha();
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ ok: true, sha: sha || "dev" });
}
