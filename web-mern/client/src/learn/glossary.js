// Plain-language definitions. One source for the hover definitions in the app (<Term>) and the Learn page.
// short: one sentence shown on hover · long: the Learn page paragraph · example: a concrete case.
export const GLOSSARY = {
  churn: {
    term: 'Churn',
    short: 'A customer cancelling and leaving for another provider.',
    long: 'Churn is when a customer ends their contract. For a telecom company every churned customer means months or years of lost monthly payments, and winning a new customer usually costs far more than keeping an existing one.',
    example: 'About 27 out of every 100 customers in this dataset churned.',
  },
  'churn-risk': {
    term: 'Churn risk',
    short: 'The chance, from 0% to 100%, that this customer leaves soon.',
    long: 'The churn model looks at 19 facts about a customer (contract type, how long they have stayed, monthly bill, services and so on) and estimates how likely they are to leave. It is a probability, not a verdict: a 70% risk means that out of 10 customers like this one, about 7 leave.',
    example: 'A new customer on a month-to-month fibre plan paying by electronic check often scores above 60%.',
  },
  clv: {
    term: 'Lifetime value (CLV)',
    short: 'How much money this customer is expected to bring in over their whole time with the company.',
    long: 'Customer lifetime value estimates the total revenue a customer will bring if they stay. It tells you how much is at stake: losing a customer worth $4,000 hurts far more than losing one worth $300, so they are worth more effort to keep.',
    example: 'A two-year contract customer paying $90 a month can be worth several thousand dollars.',
  },
  uplift: {
    term: 'Uplift',
    short: 'How much a retention offer changes this customer’s chance of staying. It can be negative.',
    long: 'Uplift is the key idea in RetainIQ. A high churn risk does not mean an offer will work. Uplift estimates the difference an offer makes: the chance of staying with an offer minus the chance without one. Positive uplift means the offer helps. Negative uplift means contacting the customer makes them more likely to leave, for example because the call reminds them to shop around.',
    example: 'Uplift +0.15 means an offer raises their chance of staying by about 15 points.',
  },
  segments: {
    term: 'The four segments',
    short: 'Persuadable, Sure Thing, Lost Cause and Sleeping Dog: groups based on how a customer reacts to an offer.',
    long: 'Combining churn risk and uplift sorts every customer into one of four groups. Only one group, the Persuadables, is worth spending money on.',
    example: 'Of 1,409 test customers: 282 Persuadable, 957 Sure Thing, 71 Lost Cause, 99 Sleeping Dog.',
  },
  persuadable: {
    term: 'Persuadable',
    short: 'Would leave without an offer, but an offer makes them stay. The only group worth contacting.',
    long: 'Persuadables are where retention money actually changes the outcome. RetainIQ recommends an offer only for them.',
    example: 'A month-to-month customer who leaves unless offered a discount.',
  },
  'sure-thing': {
    term: 'Sure Thing',
    short: 'Stays whether or not you contact them. An offer is wasted money.',
    long: 'Sure Things are loyal already. Giving them a discount just reduces revenue without changing anything.',
    example: 'A customer five years into a two-year contract with several services.',
  },
  'lost-cause': {
    term: 'Lost Cause',
    short: 'Leaves whether or not you contact them. An offer will not save them.',
    long: 'Lost Causes have a high churn risk, but no offer we have changes their mind, so money spent on them is lost.',
    example: 'A customer who is moving to an area the company does not cover.',
  },
  'sleeping-dog': {
    term: 'Sleeping Dog',
    short: 'Would stay if left alone, but contacting them makes them leave. Never contact.',
    long: 'Sleeping Dogs are the reason blanket campaigns can backfire. A call or email reminds them that their contract is up, and they start comparing prices. RetainIQ marks them “Do not contact”.',
    example: 'A long-time customer on an old plan who has not thought about switching in years.',
  },
  'expected-net': {
    term: 'Expected net value',
    short: 'The value an offer is expected to save, minus what the offer costs.',
    long: 'For each customer: lifetime value × uplift (the value the offer is expected to keep), minus the cost of the offer. RetainIQ ranks customers by this number, so the first names on the list are where each dollar does the most good.',
    example: 'CLV $3,000 × uplift 0.10 − $15 discount = $285 expected net.',
  },
  roi: {
    term: 'ROI',
    short: 'Return on investment: how many dollars come back for each dollar spent.',
    long: 'ROI is expected net value divided by spend. An ROI of 20× means every $1 spent on offers is expected to keep $20 of customer value.',
    example: 'Spend $3,760, keep $520,000 net: ROI about 138×.',
  },
  'revenue-at-risk': {
    term: 'Revenue at risk',
    short: 'Lifetime value × churn risk, added up over all customers.',
    long: 'Revenue at risk is the customer value you would expect to lose if nothing is done. It sizes the problem before you decide how much to spend on it.',
    example: 'A customer worth $2,000 with a 40% churn risk adds $800.',
  },
  'test-set': {
    term: 'Test set',
    short: '1,409 customers the models never saw while learning, so results on them are honest.',
    long: 'Models are trained on 80% of the customers and checked on the other 20%. Scores on customers a model learned from look better than they really are, so every accuracy number in RetainIQ is measured on the test set.',
    example: 'Switch between “Test set” and “All customers” on the dashboard to compare.',
  },
  shap: {
    term: 'Reasons (SHAP)',
    short: 'Which facts about the customer pushed their risk up or down, and by how much.',
    long: 'SHAP is a standard method for explaining a single prediction. It splits the churn score into contributions from each fact, so you can say “this customer is risky mainly because they are on a month-to-month contract”. Use it to choose what to talk about when you contact them.',
    example: 'Contract = Month-to-month pushes risk up; Tenure = 60 months pushes it down.',
  },
  decile: {
    term: 'Decile',
    short: 'One of ten equal-sized groups, after sorting customers from lowest to highest.',
    long: 'To check the uplift model, customers are sorted by predicted uplift and cut into ten equal groups. If the model works, the real effect of offers should rise from the first group to the last.',
    example: 'Decile 10 is the 10% of customers the model is most confident an offer will help.',
  },
  'roc-auc': {
    term: 'ROC-AUC',
    short: 'How often the model ranks a customer who left above one who stayed. 1.0 is perfect, 0.5 is guessing.',
    long: 'Pick one customer who left and one who stayed at random. ROC-AUC is the chance the model gave the leaver the higher risk score. It measures ranking quality, which is what matters when you can only contact some customers.',
    example: 'ROC-AUC 0.84 means the leaver is ranked higher 84% of the time.',
  },
};

/** The order concepts appear on the Learn page. */
export const LEARN_ORDER = ['churn-risk', 'clv', 'uplift', 'segments', 'expected-net', 'roi', 'revenue-at-risk', 'shap', 'test-set', 'decile', 'roc-auc'];
