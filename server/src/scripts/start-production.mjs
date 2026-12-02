import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const children = new Map();

let shuttingDown = false;
let exitCode = 0;
let shutdownTimer;

function shutdown(code = 0) {
  exitCode = Math.max(exitCode, code);

  if (shuttingDown) return;

  shuttingDown = true;

  console.log(
    "Stopping FinLedger production processes..."
  );

  for (const child of children.values()) {
    child.kill("SIGTERM");
  }

  shutdownTimer = setTimeout(() => {
    for (const child of children.values()) {
      child.kill("SIGKILL");
    }

    process.exit(1);
  }, 25_000);

  shutdownTimer.unref();

  finishShutdown();
}

function finishShutdown() {
  if (
    shuttingDown &&
    children.size === 0
  ) {
    clearTimeout(shutdownTimer);

    process.exit(exitCode);
  }
}

function startProcess(name, relativePath) {
  const entry = fileURLToPath(
    new URL(relativePath, import.meta.url)
  );

  const child = spawn(
    process.execPath,
    [entry],
    {
      stdio: "inherit",

      env: {
        ...process.env,
        NODE_ENV: "production",
      },
    }
  );

  children.set(name, child);

  child.once("error", error => {
    console.error(
      `${name} failed to start:`,
      error.message
    );

    children.delete(name);

    shutdown(1);
    finishShutdown();
  });

  child.once("exit", (code, signal) => {
    children.delete(name);

    console.log(
      `${name} exited`,
      { code, signal }
    );

    if (!shuttingDown) {
      shutdown(1);
    }

    finishShutdown();
  });
}

process.once("SIGTERM", () => {
  shutdown();
});

process.once("SIGINT", () => {
  shutdown();
});

startProcess(
  "FinLedger API",
  "../dist/server.js"
);

if (process.env.QUEUE_ENABLED === "true") {
  startProcess(
    "FinLedger Worker",
    "../dist/workers/worker.js"
  );
}
