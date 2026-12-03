// Guided-tour content for every page.
// Each step: title, body (what you are looking at), why (why it matters), tip (what to do with it),
// optional task { text, done() } that ticks itself when the reader does it.
// `target` is a CSS selector, usually [data-tour="…"]; a step with no target is a centred card.
// Steps whose target is not on screen (e.g. still loading) are skipped automatically.

const param = (k) => new URLSearchParams(window.location.search).get(k);
const fieldValue = (name) => document.querySelector(`[data-field="${name}"]`)?.value;

export const TOURS = {
  dashboard: {
    title: 'Dashboard',
    steps: [
      { title: 'Welcome to RetainIQ',
        body: 'RetainIQ helps a telecom company decide which customers to contact to stop them leaving, which offer to give each one, and whether it is worth the money. This page is the one-screen summary.',
        why: 'Most retention budgets are wasted on customers who would have stayed anyway, or who leave whatever you do. RetainIQ finds the ones where an offer actually changes the outcome.',
        tip: 'This guide takes about two minutes. Use the arrow keys or the buttons. You can reopen it any time with “Page guide” at the bottom right.' },
      { target: '[data-tour="split"]', title: 'Which customers are counted',
        body: '“Test set” shows the 1,409 customers the models never saw while they were learning. “All customers” shows all 7,043.',
        why: 'A model always looks better on customers it learned from. The test set is the honest view, so it is the default.',
        task: { text: 'Switch to “All customers” and watch every number update.', done: () => !!document.querySelector('[data-tour="split"] button[aria-pressed="true"]')?.textContent.includes('All') } },
      { target: '[data-tour="hero"]', title: 'The headline number',
        body: 'Expected net value: if you contact only the customers RetainIQ recommends, this is the customer value you expect to keep, minus what the offers cost. Underneath: how many customers, the total spend, and the ROI (dollars kept per dollar spent).',
        why: 'This is the number to take to a manager. It answers “is a retention campaign worth running, and how much should we spend?”' },
      { target: '[data-tour="decile"]', title: 'Proof that targeting works',
        body: 'Customers are sorted by how much the model thinks an offer will help them, then cut into 10 equal groups (deciles). Orange bars above the line: offers really kept those customers. Grey bars below: offers pushed them away.',
        why: 'Bars rising from left to right mean the model can tell who will respond, which is exactly what you need before spending money.',
        tip: 'Hover or tap a bar to read its exact numbers.' },
      { target: '[data-tour="kpi"]', title: 'How big the problem is',
        body: 'Predicted churn: the share of customers expected to leave, next to the share who actually left. Revenue at risk: each customer’s lifetime value × their chance of leaving, added up.',
        why: 'The predicted and actual churn rates being close shows the model’s probabilities can be trusted.' },
      { target: '[data-tour="segments"]', title: 'The four kinds of customer',
        body: 'Persuadable: an offer changes their mind. Sure Thing: they stay anyway. Lost Cause: they leave anyway. Sleeping Dog: contacting them makes them MORE likely to leave.',
        why: 'Only Persuadables are worth spending on. Offers to the other three groups are wasted, or actively harmful in the case of Sleeping Dogs.',
        tip: 'Hover a segment to highlight it. Underlined words anywhere in the app show a definition when you hover or tap them.' },
      { target: '[data-tour="policies"]', title: 'Why not discount everyone?',
        body: 'Three ways to spend a budget: a $15 discount to every customer, the discount only to the riskiest customers, or RetainIQ’s targeting. Each is scored on the simulated true effect of the offer.',
        why: 'The blanket discount costs over five times as much and contacts dozens of Sleeping Dogs. Targeting gets more value for far less money.' },
      { target: '[data-tour="actions"]', title: 'Who to contact first',
        body: 'The customers where an offer is worth the most, ranked by expected net value, with the recommended action for each.',
        tip: 'Click a row to see that customer’s profile and why they are at risk. “View all” opens the full action list.' },
      { target: '[data-tour="nav"]', title: 'Where to go next',
        body: 'Customers: the full ranked list. Score / what-if: change a customer’s details and re-predict. Campaign planner: change costs and budget. Models: how accurate the predictions are.',
        tip: 'Every page has its own guide and an “About this page” panel at the top. The Learn page explains every idea in plain language.' },
    ],
  },
  customers: {
    title: 'Customers',
    steps: [
      { title: 'Your action list',
        body: 'Every customer with their churn risk, lifetime value, predicted response to an offer and recommended action. The list is ranked so the customers worth contacting most are at the top.',
        why: 'If you only have time to call 20 people today, call the first 20 on this list.' },
      { target: '[data-tour="filters"]', title: 'Narrow it down',
        body: 'Search by customer ID, or filter by segment, recommended action, risk level or contract type. Filters are saved in the page address, so you can bookmark or share a filtered list.',
        task: { text: 'Set “Segment” to Persuadable to see only customers worth an offer.', done: () => param('segment') === 'Persuadable' } },
      { target: '[data-tour="table-head"], [data-tour="sort"]', title: 'Sort by what matters to you',
        body: 'Click a column title to sort (click again to reverse). Churn risk: chance they leave. CLV: what they are worth. Uplift: how much an offer raises their chance of staying. Exp. net: value kept minus offer cost.',
        tip: 'Sort by Uplift from lowest to highest to find Sleeping Dogs, the customers you should never contact.' },
      { target: '[data-tour="first-row"]', title: 'Open a customer',
        body: 'Each row shows the main reason behind the risk score. Click any row for the full profile and all the reasons.',
        why: 'Knowing why someone is at risk tells you what to say when you contact them.' },
      { target: '[data-tour="pager"]', title: 'More pages',
        body: 'Twenty customers per page. Use Prev and Next to move through the list.' },
    ],
  },
  customer: {
    title: 'Customer detail',
    steps: [
      { title: 'One customer, explained',
        body: 'Everything RetainIQ knows and predicts about this customer, and what to do about them.' },
      { target: '[data-tour="cust-kpi"]', title: 'The three predictions',
        body: 'Churn risk: the chance this customer leaves. Lifetime value: what they are worth over their time with the company. Offer uplift: how much an offer raises their chance of staying.',
        why: 'High risk alone is not enough to act. A customer needs real value AND positive uplift for an offer to pay off. Negative uplift means an offer would backfire.' },
      { target: '[data-tour="cust-action"]', title: 'What to do',
        body: 'The recommended action (a discount, a call, a loyalty perk, no action, or do not contact), its cost and the expected net value.',
        tip: 'Orange tile: contact them with this offer. Black tile: do not contact; it would make things worse.' },
      { target: '[data-tour="cust-why"]', title: 'Why the model thinks so',
        body: 'The facts that pushed this prediction the most. Orange bars raise the churn risk; grey bars lower it. Longer bars mattered more.',
        why: 'Use these as talking points. If “month-to-month contract” is the top reason, offering a longer contract is the natural conversation.' },
      { target: '[data-tour="cust-truth"]', title: 'Checking the model',
        body: 'In this project the effect of offers is simulated, so we know how each customer would really have reacted. This panel compares that with the prediction.',
        why: 'It exists only to prove the method works. With real customers you would not know the true reaction in advance.' },
      { target: '[data-tour="cust-whatif"]', title: 'Try changes',
        body: 'Open this customer in the what-if tool and change their details, for example move them to a two-year contract, to see how the prediction changes.' },
    ],
  },
  whatif: {
    title: 'Score / what-if',
    steps: [
      { title: 'Ask “what if…?”',
        body: 'Change any detail about a customer and the models re-predict straight away. This page calls the live models, not stored results.',
        why: 'Use it to test an idea before offering it: “If we move this customer to a one-year contract, how much safer are they?”' },
      { target: '[data-tour="wi-inputs"]', title: 'The 19 inputs',
        body: 'These are exactly the facts the models use: contract, how long they have stayed, services, charges and payment method. The prediction updates about a third of a second after you stop changing them.',
        task: { text: 'Change “Contract” to Two year.', done: () => fieldValue('contract') === 'Two year' } },
      { target: '[data-tour="wi-pred"]', title: 'The new prediction',
        body: 'Churn risk, lifetime value and uplift for the edited customer, plus their segment and recommended action. When you start from a real customer, “was …” shows their original value and the change in points.',
        why: 'A long contract usually cuts churn risk sharply. That is a strong argument for contract-upgrade offers.' },
      { target: '[data-tour="wi-why"]', title: 'What drives it now',
        body: 'The top reasons behind the new prediction. After switching to a two-year contract, the contract moves from raising the risk to lowering it.' },
    ],
  },
  planner: {
    title: 'Campaign planner',
    steps: [
      { title: 'Plan a retention campaign',
        body: 'Change the business assumptions and the whole plan is recalculated immediately: who gets an offer, what it costs and what it is expected to return.',
        why: 'This is where you agree a budget with finance and see what you get for it.' },
      { target: '[data-tour="pl-costs"]', title: 'Costs and budget',
        body: 'What each type of offer costs the company, plus an optional budget cap. With a cap, customers are funded in order of expected net value until the money runs out.',
        tip: 'Set a budget cap of 1000 and see how many customers are cut and how little value is lost: the best ones are funded first.' },
      { target: '[data-tour="pl-sliders"]', title: 'Targeting rules',
        body: 'Target top %: how big a share of customers (by uplift) count as Persuadable. Do-not-contact bottom %: how many to protect as Sleeping Dogs. High risk ≥: the churn risk above which a non-responder is a Lost Cause.',
        task: { text: 'Drag the “Target top” slider and watch the result change.', done: () => fieldValue('topShare') !== undefined && fieldValue('topShare') !== '0.2' } },
      { target: '[data-tour="pl-kpi"]', title: 'The result',
        body: 'Expected net value and ROI, how many customers get an offer (and how many the budget cut), total spend, and the uplift cut-offs your rules produced.' },
      { target: '[data-tour="pl-policies"]', title: 'Better than the alternatives?',
        body: 'The same three-way comparison as on the dashboard, recalculated for your assumptions, including how many Sleeping Dogs each approach would wrongly contact.',
        why: 'If your plan is not clearly ahead of a blanket discount, the assumptions need another look.' },
      { target: '[data-tour="pl-top"]', title: 'Who gets funded first',
        body: 'The top 15 customers under your plan, with their offer and its expected value. Click a customer ID to open their profile.' },
    ],
  },
  models: {
    title: 'Models',
    steps: [
      { title: 'Can we trust the predictions?',
        body: 'Every number here is measured live on the 1,409 test customers the models never saw while learning.',
        why: 'Before acting on a prediction, you should know how often it is right.' },
      { target: '[data-tour="m-kpi"]', title: 'Churn model scores',
        body: 'ROC-AUC: how often a leaver is ranked above a stayer (1.0 perfect, 0.5 guessing). PR-AUC: how well the real leavers are found. Brier: how accurate the probabilities are (lower is better). Precision in the top 5%: of the riskiest 5%, how many really left.',
        tip: 'Hover the underlined names for plain-language definitions.' },
      { target: '[data-tour="m-topk"]', title: 'If you can only contact a few',
        body: 'Of the customers flagged as most at risk, how many really left (precision), what share of all leavers that catches (churners caught), and how much better than picking at random that is (lift).' },
      { target: '[data-tour="m-uplift"]', title: 'Does the uplift model work?',
        body: 'The real effect of offers in each uplift decile. Bars should rise from left (offers backfire) to right (offers help), and they do.',
        why: 'This chart is the evidence behind every “contact” and “do not contact” decision in the app.' },
    ],
  },
};

/** Map a URL path to its tour key. */
export function tourKeyFor(pathname) {
  const p = pathname.replace(/\/+$/, '');
  if (p === '/app') return 'dashboard';
  if (p === '/app/customers') return 'customers';
  if (p.startsWith('/app/customers/')) return 'customer';
  if (p === '/app/what-if') return 'whatif';
  if (p === '/app/planner') return 'planner';
  if (p === '/app/models') return 'models';
  return null;
}
