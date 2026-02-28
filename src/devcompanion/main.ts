import { Command } from "commander";
import * as fs from "fs/promises";
import { createInitialState, addTrace } from "./state.ts";
import { Router } from "./router.ts";
import { StackTraceModule } from "./modules/stacktrace.ts";
import { LogModule } from "./modules/log.ts";
import { ConfigModule } from "./modules/config.ts";
import { AIEngine } from "./ai/ai_engine.ts";
import { Formatter } from "./utils/formatter.ts";

const program = new Command();

program
  .name("devcompanion")
  .description("Modular developer support tool with routing and specialized modules.")
  .version("1.0.0");

program
  .command("analyze")
  .description("Analyze a file containing a stack trace, log, or configuration.")
  .argument("<path>", "Path to the input file")
  .option("--ai", "Enable local LLM reasoning via Ollama", false)
  .option("--verbose", "Show routing and scoring details (execution trace)", false)
  .option("--json", "Output in JSON format", false)
  .action(async (path, options) => {
    try {
      const input = await fs.readFile(path, "utf-8");
      const state = createInitialState(input);
      addTrace(state, `[Main] Loaded input from ${path}`);

      // 1. Routing
      const router = new Router();
      router.route(state);

      // 2. Module Execution
      const type = state.router_result?.detected_type;
      let module: any = null;

      if (type === "stacktrace") {
        module = new StackTraceModule();
      } else if (type === "log") {
        module = new LogModule();
      } else if (type === "config") {
        module = new ConfigModule();
      }

      if (module) {
        await module.analyze(state);
        state.analysis.reproduction_plan = module.generateReproductionPlan(state);
        state.analysis.debug_plan = module.generateDebugPlan(state);
      } else {
        addTrace(state, "[Main] No suitable module found for input.");
      }

      // 3. AI Enhancement (Optional)
      if (options.ai) {
        const aiEngine = new AIEngine();
        await aiEngine.enhance(state);
      }

      // 4. Output
      const formatter = new Formatter();

      if (options.json) {
        console.log(JSON.stringify(state, null, 2));
      } else {
        console.log(formatter.formatReport(state));
        if (options.verbose) {
          console.log("\n" + formatter.formatTrace(state));
        }
      }
    } catch (error: any) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command("chat")
  .description("Chat with DevCompanion about an issue.")
  .argument("<path>", "Path to the input file (to provide context)")
  .argument("<message>", "Your message to DevCompanion")
  .action(async (path, message) => {
    try {
      const input = await fs.readFile(path, "utf-8");
      const state = createInitialState(input);
      
      const router = new Router();
      router.route(state);
      
      const type = state.router_result?.detected_type;
      let module: any = null;
      if (type === "stacktrace") module = new StackTraceModule();
      else if (type === "log") module = new LogModule();
      else if (type === "config") module = new ConfigModule();

      if (module) {
        await module.analyze(state);
      }

      const aiEngine = new AIEngine();
      const response = await aiEngine.chat(state, message);
      console.log(`\nDevCompanion: ${response}\n`);
    } catch (error: any) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }
  });

program.parse(process.argv);
