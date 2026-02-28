import { BaseModule } from "./base_module.ts";
import { DevCompanionState, addTrace } from "../state.ts";

/**
 * Module for interpreting stack traces and identifying the likely layer of failure.
 */
export class StackTraceModule extends BaseModule {
  name = "StackTraceModule";

  async analyze(state: DevCompanionState): Promise<void> {
    addTrace(state, `[${this.name}] Starting deterministic analysis...`);

    const input = state.input_raw;
    const analysis = {
      error_type: this.extractErrorType(input),
      files: this.extractFiles(input),
      language_hints: this.extractLanguageHints(input),
      http_code: this.extractHttpCode(input),
      layer_scores: this.calculateLayerScores(input),
    };

    state.analysis = analysis;

    // Determine final layer based on highest score
    const scores = analysis.layer_scores;
    let maxScore = -1;
    let predictedLayer = "Unknown";

    for (const [layer, score] of Object.entries(scores)) {
      if ((score as number) > maxScore) {
        maxScore = score as number;
        predictedLayer = layer;
      }
    }

    state.final_prediction = predictedLayer;
    state.confidence = maxScore / 100;

    addTrace(state, `[${this.name}] Matched signals: ${this.getMatchedSignals(input).join(", ")}`);
    addTrace(state, `[Scoring] ${predictedLayer} score increased to ${maxScore}%`);
  }

  private extractErrorType(input: string): string {
    const match = input.match(/(\w+Error|Exception|Error:)\s*(.*)/i);
    return match ? match[1] : "Unknown";
  }

  private extractFiles(input: string): string[] {
    const fileMatches = input.matchAll(/at\s+.*?\((.*?):(\d+):(\d+)\)|at\s+(.*?):(\d+):(\d+)/g);
    const files = new Set<string>();
    for (const match of fileMatches) {
      files.add(match[1] || match[4]);
    }
    return Array.from(files);
  }

  private extractLanguageHints(input: string): string[] {
    const hints = [];
    if (input.includes(".js") || input.includes(".ts")) hints.push("JavaScript/TypeScript");
    if (input.includes(".py")) hints.push("Python");
    if (input.includes(".java")) hints.push("Java");
    if (input.includes(".go")) hints.push("Go");
    return hints;
  }

  private extractHttpCode(input: string): number | null {
    const match = input.match(/\b(400|401|403|404|500|502|503|504)\b/);
    return match ? parseInt(match[1]) : null;
  }

  private calculateLayerScores(input: string) {
    const scores = {
      frontend: 0,
      backend: 0,
      database: 0,
      network: 0,
      auth: 0,
    };

    // Logic for scoring
    if (input.match(/\b(500|502|503|504)\b/)) scores.backend += 40;
    if (input.match(/\b(401|403)\b/)) scores.auth += 60;
    if (input.match(/\b(CORS|window|document|DOM|React|Vue)\b/i)) scores.frontend += 50;
    if (input.match(/\b(SQLSTATE|SELECT|INSERT|UPDATE|DELETE|Postgres|MySQL|MongoDB|Prisma|Sequelize)\b/i)) scores.database += 60;
    if (input.match(/\b(ECONNREFUSED|ETIMEDOUT|ENOTFOUND|SocketException|fetch failed)\b/i)) scores.network += 50;
    if (input.match(/\b(controller|service|handler|api|express|koa|nest|fastify)\b/i)) scores.backend += 30;
    if (input.match(/\b(at file\.js:)\b/i)) scores.frontend += 20;

    // Normalize scores to max 100 for each
    return scores;
  }

  private getMatchedSignals(input: string): string[] {
    const signals = [];
    if (input.match(/\b(500|502|503|504)\b/)) signals.push("HTTP 5xx");
    if (input.match(/\b(401|403)\b/)) signals.push("HTTP 4xx Auth");
    if (input.match(/\b(CORS)\b/i)) signals.push("CORS");
    if (input.match(/\b(ECONNREFUSED)\b/i)) signals.push("ECONNREFUSED");
    if (input.match(/\b(SQLSTATE)\b/i)) signals.push("SQLSTATE");
    return signals;
  }

  generateReproductionPlan(state: DevCompanionState): string[] {
    const layer = state.final_prediction;
    const plans: Record<string, string[]> = {
      frontend: [
        "Open browser developer tools (Console and Network tabs).",
        "Clear browser cache and local storage.",
        "Attempt to trigger the error by re-performing the UI action.",
      ],
      backend: [
        "Check server-side logs for detailed error messages.",
        "Verify API endpoint availability using cURL or Postman.",
        "Restart the backend service to clear transient states.",
      ],
      database: [
        "Check database connection strings and credentials.",
        "Verify database server uptime and resource usage.",
        "Run the problematic query manually in a DB client.",
      ],
      network: [
        "Verify network connectivity between services.",
        "Check firewall rules and proxy configurations.",
        "Test DNS resolution for the target hostname.",
      ],
      auth: [
        "Verify authentication tokens or session cookies.",
        "Check user permissions and roles in the auth provider.",
        "Attempt to re-authenticate and retry the request.",
      ],
      Unknown: ["Gather more context about the environment.", "Check all system logs."],
    };
    return plans[layer] || plans.Unknown;
  }

  generateDebugPlan(state: DevCompanionState): string[] {
    const layer = state.final_prediction;
    const plans: Record<string, string[]> = {
      frontend: [
        "Inspect the component state and props at the time of error.",
        "Check for unhandled promise rejections in the frontend code.",
        "Verify that API responses match the expected frontend schema.",
      ],
      backend: [
        "Trace the request through middleware and controllers.",
        "Check for resource leaks (memory, file handles, connections).",
        "Verify environment variables and configuration files.",
      ],
      database: [
        "Analyze database locks and long-running transactions.",
        "Check for schema mismatches or missing indexes.",
        "Verify database driver version compatibility.",
      ],
      network: [
        "Inspect load balancer logs and health check statuses.",
        "Check for SSL/TLS certificate expiration or mismatches.",
        "Analyze network latency and packet loss between nodes.",
      ],
      auth: [
        "Inspect JWT decoding and signature verification logic.",
        "Check for expired or revoked credentials.",
        "Verify OAuth callback URLs and client secrets.",
      ],
      Unknown: ["Perform a full system health check.", "Isolate components to find the failure point."],
    };
    return plans[layer] || plans.Unknown;
  }
}
