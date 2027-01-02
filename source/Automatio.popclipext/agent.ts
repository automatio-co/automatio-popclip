import axios from "axios";

const API = "https://automatio.ai/api/v1/";
const MAX_GOAL = 25000;

/** Where the requests go. The test puts its own answers here. */
export interface Http {
  // biome-ignore lint/suspicious/noExplicitAny: the shape is checked where it is read
  request(config: { method: string; url: string; data?: unknown }): Promise<{ status: number; data: any }>;
}

export class KeyRefused extends Error {}

export function client(apiKey: string): Http {
  return axios.create({
    baseURL: API,
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    validateStatus: () => true,
  });
}

/** An agent can begin with a remark about its work. The line separates that from the text. */
const LINE = /^[ \t*`]*={3,}[ \t]*TEXT[ \t]*={3,}[ \t*`]*$/im;
function textOnly(answer: string): string {
  const line = LINE.exec(answer);
  if (!line) return answer.trim();
  return answer.slice(line.index + line[0].length).trim() || answer.slice(0, line.index).trim();
}

export function buildGoal(instruction: string, text: string): string {
  const head = `${instruction.trim() || "Explain this text."}\n\nAnswer in plain text without Markdown. Write a line that holds only === TEXT === directly before the answer: what stands above it is not used. The text to work on:\n`;
  return head + text.trim().slice(0, MAX_GOAL - head.length);
}

const EARLY: Record<string, string> = {
  credit_limit: "the task reached its credit limit",
  account_credits: "the account ran out of credits",
  step_limit: "the task reached its step limit",
  access_ended: "the API key lost its access",
  answer_cut_off: "the answer was too long",
};

interface Task {
  status: string;
  result?: string | null;
  stoppedEarly?: string | null;
  resultWithheld?: unknown;
}

/** The answer, or an error that says why there is none. */
export function answerOf(task: Task): string {
  if (task.resultWithheld) throw new Error("The answer uses your Google data, so it is shown only on automatio.ai.");
  if (task.status === "awaiting_input") {
    throw new Error("The agent asks a question or needs an approval. Open the task on automatio.ai to answer it.");
  }
  const answer = textOnly(task.result || "");
  const early = task.stoppedEarly ? EARLY[task.stoppedEarly] || "the task ended early" : "";
  if (!answer) {
    if (early) throw new Error(`There is no answer: ${early}.`);
    throw new Error(task.status === "completed" ? "The task ended without an answer." : `The task ${task.status}.`);
  }
  return early ? `${answer}\n\n(This may be incomplete: ${early}.)` : answer;
}

async function call(http: Http, method: string, url: string, data?: unknown) {
  const response = await http.request({ method, url, data });
  if (response.status >= 200 && response.status < 300) return response.data;
  if (response.status === 401) throw new KeyRefused("Automatio does not accept this API key.");
  const error = response.data?.error;
  const parts = [typeof error === "object" ? error?.message : error, response.data?.remedy?.action].filter(Boolean);
  throw Object.assign(new Error(parts.join(" ") || `Automatio answered with error ${response.status}.`), { status: response.status });
}

/** Starts a task and waits for its answer. The person can cancel in PopClip at any time. */
export async function ask(http: Http, goal: string, pause = 4000): Promise<string> {
  const { jobId } = await call(http, "POST", "agent", { goal, idempotencyKey: util.randomUuid() });
  for (let misses = 0; ; ) {
    await sleep(pause);
    let task: Task;
    try {
      task = await call(http, "GET", `agent/${encodeURIComponent(jobId)}`);
      misses = 0;
    } catch (error) {
      const status = (error as { status?: number }).status;
      const refused = error instanceof KeyRefused || (status !== undefined && status < 500 && status !== 429);
      if (refused || ++misses > 10) throw error;
      continue;
    }
    if (task.status !== "running") return answerOf(task);
  }
}
