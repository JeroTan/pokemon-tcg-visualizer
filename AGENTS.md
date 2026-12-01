# Pokémon TCG Visualizer project workflow

Claude is the project lead in Orca. The product brief is in README.md. Setup is complete when the tools and lead are ready. Begin specification or implementation when the owner explicitly requests that phase.

## Manual delegation

- Claude owns the conversation, breaks approved work into bounded tasks and brings results back here. Codex (GPT) implements and fixes accepted findings. Gemini through Antigravity reviews a named revision and reports findings. OpenCode handles small, clearly bounded tasks.
- Before each worker launch, follow-up, or retry, name the agent, scope and expected output. Ask the owner in the lead chat and stop. A direct instruction naming the agent and assignment counts as approval for that assignment. Approval expires when the assignment ends. A worker completion, a review finding, a ready ticket or a timeout cannot authorize another dispatch.
- Use one supervised worker for the approved assignment. Include the scope and the requirement to report back directly to Claude in its brief. Workers must ask Claude about new work and leave all further delegation to the lead.
- After a build, summarize what changed and which checks passed. Ask whether Gemini should review that revision. After review, show the findings and ask which ones Codex should fix. Repeat this loop as the owner approves each step, until the agreed acceptance criteria are met. OpenCode follows the same per-task approval.
- In Orca use the bound project run, create a task and attach a decision gate before dispatch. Record the owner's answer. Dispatch only after an explicit affirmative decision for that task. On a decline, leave the task undispatched. If resuming a chat, inspect the existing run and gates first. If a worker launch has an uncertain result, inspect its receipt and status before proposing a retry.
- Use the Orca CLI supplied by the session. On this Mac the bundled fallback is `/Applications/Orca.app/Contents/Resources/bin/orca`. Use `orca skills get orchestration --full` for the installed version's commands. Local worker IDs are `codex`, `antigravity` (select a Gemini model), and `opencode`. A review brief should point to the exact diff or revision.
- Keep the approval loop in the foreground. A general request to finish the product does not authorize unattended worker loops, nested agents, or scheduled reviews.

## Specifications and engineering

The owner’s brief lives in README.md. Use the installed UI/UX Pro Max skill for interface work. Use Matt Pocock’s project-local skills for specifications, ticket breakdown, domain modeling, module design, test-driven development and review. Follow the manual delegation rules above when using a skill.

Use GitHub Issues in JeroTan/pokemon-tcg-visualizer for specs or tickets the owner asks to publish. Use `ready-for-agent` for scoped tickets when needed. The label describes readiness only. Keep draft specifications local until publication is requested. The project glossary can live in GLOSSARY.md and design decisions in docs/adr/ when those documents are needed.
