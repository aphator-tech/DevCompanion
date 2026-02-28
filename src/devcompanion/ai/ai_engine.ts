import axios from "axios";
import { DevCompanionState, addTrace } from "../state.ts";

/**
 * AI Engine for optional LLM enhancement via local Ollama.
 */
export class AIEngine {
  private ollamaUrl = "http://localhost:11434/api/generate";

  async enhance(state: DevCompanionState): Promise<void> {
    addTrace(state, "[AI] Attempting to generate hypothesis via local LLM...");

    const prompt = this.buildPrompt(state);

    try {
      const response = await axios.post(this.ollamaUrl, {
        model: "llama3", // Default to llama3, can be configurable
        prompt: prompt,
        stream: false,
      }, { timeout: 5000 });

      const aiText = response.data.response;
      const parsed = this.parseAIResponse(aiText);

      state.ai_result = parsed;
      addTrace(state, "[AI] Generated hypothesis and summary.");

      // Check for alternative hypothesis
      if (parsed.alternative_hypothesis) {
        addTrace(state, "[AI] Note: AI suggested an alternative hypothesis.");
      }
    } catch (error: any) {
      addTrace(state, `[AI] Failed to connect to Ollama: ${error.message}. Skipping AI enhancement.`);
      state.ai_result = null;
    }
  }

  private buildPrompt(state: DevCompanionState): string {
    return `
You are a senior software engineer assistant. Analyze the following stack trace and deterministic analysis.

STACK TRACE:
${state.input_raw}

DETERMINISTIC PREDICTION:
Layer: ${state.final_prediction}
Confidence: ${state.confidence * 100}%

INSTRUCTIONS:
1. Summarize the issue in one sentence.
2. Provide a root cause hypothesis based ONLY on the provided stack trace.
3. If you suspect a different layer than the deterministic prediction, provide it as an "Alternative Hypothesis".
4. Do not assume missing frameworks or invent files.
5. Keep it concise.

FORMAT:
Summary: <text>
Hypothesis: <text>
Alternative Hypothesis: <text> (optional)
    `.trim();
  }

  private parseAIResponse(text: string): { summary: string; hypothesis: string; alternative_hypothesis?: string } {
    const summaryMatch = text.match(/Summary:\s*(.*)/i);
    const hypothesisMatch = text.match(/Hypothesis:\s*(.*)/i);
    const altMatch = text.match(/Alternative Hypothesis:\s*(.*)/i);

    return {
      summary: summaryMatch ? summaryMatch[1].trim() : "No summary provided.",
      hypothesis: hypothesisMatch ? hypothesisMatch[1].trim() : "No hypothesis provided.",
      alternative_hypothesis: altMatch ? altMatch[1].trim() : undefined,
    };
  }

  async chat(state: DevCompanionState, userMessage: string): Promise<string> {
    addTrace(state, `[AI Chat] User: ${userMessage.substring(0, 30)}...`);
    
    const systemPrompt = `
You are DevCompanion, a highly specialized developer buddy. Your goal is to help the user resolve technical issues based on deterministic analysis.

CONTEXT OF CURRENT ISSUE:
INPUT: ${state.input_raw}
DETECTED TYPE: ${state.router_result?.detected_type}
PREDICTED LAYER: ${state.final_prediction}
CONFIDENCE: ${state.confidence * 100}%
ANALYSIS DETAILS: ${JSON.stringify(state.analysis)}

YOUR PERSONA:
- You are an expert engineer, not a generic chatbot.
- You are concise, technical, and helpful.
- You prioritize the deterministic analysis provided above.
- If the user asks how to fix it, give specific code snippets or commands.
- You are "DevCompanion", the user's technical partner.

CHAT HISTORY:
${state.chat_history.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n')}
    `.trim();

    try {
      const response = await axios.post(this.ollamaUrl, {
        model: "llama3",
        prompt: `${systemPrompt}\nUSER: ${userMessage}\nASSISTANT:`,
        stream: false,
      }, { timeout: 15000 });

      const aiResponse = response.data.response.trim();
      state.chat_history.push({ role: 'assistant', content: aiResponse });
      
      return aiResponse;
    } catch (error: any) {
      const errorMsg = `I'm having trouble connecting to my local brain (Ollama). Please ensure Ollama is running at http://localhost:11434 and the 'llama3' model is pulled. Error: ${error.message}`;
      addTrace(state, `[AI Chat] Error: ${error.message}`);
      state.chat_history.push({ role: 'assistant', content: errorMsg });
      return errorMsg;
    }
  }
}
