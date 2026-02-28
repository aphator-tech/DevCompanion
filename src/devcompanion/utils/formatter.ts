import { DevCompanionState } from "../state.ts";

/**
 * Formatter for CLI output.
 */
export class Formatter {
  /**
   * Format the final report for the CLI.
   * @param state The current execution state.
   */
  formatReport(state: DevCompanionState): string {
    const report: string[] = [];

    report.push("=== DevCompanion Analysis ===");
    report.push("");
    report.push(`Predicted Layer: ${state.final_prediction}`);
    report.push(`Confidence: ${(state.confidence * 100).toFixed(1)}%`);
    report.push("");

    if (state.analysis && state.analysis.layer_scores) {
      report.push("Layer Breakdown:");
      for (const [layer, score] of Object.entries(state.analysis.layer_scores)) {
        report.push(`  ${layer.charAt(0).toUpperCase() + layer.slice(1)}: ${score}%`);
      }
      report.push("");
    }

    const reproductionPlan = this.getReproductionPlan(state);
    if (reproductionPlan.length > 0) {
      report.push("Reproduction Plan:");
      reproductionPlan.forEach((step, i) => report.push(`${i + 1}. ${step}`));
      report.push("");
    }

    const debugPlan = this.getDebugPlan(state);
    if (debugPlan.length > 0) {
      report.push("Debug Plan:");
      debugPlan.forEach((step, i) => report.push(`${i + 1}. ${step}`));
      report.push("");
    }

    if (state.ai_result) {
      report.push("AI Insight (via Ollama):");
      report.push(`  Summary: ${state.ai_result.summary}`);
      report.push(`  Hypothesis: ${state.ai_result.hypothesis}`);
      if (state.ai_result.alternative_hypothesis) {
        report.push(`  Alternative Hypothesis: ${state.ai_result.alternative_hypothesis}`);
      }
      report.push("");
    }

    return report.join("\n");
  }

  /**
   * Format the execution trace for the CLI.
   * @param state The current execution state.
   */
  formatTrace(state: DevCompanionState): string {
    const trace: string[] = [];
    trace.push("=== Execution Trace ===");
    state.execution_trace.forEach((line) => trace.push(line));
    return trace.join("\n");
  }

  private getReproductionPlan(state: DevCompanionState): string[] {
    // This logic is already in the module, but we can access it from the state if stored
    // For now, we'll assume the module's generateReproductionPlan was called and stored
    return state.analysis.reproduction_plan || [];
  }

  private getDebugPlan(state: DevCompanionState): string[] {
    return state.analysis.debug_plan || [];
  }
}
