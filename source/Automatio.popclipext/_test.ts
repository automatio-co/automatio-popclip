import { answerOf, ask, buildGoal, client, type Http, KeyRefused } from "./agent";

type Answer = { status: number; data: unknown };

function fake(answers: Answer[]) {
  const seen: { method: string; url: string; data?: any }[] = [];
  const http: Http = {
    request: async (config) => {
      seen.push(config);
      const next = answers.shift();
      if (!next) throw new Error("no more answers");
      return next;
    },
  };
  return { http, seen };
}

function same(actual: unknown, expected: unknown, what: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  }
  print(`ok ${what}`);
}

async function fails(run: () => unknown): Promise<Error> {
  try {
    await run();
  } catch (error) {
    return error as Error;
  }
  throw new Error("it did not fail");
}

const ok = (data: unknown): Answer => ({ status: 200, data });

export async function test() {
  const goal = buildGoal("Is this true?", `  Water boils at 100 C. ${"x".repeat(30000)}`);
  same(goal.length, 25000, "a long text is cut to what the API takes");
  same(goal.startsWith("Is this true?\n\nAnswer in plain text"), true, "the instruction comes first");
  same(buildGoal(" ", "a").startsWith("Explain this text."), true, "an empty instruction has a default");

  same(answerOf({ status: "completed", result: " yes " }), "yes", "a finished task");
  same(answerOf({ status: "completed", result: "I have the facts. Here is the text:\n\n=== TEXT ===\n\nyes\n" }), "yes", "a remark before the answer is left out");
  same(answerOf({ status: "completed", result: "yes", stoppedEarly: "credit_limit" }), "yes\n\n(This may be incomplete: the task reached its credit limit.)", "a task that stopped early");
  same((await fails(() => answerOf({ status: "failed" }))).message, "The task failed.", "a failed task");
  same((await fails(() => answerOf({ status: "awaiting_input", result: "?" }))).message.includes("Open the task"), true, "a task that asks back");
  same((await fails(() => answerOf({ status: "completed", resultWithheld: true }))).message.includes("Google data"), true, "a withheld answer");

  const good = fake([ok({ jobId: "a/b", status: "running" }), ok({ status: "running" }), { status: 502, data: null }, ok({ status: "completed", result: "done" })]);
  same(await ask(good.http, "goal", 1), "done", "waits through one bad answer");
  same(good.seen.map((r) => `${r.method} ${r.url}`), ["POST agent", "GET agent/a%2Fb", "GET agent/a%2Fb", "GET agent/a%2Fb"], "the requests");
  same(good.seen[0].data.goal, "goal", "the goal is sent");

  const broke = fake([{ status: 402, data: { error: "Not enough credits.", remedy: { action: "Add credits." } } }]);
  same((await fails(() => ask(broke.http, "goal", 1))).message, "Not enough credits. Add credits.", "the API's own reason");
  const gone = fake([ok({ jobId: "a", status: "running" }), { status: 404, data: { error: "Task not found." } }]);
  same((await fails(() => ask(gone.http, "goal", 1))).message, "Task not found.", "a task that is gone ends the wait");

  // The real service, with a key that does not exist.
  same((await fails(() => ask(client("aut_wrong"), "goal", 1))) instanceof KeyRefused, true, "the real service refuses a wrong key");
  print("all passed");
}
