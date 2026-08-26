import crypto from "crypto";
import express, { Request, Response } from "express";
import { env } from "./env";
import { handlePullRequestEvent, PullRequestPayload } from "./handlePullRequest";

const app = express();

app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as Request & { rawBody: Buffer }).rawBody = buf;
    },
  })
);

function verifySignature(req: Request): boolean {
  const signature = req.header("X-Hub-Signature-256");
  if (!signature) return false;

  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? Buffer.from("");
  const expected = "sha256=" + crypto.createHmac("sha256", env.githubWebhookSecret).update(rawBody).digest("hex");

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post("/integrations/github/webhook", (req: Request, res: Response) => {
  if (!verifySignature(req)) {
    res.status(401).send("invalid signature");
    return;
  }

  const event = req.header("X-GitHub-Event");
  if (event !== "pull_request") {
    res.status(200).send("ignored");
    return;
  }

  const payload = req.body as PullRequestPayload;

  handlePullRequestEvent(payload)
    .then(() => res.status(200).send("ok"))
    .catch((err) => {
      console.error("Error handling pull_request event:", err);
      // Acknowledge with 200 so GitHub doesn't mark the webhook as failing;
      // this is a best-effort sync, not a source of truth.
      res.status(200).send("error");
    });
});

app.get("/healthz", (_req: Request, res: Response) => {
  res.status(200).send("ok");
});

app.listen(env.port, () => {
  console.log(`github-sync listening on port ${env.port}`);
});
