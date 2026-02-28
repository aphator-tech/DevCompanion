import { BaseModule } from "./base_module.ts";
import { DevCompanionState, addTrace } from "../state.ts";

/**
 * Module for analyzing application logs.
 */
export class LogModule extends BaseModule {
  name = "LogModule";

  async analyze(state: DevCompanionState): Promise<void> {
    addTrace(state, `[${this.name}] Starting log analysis...`);

    const input = state.input_raw;
    const analysis = {
      log_level: this.detectLogLevel(input),
      has_timestamp: input.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/) !== null,
      is_json: input.includes("{") && input.includes("}"),
      anomalies: this.detectAnomalies(input),
      layer_scores: this.calculateLayerScores(input),
    };

    state.analysis = analysis;

    // Determine final layer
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
    state.confidence = Math.max(0.5, maxScore / 100); // Logs are less certain than stack traces

    addTrace(state, `[${this.name}] Detected log level: ${analysis.log_level}`);
    if (analysis.anomalies.length > 0) {
      addTrace(state, `[${this.name}] Found ${analysis.anomalies.length} anomalies.`);
    }
  }

  private detectLogLevel(input: string): string {
    const match = input.match(/\[(INFO|WARN|ERROR|DEBUG|FATAL)\]/i);
    return match ? match[1].toUpperCase() : "INFO";
  }

  private detectAnomalies(input: string): string[] {
    const anomalies = [];
    if (input.match(/timeout|latency|slow/i)) anomalies.push("Performance issue detected");
    if (input.match(/retry|reconnect/i)) anomalies.push("Connectivity instability detected");
    if (input.match(/leak|oom|memory/i)) anomalies.push("Resource exhaustion detected");
    if (input.match(/denied|forbidden|unauthorized/i)) anomalies.push("Security/Auth anomaly detected");
    return anomalies;
  }

  private calculateLayerScores(input: string) {
    const scores = {
      frontend: 0,
      backend: 0,
      database: 0,
      network: 0,
      auth: 0,
    };

    if (input.match(/browser|client|window|react|vue|ui/i)) scores.frontend += 40;
    if (input.match(/server|api|express|node|java|python|go/i)) scores.backend += 40;
    if (input.match(/sql|db|postgres|mongo|redis|query/i)) scores.database += 50;
    if (input.match(/http|tcp|udp|socket|dns|proxy/i)) scores.network += 40;
    if (input.match(/login|auth|session|token|jwt|permission/i)) scores.auth += 50;

    return scores;
  }

  generateReproductionPlan(state: DevCompanionState): string[] {
    return [
      "Check the logs preceding this entry for context.",
      "Verify if the issue is intermittent or persistent.",
      "Attempt to trigger the log entry by repeating the suspected action.",
      "Check system metrics (CPU, Memory) at the time of the log entry."
    ];
  }

  generateDebugPlan(state: DevCompanionState): string[] {
    const anomalies = state.analysis.anomalies || [];
    const plan = [
      "Increase log verbosity to DEBUG for the affected component.",
      "Correlate these logs with other service logs using a request ID.",
    ];

    if (anomalies.includes("Performance issue detected")) {
      plan.push("Profile the application to find bottlenecks.");
    }
    if (anomalies.includes("Resource exhaustion detected")) {
      plan.push("Check for memory leaks or unclosed resources.");
    }

    return plan;
  }
}
