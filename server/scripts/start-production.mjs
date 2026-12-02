import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const children = new Map();

let shuttingDown = false;
let exitCode = 0;
let shutdownTimer;

function finishShutdown() {
  if (shuttingDown && children.size === 0) {
    clearTimeout(shutdownTimer);
    process.exit(exitCode);
  }
}

function shutdown(code = 0) {
  exitCode = Math.max(exitCode, code);

  if (shuttingDown) return;

  shuttingDown = true;

  console.log("[Supervisor] Shutting down...");

  for (const child of children.values()) {
    child.kill("SIGTERM");
  }

  shutdownTimer = setTimeout(() => {
    for (const child of children.values()) {
      child.kill("SIGKILL");
    }

    process.exit(1);
  }, 25000);

  shutdownTimer.unref();

  finishShutdown();
}

function startProcess(name, relativePath) {
  const entry = fileURLToPath(
    new URL(relativePath, import.meta.url)
  );

  console.log(`[Supervisor] Starting ${name}`);

  const child = spawn(process.execPath, [entry], {
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "production",
    },
  });

  children.set(name, child);

  child.once("error", (error) => {
    console.error(`[Supervisor] ${name} error`, error);

    children.delete(name);

    shutdown(1);
    finishShutdown();
  });

  child.once("exit", (code, signal) => {
    console.log(
      `[Supervisor] ${name} exited`,
      { code, signal }
    );

    children.delete(name);

    if (!shuttingDown) {
      shutdown(1);
    }

    finishShutdown();
  });
}

process.on("SIGTERM", () => shutdown(0));
process.on("SIGINT", () => shutdown(0));

startProcess("API", "../dist/server.js");

if (process.env.QUEUE_ENABLED === "true") {
  startProcess("Worker", "../dist/workers/worker.js");
}