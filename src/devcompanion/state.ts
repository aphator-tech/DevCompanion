/**
 * Central state object for DevCompanion execution.
 */
export interface DevCompanionState {
  input_raw: string;
  router_result: {
    detected_type: string;
    confidence: number;
    matched_signals: string[];
  } | null;
  analysis: any;
  ai_result: {
    summary?: string;
    hypothesis?: string;
    alternative_hypothesis?: string;
  } | null;
  chat_history: { role: 'user' | 'assistant'; content: string }[];
  final_prediction: string;
  confidence: number;
  execution_trace: string[];
}

export function createInitialState(input: string): DevCompanionState {
  return {
    input_raw: input,
    router_result: null,
    analysis: {},
    ai_result: null,
    chat_history: [],
    final_prediction: "",
    confidence: 0,
    execution_trace: [],
  };
}

export function addTrace(state: DevCompanionState, message: string) {
  state.execution_trace.push(message);
}
