# Boucle — from what you notice to what you train

A decision tool for football coaching staffs. [Live demo](https://skysaks.github.io/BOUCLE/) · [README en français](README.md) · the interface is in French.

![Boucle on desktop](docs/captures/index-bureau.png)

A staff sees a lot during a match and works on little of it the following week. Boucle closes that loop in five visible steps: **capture** (a three-minute debrief) → **insight** (three recurring issues at most) → **decision** (one countable indicator each) → **intervention** (training drills) → **review** (better, same or worse over the next matches).

- **Works without AI or an account.** A local rule engine reads the debrief, suggests issues and drills (a bank of 21) and answers questions by citing the matches. When it cannot tell a problem from a strength, it says so.
- **Confidence comes from matches, not sentences**: one or two is a hypothesis, six or more is recurring.
- **Guardrail against outcome bias**: a decision judged "better" after every win and "worse" after every defeat, with no count to back it, is flagged.
- **Your data stays in your browser** in the demo. The hosted version adds a shared, real-time space and a language model.

Known limit: on 16 sentences it had never seen, the local engine found the right phase of play 12 times and the right direction 10 times. Every suggestion must be confirmed before it is saved.

## Build and test

Node 22, no runtime dependency.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # src/ → a single file in dist/
npm run verify   # no external resource, size budget, no personal data
npm test         # unit tests, then desktop and mobile journeys (Playwright)
```

## Licence

© 2026 Florian Iglesias — All rights reserved ([LICENSE](LICENSE)). This repository is public as a portfolio only; no licence is granted.
