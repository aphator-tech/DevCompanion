import { DevCompanionState } from "../state.ts";

/**
 * Base class for all analysis modules.
 */
export abstract class BaseModule {
  abstract name: string;

  /**
   * Execute the module's analysis logic.
   * @param state The current execution state.
   */
  abstract analyze(state: DevCompanionState): Promise<void>;

  /**
   * Generate a reproduction plan based on the analysis.
   */
  abstract generateReproductionPlan(state: DevCompanionState): string[];

  /**
   * Generate a debug plan based on the analysis.
   */
  abstract generateDebugPlan(state: DevCompanionState): string[];
}
