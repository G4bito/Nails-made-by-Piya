import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const url = "http://127.0.0.1:5173/";

async function alreadyRunning() {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(2500),
      redirect: "error",
    });
    const html = await response.text();
    return response.ok && html.includes("/@vite/client") &&
      html.includes("<title>Nails Made by Piya</title>");
  } catch {
    return false;
  }
}

if (await alreadyRunning()) {
  console.log("Nails Made by Piya is already running at " + url);
} else {
  const pkg = new URL(import.meta.resolve("vite/package.json"));
  const cli = new URL(JSON.parse(readFileSync(pkg, "utf8")).bin.vite, pkg);
  if (!args.some(arg => arg === "--host" || arg.startsWith("--host="))) {
    process.argv.push("--host", "127.0.0.1");
  }
  await import(cli.href);
}
