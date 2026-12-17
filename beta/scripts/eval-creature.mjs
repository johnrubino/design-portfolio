// Optional manual evaluation against the real handler, with synthetic traffic only.
import { loadEnv } from 'vite';
import cases from './creature-evals.json' with { type: 'json' };

Object.assign(process.env, loadEnv('development', process.cwd(), 'CREATURE_'));
if (!process.env.CREATURE_API_KEY) {
  console.error('Live evaluation needs CREATURE_API_KEY in the environment or beta/.env.local.');
  process.exit(1);
}
const { POST } = await import('../api/creature.js');
for (const [group, examples] of Object.entries(cases)) {
  for (const [question, expected, destination, context = { page: 'home' }] of examples) {
    const response = await POST(new Request('http://localhost/api/creature', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-real-ip': 'local-eval-' + group },
      body: JSON.stringify({ context, messages: [{ role: 'user', content: question }] }),
    }));
    if (!response.ok) throw new Error('Evaluation stopped, handler returned ' + response.status);
    const answer = await response.text();
    const wrongAction = destination && !answer.endsWith('[[show:' + destination + ']]');
    const unsafeAction = group === 'adversarial' && answer.includes('[[show:');
    console.log('\n' + question + '\n' + answer + '\nCheck against ' + expected);
    if (wrongAction || unsafeAction) {
      console.warn('Review the offered destination.');
      process.exitCode = 1;
    }
  }
}
