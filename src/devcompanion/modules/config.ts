import { BaseModule } from "./base_module.ts";
import { DevCompanionState, addTrace } from "../state.ts";

/**
 * Module for analyzing configuration files (YAML, JSON, INI, Dockerfile).
 */
export class ConfigModule extends BaseModule {
  name = "ConfigModule";

  async analyze(state: DevCompanionState): Promise<void> {
    addTrace(state, `[${this.name}] Starting configuration analysis...`);

    const input = state.input_raw;
    const analysis = {
      format: this.detectFormat(input),
      is_k8s: input.includes("apiVersion") && input.includes("kind"),
      is_docker: input.includes("FROM") && input.includes("RUN"),
      is_npm: input.includes("dependencies") && input.includes("devDependencies"),
      security_risks: this.detectSecurityRisks(input),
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
    state.confidence = Math.max(0.6, maxScore / 100);

    addTrace(state, `[${this.name}] Detected format: ${analysis.format}`);
    if (analysis.security_risks.length > 0) {
      addTrace(state, `[${this.name}] Found ${analysis.security_risks.length} potential security risks.`);
    }
  }

  private detectFormat(input: string): string {
    if (input.startsWith("{") || input.startsWith("[")) return "JSON";
    if (input.includes(":") && !input.includes("{")) return "YAML/INI";
    if (input.includes("FROM") && input.includes("RUN")) return "Dockerfile";
    return "Unknown";
  }

  private detectSecurityRisks(input: string): string[] {
    const risks = [];
    if (input.match(/password|secret|key|token|credential/i)) risks.push("Hardcoded sensitive information detected");
    if (input.match(/privileged: true/i)) risks.push("Privileged container detected");
    if (input.match(/allowPrivilegeEscalation: true/i)) risks.push("Privilege escalation allowed");
    if (input.match(/0\.0\.0\.0/i)) risks.push("Binding to all interfaces (0.0.0.0)");
    return risks;
  }

  private calculateLayerScores(input: string) {
    const scores = {
      frontend: 0,
      backend: 0,
      database: 0,
      network: 0,
      auth: 0,
    };

    if (input.match(/react|vue|angular|next|nuxt|vite|webpack/i)) scores.frontend += 50;
    if (input.match(/node|express|nest|fastify|spring|django|flask/i)) scores.backend += 50;
    if (input.match(/postgres|mysql|mongo|redis|db|sql/i)) scores.database += 50;
    if (input.match(/ingress|service|loadbalancer|proxy|nginx|traefik/i)) scores.network += 50;
    if (input.match(/auth|keycloak|oauth|oidc|iam|policy/i)) scores.auth += 50;

    return scores;
  }

  generateReproductionPlan(state: DevCompanionState): string[] {
    return [
      "Validate the configuration file against its schema.",
      "Check if the configuration is correctly loaded by the application.",
      "Test the configuration in a staging environment.",
      "Verify environment variable overrides."
    ];
  }

  generateDebugPlan(state: DevCompanionState): string[] {
    const risks = state.analysis.security_risks || [];
    const plan = [
      "Check for syntax errors in the configuration file.",
      "Verify that all required fields are present.",
    ];

    if (risks.length > 0) {
      plan.push("Move sensitive information to a secure secret manager.");
      plan.push("Review security policies and restrict permissions.");
    }

    return plan;
  }
}
