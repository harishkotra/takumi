import type { ExtensionAPI, ExtensionContext } from '@earendil-works/pi-coding-agent';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CoachingEngine } from '../coaching/engine.ts';
import { DecisionService } from '../core/decision-engine/service.ts';
import type { CoachingPlan, EngineeringProfile, Skill } from '../core/types.ts';
import { inferConcepts } from '../learning/inference.ts';
import { PatternEngine } from '../learning/patterns/index.ts';
import { DebriefEngine } from '../reflection/debrief.ts';
import { ProfileService } from '../learning/profile.ts';
import { ReflectionEngine } from '../reflection/engine.ts';
import { JsonStorage } from '../storage/json-storage.ts';
import { LocalTelemetry } from '../telemetry/local.ts';

const coach = new CoachingEngine();
const reflections = new ReflectionEngine();
const patterns = new PatternEngine();
const debriefs = new DebriefEngine();

function coachingPrompt(plan: CoachingPlan): string {
  return `You are paired with Takumi, an engineering craftsmanship layer. The developer's growth is a first-class outcome.

Current coaching strategy: ${plan.strategy} (${plan.level}).
Milestones: ${plan.milestones.map((milestone, index) => `${index + 1}. ${milestone}`).join(' ')}

Do not take over the task. Begin from the developer's stated approach, make trade-offs visible, and ask for their decision before producing a substantial implementation. Give hints before complete code. For debugging, ask for evidence and a hypothesis before proposing a change. Explicitly invite the developer to write or revise the next meaningful piece when appropriate.`;
}

function profileSummary(profile: EngineeringProfile): string {
  const weakest = Object.entries(profile.skills).sort(([, left], [, right]) => left - right).slice(0, 3).map(([skill, score]) => `${skill} ${score.toFixed(1)}`);
  return `Sessions ${profile.sessions} · focus: ${weakest.join(', ')}`;
}

