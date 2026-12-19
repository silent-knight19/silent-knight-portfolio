const gateway = 'apps/gateway/src/'
const interview = 'apps/api/src/modules/interview/lifecycle.ts'

export const projects = {
  switchyard: {
    name: 'Switchyard',
    revision: '8ffe7aadf7d957d5653975c46a7e2bbf76a753a6',
    notes: [
      {
        title: 'What if the database commits but never replies?',
        body: 'If PostgreSQL confirms a rollback, the gateway can free the Redis reservation. A lost acknowledgment is harder. The write may have succeeded, so Switchyard keeps the hold and stops dispatch. An integration test simulates that lost reply and checks that the provider received zero calls.',
        code: gateway + 'services/admission-orchestrator.ts#L539-L557',
        test: gateway + 'services/admission-orchestrator.db.test.ts#L357-L406',
      },
      {
        title: 'When is it too late to retry?',
        body: 'The first token is the boundary. A retryable error before that point can trigger a fallback. Once the client has seen part of an answer, switching models could splice two different responses together. The gateway ends the failed stream instead.',
        code: gateway + 'providers/circuit-breaker.ts#L39-L44',
        test: gateway + 'services/admission-orchestrator.db.test.ts#L683-L715',
      },
      {
        title: 'Could a cache confuse 500 ms with 500 s?',
        body: 'Two nearly identical prompts can require very different answers. Before accepting a semantic match, the cache checks numbers, units, versions and negations. The tests include a thousandfold change in timeout and a switch from “enable” to “disable”. Those checks catch specific mistakes, but can’t prove that two prompts mean the same thing.',
        code: gateway + 'cache/semantic-guards.ts#L168-L197',
        test: gateway + 'cache/semantic-guards.test.ts#L151-L203',
      },
    ],
    steps: [
      {
        label: 'Reserve',
        lines: 'L456-L465',
        text: 'Before calling the provider, the gateway estimates the cost in millionths of a dollar. It checks the organization’s monthly budget and reserves funds for the attempt in Redis.',
        file: gateway + 'services/admission-orchestrator.ts',
      },
      {
        label: 'Recover',
        lines: 'L30-L54',
        text: 'A worker looks for attempts that are still open after their deadline and a short grace period. It checks Redis for a pending result so it can skip attempts already being settled.',
        file: gateway + 'worker/timeout-recovery.ts',
      },
      {
        label: 'Record',
        lines: 'L152-L181',
        text: 'If the provider never reports usage, the worker records the attempt as interrupted in PostgreSQL. The cost stays marked as an estimate, with the actual amount left unknown.',
        file: gateway + 'worker/persistence-worker.ts',
      },
    ],
  },
  roundset: {
    name: 'Roundset',
    revision: '4a4d6c6fc8adf8311f2799e22668dcb53402465a',
    notes: [
      {
        title: 'What if the microphone stops working?',
        body: 'A candidate can lose microphone access halfway through an answer. The voice controller releases speech resources and switches to typing with the draft intact. A test revokes permission and sends the preserved draft to a scripted interviewer.',
        code: 'apps/web/src/lib/voice/conversationController.ts#L694-L715',
        test: 'apps/web/src/tests/voiceConversationController.test.ts#L533-L565',
      },
      {
        title: 'Can an answer be submitted twice?',
        body: 'With automatic submission enabled, a 650 ms pause gives candidates time to resume speaking. If someone presses Send during that window, the controller cancels the timer and locks the edited answer. A test makes the two paths compete and checks for a single message.',
        code: 'apps/web/src/lib/voice/conversationController.ts#L622-L680',
        test: 'apps/web/src/tests/voiceConversationController.test.ts#L624-L643',
      },
      {
        title: 'What if the browser suspends a tab?',
        body: 'Reading and parsing a résumé share one eight-second deadline. A sleeping tab can delay a timeout callback, so the browser checks elapsed time again before accepting a result. Even a successful parse can arrive too late.',
        code: 'apps/web/src/lib/interview/resumeExtractionCandidate.ts#L36-L70',
        test: 'apps/web/src/tests/p8-resume-extraction-candidate.test.ts#L29-L61',
      },
    ],
    steps: [
      {
        label: 'Prepare',
        lines: 'L24-L40',
        text: 'The server reserves a slot while it prepares the interview. A reservation has its own expiry, so a session that never starts can release the slot without using the candidate’s interview time.',
        file: interview,
      },
      {
        label: 'Start',
        lines: 'L42-L58',
        text: 'The interview clock starts when the server publishes the first question. The server checks the reservation again at that moment, so the time it took to generate the question stays outside the interview.',
        file: interview,
      },
      {
        label: 'Finish',
        lines: 'L60-L82',
        text: 'The server checks the deadline when accepting answers. When time runs out, a session with a finalized answer counts as completed. An empty session expires. Both paths free the slot.',
        file: interview,
      },
    ],
  },
}
