import { Statement } from "./statement.model.js";

import {
  enqueueStatement,
  getStatementQueue,
} from "../../queues/queue.service.js";

let timer: ReturnType<typeof setInterval> | undefined;
let activeRun: Promise<void> | undefined;

async function publishStatements() {
  const statements = await Statement.find({
    status: { $in: ["PENDING", "PROCESSING"] },
  })
    .sort({ updatedAt: 1 })
    .limit(20)
    .select("_id")
    .lean();

  const queue = getStatementQueue();

  for (const statement of statements) {
    const statementId = statement._id.toString();

    try {
      const job = await queue.getJob(
        `statement-${statementId}`
      );

      if (!job) {
        await enqueueStatement({ statementId });
      } else {
        const state = await job.getState();

        if (state === "failed") {
          await Statement.updateOne(
            {
              _id: statementId,
              status: {
                $in: ["PENDING", "PROCESSING"],
              },
            },
            {
              $set: {
                status: "FAILED",
                error: "Statement retry limit reached",
              },
            }
          );
        }

        if (state === "completed") {
          const pending = await Statement.exists({
            _id: statementId,
            status: {
              $in: ["PENDING", "PROCESSING"],
            },
          });

          if (pending) {
            await job.remove();
            await enqueueStatement({ statementId });
          }
        }
      }
    } catch {
      console.warn("Statement publishing failed");
    } finally {
      await Statement.updateOne(
        {
          _id: statementId,
          status: {
            $in: ["PENDING", "PROCESSING"],
          },
        },
        {
          $set: {
            updatedAt: new Date(),
          },
        }
      );
    }
  }
}

export function startStatementPublisher() {
  if (timer) return;

  const tick = () => {
    if (activeRun) return;

    activeRun = publishStatements()
      .catch(() => {
        console.error("Statement publisher error");
      })
      .finally(() => {
        activeRun = undefined;
      });
  };

  timer = setInterval(tick, 5000);

  tick();

  console.log("Statement publisher started");
}

export async function stopStatementPublisher() {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }

  await activeRun;
}