// Guided-tour content for every page. A step with no `target` is shown as a centred card.
// `target` is a CSS selector, usually [data-tour="…"] placed on the element in the page.
// Steps whose target is not on screen (e.g. data still loading) are skipped automatically.

export const TOURS = {
  dashboard: {
    title: 'Dashboard',
    steps: [
      { title: 'Welcome to RetainIQ',
        body: 'This app decides which customers a telecom company should try to keep, which offer to give them, and whether it is worth the money. This dashboard is the one-screen summary. The tour takes about a minute.' },
      { target: '[data-tour="split"]', title: 'Which customers?',
        body: '“Test set” shows only the 1,409 customers the models never saw during training, so the numbers are honest. “All customers” shows all 7,043.' },
      { target: '[data-tour="hero"]', title: 'Expected net value',
        body: 'If we contact only the customers RetainIQ recommends, this is the lifetime value we expect to keep, minus what the offers cost. Below it: how many people, the spend, and the return on that spend (ROI).' },
      { target: '[data-tour="decile"]', title: 'Where offers actually work',
        body: 'Customers are sorted by how much the model thinks an offer will help, then split into 10 equal groups. Orange bars: an offer really keeps them. Grey bars: an offer pushes them away. Hover any bar to read its numbers.' },
      { target: '[data-tour="kpi"]', title: 'Risk at a glance',
        body: 'Predicted churn is the share of customers expected to leave (compared with what actually happened). Revenue at risk adds up each customer’s value × their chance of leaving.' },
      { target: '[data-tour="segments"]', title: 'Four kinds of customer',
        body: 'Persuadable: an offer changes their mind, so contact them. Sure Thing: they stay anyway. Lost Cause: they leave anyway. Sleeping Dog: an offer makes them MORE likely to leave, so never contact them. Hover to focus a group.' },
      { target: '[data-tour="policies"]', title: 'Three ways to spend the budget',
        body: 'Compares giving everyone a $15 discount, targeting only the riskiest customers, and RetainIQ’s targeting. Each is scored on the simulated true effect of the offer: value kept, money spent, and customers harmed.' },
      { target: '[data-tour="actions"]', title: 'Who to call first',
        body: 'The customers worth the most to contact, ranked by expected net value. Click any row to see why that customer is at risk.' },
      { target: '[data-tour="nav"]', title: 'Explore the rest',
        body: 'Customers: the full ranked list. Score / what-if: change a customer’s details and re-predict. Campaign planner: change costs and budget. Models: how accurate the predictions are. Every page has its own guide via the “?” button.' },
    ],
  },
  customers: {
    title: 'Customers',
    steps: [
      { title: 'The action list',
        body: 'Every customer with their churn risk, value, predicted offer response and recommended action, ranked by how much value contacting them is expected to add.' },
      { target: '[data-tour="filters"]', title: 'Filter the list',
        body: 'Search by customer ID, or narrow down by segment, action, risk level or contract type. Filters are saved in the page address, so you can share a filtered view as a link.' },
      { target: '[data-tour="table-head"], [data-tour="sort"]', title: 'Sort the list',
        body: 'Click a column title (Churn risk, CLV, Uplift, Exp. net) to sort, and click again to reverse. On a phone, use the “Sort by” menu instead. Uplift is how much an offer raises the chance of keeping this customer.' },
      { target: '[data-tour="first-row"]', title: 'Open a customer',
        body: 'Click any row to see that customer’s full profile and the reasons behind the prediction.' },
      { target: '[data-tour="pager"]', title: 'More pages',
        body: 'Twenty customers per page. Use Prev / Next to move through the list.' },
    ],
  },
  customer: {
    title: 'Customer detail',
    steps: [
      { target: '[data-tour="cust-kpi"]', title: 'The three predictions',
        body: 'Churn risk: the chance this customer leaves. Lifetime value: what they are worth. Offer uplift: how much an offer would raise the chance they stay. Negative uplift means an offer would backfire.' },
      { target: '[data-tour="cust-action"]', title: 'What to do',
        body: 'The recommended action, its cost, and the expected net value. Orange = contact them with this offer. Black = do not contact.' },
      { target: '[data-tour="cust-why"]', title: 'Why the model thinks so',
        body: 'The three facts that pushed this prediction the most (SHAP values). Orange bars raise churn risk; grey bars lower it.' },
      { target: '[data-tour="cust-truth"]', title: 'Check against the truth',
        body: 'Because the offer effect in this project is simulated, we know each customer’s true reaction. This panel compares it with the prediction. It is for evaluation only; it would not exist in real life.' },
      { target: '[data-tour="cust-whatif"]', title: 'Try changes',
        body: 'Open this customer in the what-if tool to see how the prediction changes if, say, they move to a two-year contract.' },
    ],
  },
  whatif: {
    title: 'Score / what-if',
    steps: [
      { title: 'Ask “what if…?”',
        body: 'Change a customer’s details and the models re-predict instantly. This page calls the live Python models, not stored results.' },
      { target: '[data-tour="wi-inputs"]', title: 'The 19 inputs',
        body: 'These are exactly the facts the models use: contract, tenure, services, charges and so on. Change any of them; the prediction updates about a third of a second after you stop.' },
      { target: '[data-tour="wi-pred"]', title: 'The new prediction',
        body: 'Churn risk, lifetime value and uplift for the edited customer. “was …” shows the original value and the change in points, so you can see the effect of your edit.' },
      { target: '[data-tour="wi-why"]', title: 'What drives it now',
        body: 'The top reasons for the new prediction. Try switching the contract to “Two year” and watch it move from raising risk to lowering it.' },
    ],
  },
  planner: {
    title: 'Campaign planner',
    steps: [
      { title: 'Plan a retention campaign',
        body: 'Change the business assumptions and the whole plan is recalculated immediately: who to contact, what it costs, and what it is expected to return.' },
      { target: '[data-tour="pl-costs"]', title: 'Costs and budget',
        body: 'What each offer costs, plus an optional budget cap. With a cap, customers are funded in order of expected value until the money runs out.' },
      { target: '[data-tour="pl-sliders"]', title: 'Targeting rules',
        body: 'How big a share of customers to treat as Persuadable, how many to protect as “do not contact”, and the risk level that marks a Lost Cause.' },
      { target: '[data-tour="pl-kpi"]', title: 'The result',
        body: 'Expected net value, how many customers get an offer (and how many the budget cut), the spend, and the cut-offs the rules produced.' },
      { target: '[data-tour="pl-policies"]', title: 'Is it better than the alternatives?',
        body: 'The same comparison as on the dashboard, recalculated for your assumptions, including how many “sleeping dogs” each approach would wrongly contact.' },
      { target: '[data-tour="pl-top"]', title: 'Who gets funded first',
        body: 'The top 15 customers under your plan, with the offer and its expected value.' },
    ],
  },
  models: {
    title: 'Models',
    steps: [
      { title: 'How good are the predictions?',
        body: 'Everything here is measured live on the 1,409 test customers the models never saw during training.' },
      { target: '[data-tour="m-kpi"]', title: 'Churn model scores',
        body: 'ROC-AUC: how often a leaver is ranked above a stayer (1.0 = perfect, 0.5 = guessing). PR-AUC: how well the real leavers are found. Brier: how accurate the probabilities are (lower is better). Precision in the top 5%: how many of the riskiest really left.' },
      { target: '[data-tour="m-topk"]', title: 'If you can only call a few',
        body: 'Of the customers flagged as most at risk, how many really left, what share of all leavers that catches, and how much better than random that is.' },
      { target: '[data-tour="m-uplift"]', title: 'Uplift model',
        body: 'Does the model find the customers an offer helps? Bars should rise from left (offers backfire) to right (offers help), and they do.' },
    ],
  },
};

/** Map a URL path to its tour key. */
export function tourKeyFor(pathname) {
  if (pathname === '/') return 'dashboard';
  if (pathname === '/customers') return 'customers';
  if (pathname.startsWith('/customers/')) return 'customer';
  if (pathname.startsWith('/what-if')) return 'whatif';
  if (pathname.startsWith('/planner')) return 'planner';
  if (pathname.startsWith('/models')) return 'models';
  return null;
}
