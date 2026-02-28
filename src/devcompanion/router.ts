import { DevCompanionState, addTrace } from "./state.ts";

/**
 * Routing engine to detect the type of input and route it to the correct module.
 */
export class Router {
  /**
   * Detect the type of input and its confidence level.
   * @param state The current execution state.
   */
  route(state: DevCompanionState) {
    const input = state.input_raw;
    
    const stackTraceSignals = this.detectStackTraceSignals(input);
    const logSignals = this.detectLogSignals(input);
    const configSignals = this.detectConfigSignals(input);

    const stackTraceConf = this.calculateConfidence(stackTraceSignals);
    const logConf = this.calculateConfidence(logSignals);
    const configConf = this.calculateConfidence(configSignals);

    // Determine the best match
    const results = [
      { type: "stacktrace", confidence: stackTraceConf, signals: stackTraceSignals },
      { type: "log", confidence: logConf, signals: logSignals },
      { type: "config", confidence: configConf, signals: configSignals }
    ].sort((a, b) => b.confidence - a.confidence);

    const bestMatch = results[0];

    state.router_result = {
      detected_type: bestMatch.confidence > 0.2 ? bestMatch.type : "unknown",
      confidence: bestMatch.confidence,
      matched_signals: bestMatch.signals,
    };

    addTrace(state, `[Router] Detected ${state.router_result.detected_type} (confidence ${bestMatch.confidence.toFixed(2)})`);
  }

  private detectStackTraceSignals(input: string): string[] {
    const signals: string[] = [];
    if (input.match(/\b(Exception|Error:|Traceback)\b/i)) signals.push("Error keyword");
    if (input.match(/at\s+.*?:(\d+):(\d+)/)) signals.push("Stack frame pattern");
    if (input.match(/\b(at file\.js:)\b/i)) signals.push("JavaScript file pattern");
    if (input.match(/\b(at .*?\.java:)\b/i)) signals.push("Java file pattern");
    if (input.match(/\b(at .*?\.py:)\b/i)) signals.push("Python file pattern");
    return signals;
  }

  private detectLogSignals(input: string): string[] {
    const signals: string[] = [];
    if (input.match(/\[(INFO|WARN|ERROR|DEBUG|FATAL)\]/i)) signals.push("Log level pattern");
    if (input.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) signals.push("ISO Timestamp");
    if (input.match(/\{.*"level".*".*".*"message".*".*".*\}/)) signals.push("JSON Log pattern");
    if (input.match(/syslog|daemon|kernel/i)) signals.push("Syslog keywords");
    return signals;
  }

  private detectConfigSignals(input: string): string[] {
    const signals: string[] = [];
    if (input.match(/^(apiVersion|kind|metadata|spec):/m)) signals.push("Kubernetes YAML pattern");
    if (input.match(/\[.*\]\n.*=.*$/m)) signals.push("INI pattern");
    if (input.match(/\{.*"dependencies".*\{.*\}.*\}/s)) signals.push("package.json pattern");
    if (input.match(/^(FROM|RUN|CMD|COPY|EXPOSE|ENV):/m)) signals.push("Dockerfile pattern");
    return signals;
  }

  private calculateConfidence(signals: string[]): number {
    if (signals.length === 0) return 0;
    // Simple scoring: 0.4 for first signal, 0.2 for others, max 0.95
    return Math.min(0.4 + (signals.length - 1) * 0.2, 0.95);
  }
}