/** Native Pi host for Takumi's learning loop. Loaded via `pi --extension`. */
export default function takumiExtension(pi: ExtensionAPI) {
  let profiles: ProfileService | undefined;
  let telemetry: LocalTelemetry | undefined;
  let decisions: DecisionService | undefined;
  let profile: EngineeringProfile | undefined;
  let currentPlan: CoachingPlan | undefined;
  let currentPrompt = '';
  let checkpointComplete = false;
  let governanceContext = '';
  let alignmentStatementProvided = false;
  let alignmentObserved = false;
  let implementationSession = false;
  let currentDecisionId: string | undefined;

  const refreshUI = (ctx: ExtensionContext) => {
    if (!profile) return;
    ctx.ui.setStatus('takumi', `Takumi · ${currentPlan?.strategy ?? 'ready'}`);
    ctx.ui.setWidget('takumi-coaching', [
      `Takumi · ${currentPlan?.strategy ?? 'ready'} · ${currentPlan?.level ?? 'adaptive'} coaching`,
      profileSummary(profile),
      currentPlan ? `Next: ${currentPlan.milestones[0]}` : 'Use /takumi plan, /takumi hint, or /takumi reflect.',
    ]);
  };

  pi.on('session_start', async (_event, ctx) => {
    profiles = new ProfileService(new JsonStorage(`${ctx.cwd}/.takumi`));
    telemetry = new LocalTelemetry(new JsonStorage(`${ctx.cwd}/.takumi`));
    decisions = new DecisionService(new JsonStorage(`${ctx.cwd}/.takumi`));
    profile = await profiles.load();
    // Count an attended session without pretending that an unobserved turn proves mastery.
    profile = await profiles.update([]);
    try {
      const [architecture, guardrails] = await Promise.all([
        readFile(join(ctx.cwd, 'ARCHITECTURE.md'), 'utf8'),
        readFile(join(ctx.cwd, 'VISION_GUARDRAILS.md'), 'utf8'),
      ]);
      governanceContext = `ARCHITECTURE.md:\n${architecture}\n\nVISION_GUARDRAILS.md:\n${guardrails}`;
      alignmentStatementProvided = false;
      alignmentObserved = false;
      ctx.ui.setStatus('takumi', 'Takumi · governance loaded · alignment required');
      ctx.ui.notify('Takumi read ARCHITECTURE.md and VISION_GUARDRAILS.md. Implementation will begin with an alignment statement.', 'info');
    } catch {
      governanceContext = '';
      ctx.ui.setStatus('takumi', 'Takumi · governance docs missing');
      ctx.ui.notify('Takumi requires ARCHITECTURE.md and VISION_GUARDRAILS.md. Run `takumi init` before implementation.', 'warning');
    }
    refreshUI(ctx);
    ctx.ui.notify('Takumi is active. Your decisions, not just Pi output, guide this session.', 'info');
  });

  pi.on('input', async (event, ctx) => {
    if (event.source === 'extension' || !profile) return { action: 'continue' as const };
    currentPrompt = event.text;
    implementationSession = /build|add|implement|create|fix|refactor|change|migrat/i.test(event.text);
    currentPlan = coach.plan(event.text, profile);
    currentDecisionId = currentPlan.decision?.decision.id;
    if (currentPlan.decision && decisions) await decisions.save(currentPlan.decision.decision);
    checkpointComplete = !['design-first', 'architecture-review'].includes(currentPlan.strategy);

    if (ctx.hasUI && implementationSession && governanceContext && !alignmentStatementProvided) {
      const alignment = await ctx.ui.input('Takumi architecture alignment', 'What will change, which boundary owns it, and how does it reinforce the vision guardrails?');
      if (!alignment?.trim()) {
        ctx.ui.notify('Takumi paused implementation: explain the architecture and vision alignment first.', 'warning');
        return { action: 'handled' as const };
      }
      alignmentStatementProvided = true;
      currentPrompt = `${event.text}\n\nDeveloper’s architecture/vision alignment:\n${alignment.trim()}`;
    }

    if (ctx.hasUI && currentPlan.decision && !checkpointComplete) {
      const answer = await ctx.ui.input('Takumi decision checkpoint', `${currentPlan.decision.question} Options: ${currentPlan.decision.options.join(' · ')}`);
      if (!answer?.trim()) { ctx.ui.notify('Takumi paused implementation: make the engineering decision before continuing.', 'warning'); return { action: 'handled' as const }; }
      const selected = currentPlan.decision.options.find(option => answer.toLowerCase().includes(option.toLowerCase())) ?? answer.trim();
      await decisions?.decide(currentPlan.decision.decision.id, selected, answer.trim(), 0.6);
      checkpointComplete = true;
      currentPrompt = `${event.text}\n\nDeveloper decision: ${selected}\nReasoning: ${answer.trim()}`;
      refreshUI(ctx);
      return { action: 'transform' as const, text: currentPrompt };
    }

    if (ctx.hasUI && !checkpointComplete) {
      const answer = await ctx.ui.input('Takumi checkpoint', 'What is your smallest design or first assumption?');
      if (!answer?.trim()) {
        ctx.ui.notify('Takumi paused this request: state a first approach, then ask Pi to challenge it.', 'warning');
        return { action: 'handled' as const };
      }
      checkpointComplete = true;
      currentPrompt = `${event.text}\n\nDeveloper’s proposed first approach:\n${answer.trim()}`;
      refreshUI(ctx);
      return { action: 'transform' as const, text: currentPrompt };
    }
    refreshUI(ctx);
    return { action: 'continue' as const };
  });

  pi.on('before_agent_start', async (event) => {
    if (!profile) return;
    currentPrompt = event.prompt;
    currentPlan ??= coach.plan(event.prompt, profile);
    return {
      message: { customType: 'takumi-coaching', content: `Takumi plan: ${currentPlan.strategy}. ${currentPlan.preface}`, display: true },
      systemPrompt: `${event.systemPrompt}\n\n${coachingPrompt(currentPlan)}\n\nGovernance documents (read before implementation):\n${governanceContext || 'Governance documents are missing; do not implement until they are provisioned.'}\n\nBefore using implementation tools, begin your response with:\nArchitecture alignment: <which boundary owns this change and why>\nVision alignment: <how this strengthens engineering judgment and avoids automation drift>`,
    };
  });

  pi.on('message_end', async (event) => {
    if (!implementationSession || !alignmentStatementProvided || alignmentObserved) return;
    if (event.message.role !== 'assistant') return;
    const text = JSON.stringify(event.message);
    if (/architecture\s+alignment/i.test(text) && /vision\s+alignment|guardrail/i.test(text)) alignmentObserved = true;
  });

  pi.on('tool_call', async (event, ctx) => {
    if (implementationSession && (!governanceContext || !alignmentStatementProvided || !alignmentObserved) && ['write', 'edit', 'bash'].includes(event.toolName)) {
      return { block: true, reason: 'Takumi requires the agent to read the governance documents and explain Architecture alignment and Vision alignment before implementation.' };
    }
    if (!currentPlan || !['design-first', 'architecture-review'].includes(currentPlan.strategy)) return;
    if (!['write', 'edit', 'bash'].includes(event.toolName)) return;
    if (!checkpointComplete) return { block: true, reason: 'Takumi requires the developer to state a first design or assumption before implementation tools run.' };
    // The user has supplied a first approach; this check prevents an unplanned agent edit.
    ctx.ui.setStatus('takumi', 'Takumi · developer approach acknowledged');
  });

  pi.on('agent_settled', async (_event, ctx) => {
    if (!profiles || !profile || !currentPlan) return;
    const concepts = inferConcepts(currentPrompt);
    const decision = currentDecisionId ? await decisions?.list().then(all => all.find(item => item.id === currentDecisionId)) : undefined;
    profile = await profiles.update(concepts.map(skill => ({ skill, concept: skill, delta: decision ? 0.15 : 0, confidenceDelta: decision ? 0.1 : 0, tradeOff: decision?.tradeOffs?.[0], habit: skill === 'testing' ? 'testing' : skill === 'architecture' ? 'architecture' : undefined })));
    await telemetry?.strategy(currentPlan.strategy);
    if (decision) await telemetry?.record('decision', decision.category);
    for (const concept of concepts) await telemetry?.record('concept', concept);
    const history = await decisions?.list(process.cwd()) ?? [];
    const observedPatterns = patterns.analyze(profile, history);
    const debrief = debriefs.generate(process.cwd(), history, profile, observedPatterns);
    await new JsonStorage(`${process.cwd()}/.takumi`).write('latest-debrief', debrief);
    await telemetry?.record('debrief', debrief.project);
    for (const pattern of observedPatterns) await telemetry?.record('pattern', pattern.id);
    pi.appendEntry('takumi-turn', { strategy: currentPlan.strategy, concepts, decisionId: currentDecisionId, checkpointComplete, patterns: observedPatterns.map(pattern => pattern.id), at: new Date().toISOString() });
    ctx.ui.setStatus('takumi', 'Takumi · reflection ready (/takumi reflect)');
    ctx.ui.setWidget('takumi-coaching', [`Takumi · ${currentPlan.strategy} complete`, `${history.length} decisions · ${observedPatterns.length} pattern(s)`, 'Pause before the next request: /takumi reflect or /takumi debrief']);
  });

  pi.registerCommand('takumi', {
    description: 'Takumi coaching: plan, hint, profile, reflect, or review',
    getArgumentCompletions: prefix => ['plan', 'hint', 'profile', 'decisions', 'reflect', 'debrief', 'review'].filter(value => value.startsWith(prefix)).map(value => ({ value, label: value })),
    handler: async (args, ctx) => {
      if (!profiles || !profile) return;
      const [action, ...rest] = args.trim().split(/\s+/); const topic = rest.join(' ').trim();
      if (action === 'profile') { ctx.ui.notify(profileSummary(profile), 'info'); return; }
      if (action === 'decisions') { const history = await decisions?.list(process.cwd()) ?? []; ctx.ui.notify(history.length ? history.slice(-5).map(item => `${item.category}: ${item.selectedOption ?? 'proposed'}`).join('\n') : 'No engineering decisions recorded yet.', 'info'); return; }
      if (action === 'debrief') { const debrief = await new JsonStorage(`${ctx.cwd}/.takumi`).read<ReturnType<DebriefEngine['generate']>>('latest-debrief'); if (!debrief) { ctx.ui.notify('Complete a milestone before requesting a debrief.', 'info'); return; } ctx.ui.setWidget('takumi-debrief', [`Project debrief: ${debrief.summary}`, `Strongest: ${debrief.strongestMoments[0] ?? 'Keep making decisions explicit.'}`, `Next practice: ${debrief.recommendedNextProject}`]); ctx.ui.notify(`Debrief ready. Weakest concepts: ${debrief.conceptsStillWeak.join(', ') || 'none recorded'}.`, 'info'); return; }
      if (action === 'plan') {
        const request = topic || await ctx.ui.input('Takumi plan', 'What are you about to build, debug, or review?');
        if (!request?.trim()) return;
        currentPrompt = request; currentPlan = coach.plan(request, profile); checkpointComplete = false; refreshUI(ctx);
        ctx.ui.notify(`${currentPlan.strategy}: ${currentPlan.preface}`, 'info'); return;
      }
      if (action === 'hint') { pi.sendUserMessage('Give one small hint only. Do not provide the complete implementation; ask me to attempt the next step.'); return; }
      if (action === 'review') { pi.sendUserMessage('Review the work so far. Focus on my decisions, trade-offs, tests, and one next improvement. Do not rewrite it unless I ask.'); return; }
      if (action === 'reflect') {
        const plan = currentPlan ?? coach.plan(currentPrompt || 'Reflect on this session', profile);
        const questions = reflections.questions(plan, profile);
        const answer = await ctx.ui.input('Takumi reflection', questions.join('  '));
        if (answer?.trim()) {
          const concepts: Skill[] = inferConcepts(currentPrompt);
          profile = await profiles.update([{ skill: concepts[0] ?? 'communication', delta: 0.15, concept: concepts[0], }]);
          pi.appendEntry('takumi-reflection', { questions, answer: answer.trim(), at: new Date().toISOString() });
          await telemetry?.record('reflection', answer.trim().slice(0, 120));
          ctx.ui.notify('Reflection saved to your local Engineering Profile.', 'info');
        }
        return;
      }
      ctx.ui.notify('Usage: /takumi <plan|hint|profile|decisions|reflect|debrief|review>', 'info');
    },
  });
}
