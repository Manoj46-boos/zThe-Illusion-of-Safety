/**
 * THE SCRIPT — "Catastrophe Bonds: The 8% Coupon a Hurricane Can Cancel"
 * (Catastrophe_Bonds_Production_Script.md), structured as chapters → beats.
 * Every beat carries the verbatim voiceover plus the on-screen direction
 * from its [VISUAL] / [BEAT] / [TONE] cues.
 *
 * Registers (the film's tonal journey): DAY = limestone editorial,
 * STORM = the darkened risk acts. A beat may flip the register with
 * `register: 'storm' | 'day'`; the crossfade rides the beat's first 1.4 s.
 *
 * Scene families: eventTable · filing · bigText · host · machineFlow ·
 *   twoPockets · filingQuote · clauses · triggerTable · gate · issuanceBars ·
 *   returnBars · divergeChart · seasonMap · aalChart · trancheStack ·
 *   reclassify · modelVendors · retraction · cyberLock · ianTrack ·
 *   verdicts · verdictGrid · correlation · cycle · fundConcentration ·
 *   feeTable · feeEat · benignYear · etfCards · steelman · breakEvenCard ·
 *   endScreen
 */

export interface BeatSpec {
  vo: string;
  pauseAfter?: number;
  voStyle?: 'calm' | 'neutral' | 'urgent' | 'reveal' | 'quote';
  /** flip the register at this beat's start (or at the spoken word `registerWord`) */
  register?: 'day' | 'storm';
  registerWord?: string;
  /** duck the BGM to near-silence just before this beat's payoff line */
  dropOut?: boolean;
  /** a different Edge voice for this beat (quoted speakers) */
  voice?: string;
  scene: { type: string; sceneKey: string; [k: string]: unknown };
}

export interface ChapterSpec {
  id: string;
  title: string;
  numeral: string;
  kicker: string;
  subtitle?: string;
  register: 'day' | 'storm';
  mood: string;
  accent: string;
  beats: BeatSpec[];
}

const P = (type: string, sceneKey: string, props: Record<string, unknown> = {}) => ({ type, sceneKey, ...props });

export const SCRIPT: ChapterSpec[] = [
  // ───────────────────────────────────────────────────────────────────────
  // 00 · COLD OPEN — two tornado events change columns
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'cold', title: 'Two tornadoes change columns', numeral: '00', kicker: 'COLD OPEN',
    register: 'day', mood: 'ledger', accent: 'storm',
    beats: [
      {
        vo: 'Two tornado events are about to change columns.',
        pauseAfter: 500, voStyle: 'calm', dropOut: true,
        scene: P('eventTable', 'c0-table', { hold: true }),
      },
      {
        vo: 'In a catastrophe event report, two lines move from "non-metro" to "metro" — a reclassification of storms that already happened. But in this market, that column is money. When the events change columns, the qualifying loss number jumps — and a hundred million dollars of investor principal, sitting in a Cayman Islands vehicle, crosses a contractual line it can never uncross.',
        pauseAfter: 700, voStyle: 'calm',
        scene: P('eventTable', 'c0-table', { slide: true }),
      },
      {
        vo: 'The investors who bought that bond — Mariah Re, Series 2010-1 — thought the risk was the weather. By November 2011, their principal was gone. In July 2013, their liquidator was in a Manhattan federal courtroom, suing the sponsor, the risk modeller, and the reporting firm over a spreadsheet.',
        pauseAfter: 1800, voStyle: 'reveal', register: 'storm', registerWord: 'gone',
        scene: P('filing', 'c0-filing', { compact: true }),
      },
      {
        vo: 'When a bond can vanish because of the weather — or because of how the weather is measured — what, exactly, is the coupon paying you for?',
        pauseAfter: 900, voStyle: 'reveal', dropOut: true,
        scene: P('bigText', 'c0-question', { lines: ['What, exactly, is the coupon', 'paying you for?'], italic: true }),
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  // 01 · THE MACHINE
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'machine', title: 'The machine', numeral: '01', kicker: 'ACT ONE',
    subtitle: 'How a catastrophe bond pays — and what it is paying you to be',
    register: 'day', mood: 'mechanism', accent: 'storm',
    beats: [
      {
        vo: 'A catastrophe bond exists because an insurer wants to stop carrying its worst year alone.',
        pauseAfter: 420, voStyle: 'neutral',
        scene: P('host', 'c1-why', {
          pose: 'present', side: 'left', entrance: true,
          kicker: 'ACT ONE · THE MACHINE',
          headline: ['An insurer wants to stop', 'carrying its worst year alone.'],
        }),
      },
      {
        vo: 'A Florida property insurer, a national carrier, a reinsurer, even FEMA\'s flood program — each faces a tail it would rather sell than survive. So it sponsors a special purpose vehicle, usually an exempted company in the Cayman Islands, sometimes a segregated portfolio company whose legally separate cells keep one deal\'s assets away from another\'s.',
        pauseAfter: 450, voStyle: 'neutral',
        scene: P('machineFlow', 'c1-flow', { step: 1 }),
      },
      {
        vo: 'The vehicle sells notes to investors. Your money does not go to the insurer. It goes into a collateral trust, invested in short-term Treasury instruments — money market funds, Treasury bills.',
        pauseAfter: 520, voStyle: 'neutral',
        scene: P('machineFlow', 'c1-flow', { step: 2 }),
      },
      {
        vo: 'Your return arrives in two pockets. Pocket one: the collateral\'s yield — the Treasury return on your own principal, sitting in trust. Pocket two: a risk spread, paid by the sponsor, on top. Add them together and you have the coupon.',
        pauseAfter: 380, voStyle: 'neutral',
        scene: P('twoPockets', 'c1-pockets', { step: 1 }),
      },
      {
        vo: 'In November 2026, the average cat bond coupon yield was about 8.41 percent.',
        pauseAfter: 380, voStyle: 'calm',
        scene: P('twoPockets', 'c1-pockets', { step: 2, source: 'Artemis / Plenum · November 2026' }),
      },
      {
        vo: 'If no qualifying catastrophe occurs during the risk period, you get your coupons and your principal back. If one does, some or all of your principal goes to the sponsor instead — to pay claims. That is the entire product.',
        pauseAfter: 760, voStyle: 'reveal',
        scene: P('twoPockets', 'c1-pockets', { step: 3 }),
      },
      {
        vo: 'Here is the sentence that matters, from a real fund\'s statement of additional information, filed with the SEC. The Victory Pioneer ILS Interval Fund tells its shareholders, in writing, that the fund — quote — "could lose a portion or all of the principal it has invested in an ILS." End quote. That sentence is the product description, in the fund\'s own words. You are not lending to an insurer. You are insuring the insurer.',
        pauseAfter: 900, voStyle: 'quote', dropOut: true,
        scene: P('filingQuote', 'c1-clause', { source: 'Victory Pioneer ILS Interval Fund · SAI · SEC EDGAR · 2026' }),
      },
      {
        vo: 'Which means your five million dollars sits as the claims-paying reserve for someone else\'s worst year — and you are paid a premium to stand there.',
        pauseAfter: 620, voStyle: 'calm',
        scene: P('host', 'c1-reserve', {
          pose: 'pocket', side: 'left', entrance: true,
          kicker: 'THE PRODUCT, IN PLAIN TERMS',
          headline: ['You are the claims-paying reserve', 'for someone else\'s worst year.'],
        }),
      },
      {
        vo: 'Now, the legal architecture that makes this tolerable. The vehicle is engineered to be bankruptcy-remote. Its shares are held by an independent trustee — an "orphan" structure, so no sponsor owns it. Its directors are independent professionals. Its constitutional documents contain limited-recourse clauses, which cap any claim at the vehicle\'s own assets, and non-petition clauses, in which counterparties agree not to drag it into bankruptcy court.',
        pauseAfter: 520, voStyle: 'neutral',
        scene: P('clauses', 'c1-clauses', { source: 'Appleby · Maples Group · October 2023' }),
      },
      {
        vo: 'In plain English: if the sponsoring insurer goes bust tomorrow, your collateral is untouched. Your principal has exactly one enemy — the defined event. You can lose everything to a hurricane, but not to the sponsor\'s creditors. For a family that has spent years worrying about counterparty risk, that is a genuinely different shape of risk. It is also a genuinely total one.',
        pauseAfter: 700, voStyle: 'reveal',
        scene: P('host', 'c1-plain', {
          pose: 'brace', side: 'right', entrance: true,
          kicker: 'IN PLAIN ENGLISH',
          headline: ['Lose everything to a hurricane.', 'Never to the sponsor\'s creditors.'],
          sub: 'Bankruptcy remoteness removes the counterparty. It does not remove the storm.',
        }),
      },
      {
        vo: 'The event itself is defined by a trigger, and the trigger is a choice. An indemnity trigger pays on the sponsor\'s actual, verified losses — the purest hedge for the insurer, and the slowest for you: settlement averages two to three years after the event, while adjusters and lawyers agree on what the damage was. In the first half of 2026, indemnity triggers covered a record 81 percent of risk capital issued.',
        pauseAfter: 380, voStyle: 'neutral',
        scene: P('triggerTable', 'c1-trigger', { step: 1, source: 'Artemis · 6 July 2026 · Chicago Fed Letter No. 405' }),
      },
      {
        vo: 'A parametric trigger pays on a physical measurement — wind speed at a station, earthquake magnitude — and settles in days or weeks. Fast, transparent, and carrying basis risk: the measurement can fire, or fail to fire, out of line with anyone\'s actual losses.',
        pauseAfter: 380, voStyle: 'neutral',
        scene: P('triggerTable', 'c1-trigger', { step: 2 }),
      },
      {
        vo: 'An industry-loss trigger sits in the middle: it pays on an index of total industry losses, faster than indemnity, still exposed to how the index is compiled.',
        pauseAfter: 620, voStyle: 'neutral',
        scene: P('triggerTable', 'c1-trigger', { step: 3 }),
      },
      {
        vo: 'Indemnity means waiting for the adjuster. Parametric means trusting the anemometer. The index means trusting the compiler. Remember that third one; it is where this episode\'s opening scene lives. Researchers are now publishing designs for blended, transparent triggers — publicly verifiable hazard and exposure fields instead of proprietary black-box outputs — precisely because this choice is the contract\'s load-bearing wall.',
        pauseAfter: 700, voStyle: 'calm',
        scene: P('host', 'c1-adjuster', {
          pose: 'count', side: 'right', entrance: true,
          kicker: 'THE TRIGGER IS THE CONTRACT\'S LOAD-BEARING WALL',
          headline: ['Waiting for the adjuster.', 'Trusting the anemometer.', 'Trusting the compiler.'],
          source: 'arXiv:2609.22052 · 2026',
        }),
      },
      {
        vo: 'One gate before we go further. Most of these bonds are issued under SEC Rule 144A, resellable only to qualified institutional buyers — entities holding at least a hundred million dollars in unaffiliated securities. You almost certainly cannot buy the bond itself. Hold that thought; it becomes the access problem in act five.',
        pauseAfter: 600, voStyle: 'neutral',
        scene: P('gate', 'c1-gate', { source: 'SEC Rule 144A · 17 CFR §230.144A' }),
      },
      {
        vo: 'The machine, then, is honest. Full collateral. No sponsor credit risk. A defined event, a defined trigger, a defined payout. In our first episode, we traced where private-credit yield comes from: the borrower\'s fragility, priced. Here the fragility sits in a coastline, and the pricing is done by models instead of covenants. The machine works. The open question is what it pays you to stand inside it — and in 2026, the price moved.',
        pauseAfter: 800, voStyle: 'reveal',
        scene: P('host', 'c1-honest', {
          pose: 'present', side: 'left', entrance: true,
          kicker: 'THE MACHINE, THEN, IS HONEST',
          headline: ['The machine works.', 'The open question is what it pays you.'],
          sub: 'In 2026, the price moved.',
        }),
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  // 02 · RECORD MONEY, SHRINKING PRICE
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'record', title: 'Record money, shrinking price', numeral: '02', kicker: 'ACT TWO',
    subtitle: 'The busiest half-year in the market\'s history — and the thinnest cushion in five years',
    register: 'day', mood: 'record', accent: 'storm',
    beats: [
      {
        vo: 'The first half of 2026 was the busiest in this market\'s history. Just under eighteen billion dollars of new issuance — Artemis counts 17.98 billion across 83 transactions, against the previous half-year record of 17.56 billion and 72 deals.',
        pauseAfter: 320, voStyle: 'urgent',
        scene: P('issuanceBars', 'c2-record', { step: 1, source: 'Artemis · H1 2026 records · 6 July 2026' }),
      },
      {
        vo: 'May alone raised 6.93 billion, the largest single month ever, a billion clear of the old mark. The second quarter was the largest quarter ever: 48 transactions, 11.3 billion of new risk capital.',
        pauseAfter: 320, voStyle: 'urgent',
        scene: P('issuanceBars', 'c2-record', { step: 2 }),
      },
      {
        vo: 'The outstanding market closed June at a record 65.6 billion dollars, up from 61.3 billion at the end of 2025 — and it kept going, passing 66 billion for the first time as full-year issuance crossed twenty billion. Twelve sponsors issued their first-ever cat bond in the half. The market has become infrastructure.',
        pauseAfter: 700, voStyle: 'reveal',
        scene: P('issuanceBars', 'c2-record', { step: 3 }),
      },
      {
        vo: 'Why did the capital come? Because the returns were extraordinary. The Swiss Re Global Cat Bond Performance Index returned 19.7 percent in 2023, 17.3 percent in 2024, and 11.40 percent in 2025 — the first time in its history it posted double-digit annual returns three years running. Pension funds, sovereign funds, and dedicated ILS managers earned that. Then the money arrived to earn it too.',
        pauseAfter: 680, voStyle: 'calm',
        scene: P('returnBars', 'c2-returns', { source: 'Swiss Re Global Cat Bond Performance Index · via Artemis · January 2026' }),
      },
      {
        vo: 'And here is the turn. The same capital that set the issuance records compressed the price of the risk. Weighted-average spreads on 144A cat bonds fell 96 basis points in the first half versus a year earlier, while weighted-average expected loss — the models\' estimate of the annual bite — rose 30 basis points.',
        pauseAfter: 320, voStyle: 'reveal', dropOut: true,
        scene: P('divergeChart', 'c2-turn', { step: 1 }),
      },
      {
        vo: 'By mid-year, the average spread paid over expected loss had fallen to 3.74 percent: the first time below four percent in twenty consecutive quarters. At the mid-year renewals, capacity supply was estimated to exceed demand by more than a quarter. Coupon yields tell the same story: about 9.29 percent in July, 8.41 by November — seasonal tightening, not favorable loss development. Lane Financial, the consultancy that has priced this cycle for decades, projects 2026 total returns closer to six percent.',
        pauseAfter: 600, voStyle: 'neutral',
        scene: P('divergeChart', 'c2-turn', { step: 2, source: 'Risk & Insurance 2026 · Artemis / Plenum · Lane Financial' }),
      },
      {
        vo: 'In plain English: you are being paid less, for a risk the models say is getting bigger. If a major storm lands this year, the premium you collected will look small next to the principal you surrender. The cushion between what you earn and what you are expected to lose is the thinnest in five years. A quiet season is not a safer market. It is a cheaper one.',
        pauseAfter: 900, voStyle: 'reveal', register: 'storm',
        scene: P('host', 'c2-plain', {
          pose: 'brace', side: 'right', entrance: true,
          kicker: 'IN PLAIN ENGLISH',
          headline: ['Paid less,', 'for a risk the models say is growing.'],
          sub: 'A quiet season is not a safer market. It is a cheaper one.',
        }),
      },
      {
        vo: 'And 2026 was quiet. The Atlantic season produced the lowest accumulated cyclone energy since 1983 — one hurricane, the fewest in the satellite era, in a year when a strong El Niño held the season down with wind shear. If your cat bond fund\'s recent statement looks serene, that is why. The weather cooperated. The weather is not a strategy.',
        pauseAfter: 560, voStyle: 'calm',
        scene: P('seasonMap', 'c2-quiet', { source: '2026 Atlantic season summary · ACE 20.4 · lowest since 1983' }),
      },
      {
        vo: 'Meanwhile the tail itself did not shrink. Verisk\'s 2026 Global Modeled Catastrophe Losses Report puts the global modeled insured average annual loss from natural catastrophes at 171 billion dollars — the highest figure it has ever published. And the composition is changing: frequency perils — severe thunderstorms, inland floods — accounted for two-thirds of the global modeled annual loss in 2025. The risk is migrating from the once-a-decade headline storm to the every-year accumulation of smaller ones. The kind that, as we will see, already erased one bond by spreadsheet.',
        pauseAfter: 620, voStyle: 'neutral',
        scene: P('aalChart', 'c2-aal', { source: 'Verisk · 2026 Global Modeled Catastrophe Losses Report' }),
      },
      {
        vo: 'So the record inflows are the mechanism that erodes the premium, not evidence of opportunity. Every pension fund that chased 19.7 percent made the next dollar\'s spread a little thinner. Which raises the question the spread is priced against: that "expected loss" number — the models\' estimate — is itself an estimate. Act three is about who gets to make it, and what happens when they disagree.',
        pauseAfter: 800, voStyle: 'calm',
        scene: P('host', 'c2-ask', {
          pose: 'think', side: 'left', entrance: true,
          kicker: 'ACT THREE · WHO GETS TO MEASURE THE LOSS',
          headline: ['"Expected loss" is an estimate.', 'Who gets to make it?'],
        }),
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  // 03 · WHO GETS TO MEASURE THE LOSS
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'measure', title: 'Who gets to measure the loss', numeral: '03', kicker: 'ACT THREE',
    subtitle: 'Mariah Re, the models, and a correction of our own',
    register: 'storm', mood: 'trial', accent: 'ember',
    beats: [
      {
        vo: 'Return to Mariah Re, and tell it properly. In late 2010, American Family Mutual Insurance sponsored two cat bond series — 2010-1, a hundred million dollars, and a riskier 2010-2 that attached first. They were the first cat bonds to cover severe thunderstorms alone: tornadoes, hail, straight-line wind. The trigger was an industry-loss index, measured on an annual aggregate basis: the industry\'s losses as compiled by the reporting firm, rather than the sponsor\'s own.',
        pauseAfter: 520, voStyle: 'calm',
        scene: P('trancheStack', 'c3-mariah', { source: 'Artemis · Mariah Re Ltd. · 12 July 2013' }),
      },
      {
        vo: '2011 turned out to be one of the worst tornado seasons on record. Qualifying losses began to climb as the season progressed — past the attachment point, toward exhaustion. The bond was in trouble for the honest reason: the weather.',
        pauseAfter: 360, voStyle: 'neutral',
        scene: P('reclassify', 'c3-climb', { step: 1 }),
      },
      {
        vo: 'Then, during the risk period, two qualifying events had their classification changed from non-metro to metro. Metro events carry more weight in the index. The qualifying loss number jumped — far enough to take both series through their exhaustion points. In November 2011, S&P confirmed a hundred percent loss of principal on the 2010-1 notes.',
        pauseAfter: 1600, voStyle: 'reveal', dropOut: true,
        scene: P('reclassify', 'c3-climb', { step: 2, source: 'S&P · 28 November 2011 · Artemis · 12 July 2013' }),
      },
      {
        vo: 'This case is usually summarized as a bond killed by a technicality rather than a disaster. The record says something stranger. The disaster was real — 2011 was a genuinely catastrophic tornado year. The fight was over who got to measure it, and when. On 3 July 2013, Mariah Re\'s liquidator filed suit in the U.S. District Court for the Southern District of New York against American Family, against AIR Worldwide — the risk modeller — and against ISO, the reporting firm. The complaint sought to claw back a hundred million dollars. It alleged the event reporting had been revised to raise aggregate losses and enable the sponsor\'s claim; that reports had been backdated; that typical reporting processes had not been followed. An appeal followed in November 2014.',
        pauseAfter: 900, voStyle: 'calm',
        scene: P('filing', 'c3-suit', { source: 'Artemis · 12 July 2013 · appeal 19 November 2014' }),
      },
      {
        vo: 'The lesson is precise: the definition of a loss is a contract term, and contract terms get litigated. You are paid for the event. You are exposed to the argument about the event.',
        pauseAfter: 800, voStyle: 'reveal', dropOut: true,
        scene: P('bigText', 'c3-lesson', { lines: ['You are paid for the event.', 'You are exposed to the argument about the event.'], italic: true }),
      },
      {
        vo: 'That argument extends upstream, into the models themselves. Every cat bond\'s expected loss — the number the spread is priced against — comes from a proprietary catastrophe model: Verisk, Moody\'s RMS, a handful of others. Their methodologies are confidential intellectual property. Different vendors, different assumptions about peril behavior and exposure, different answers for the same portfolio. Elite ILS managers run multiple models on every deal and trade the disagreements — a practice the market calls model-vendor arbitrage. The existence of that trade tells you the disagreement is real.',
        pauseAfter: 600, voStyle: 'neutral',
        scene: P('modelVendors', 'c3-models', { source: 'Variance Journal · "An Analysis of the Market Price of Cat Bonds"' }),
      },
      {
        vo: 'Now, a correction — including of our own research. Our dossier for this episode carried a statistic you will see circulating in 2026: a study claiming that, for the same Florida portfolio, one flood model produced losses thirteen times lower than its peers.',
        pauseAfter: 360, voStyle: 'calm',
        scene: P('retraction', 'c3-retraction', { step: 1 }),
      },
      {
        vo: 'We went to the primary source. The paper — Dusseau, Zobel and Schwalm, Woodwell Climate Research Center, published in the Journal of Catastrophe Risk and Resilience in February 2026 — was retracted on 16 September 2026. The authors themselves identified a data-table error and a flaw in how they validated against federal flood-insurance claims: the comparison did not account for low insurance take-up and the resulting selection bias. We do not use retracted numbers. And the retraction makes the point better than the statistic did. Public validation of these models is scarce. It is hard. Even the referees change their minds.',
        pauseAfter: 900, voStyle: 'reveal',
        scene: P('retraction', 'c3-retraction', { step: 2, source: 'JCRR · Retraction Note 04-08 · 16 September 2026' }),
      },
      {
        vo: 'What survives without the retracted number? The credit-spread puzzle. Observed cat bond spreads sit systematically above what theoretical models predict — the market charges a premium for the uncertainty inherent in the models themselves. The doubt is already in the price. The model is not the weather. It is an opinion about the weather, priced to the basis point.',
        pauseAfter: 900, voStyle: 'reveal', dropOut: true,
        scene: P('host', 'c3-price', {
          pose: 'pocket', side: 'left', entrance: true,
          kicker: 'THE CREDIT-SPREAD PUZZLE',
          headline: ['The model is not the weather.', 'It is an opinion about the weather,'],
          sub: 'priced to the basis point.',
        }),
      },
      {
        vo: 'And the measurement problem is spreading to perils where the "weather" is human. Cyber cat bonds price against claims data that practitioners say goes stale in about eighteen months. Worse, most policies exclude acts of war — and attributing a sophisticated attack is exactly the kind of question that ends up in court. NotPetya, in 2017, was initially mistaken for ransomware before being attributed to Russian military intelligence. When attribution is contested, a cyber cat bond\'s collateral can sit locked in trust for years, earning the risk-free rate while lawyers argue about who fired. The Mariah Re problem, in a new costume.',
        pauseAfter: 760, voStyle: 'neutral',
        scene: P('cyberLock', 'c3-cyber', { source: 'U.S. / U.K. attribution statements · February 2018' }),
      },
      {
        vo: 'None of this means the structure fails. In 2022 it was tested at scale, by one storm, across dozens of bonds — and the results were instructive precisely because they were uneven.',
        pauseAfter: 700, voStyle: 'calm',
        scene: P('host', 'c3-tested', {
          pose: 'present', side: 'right', entrance: true,
          kicker: 'ACT FOUR · ONE STORM, FOUR VERDICTS',
          headline: ['In 2022, one storm tested it at scale.', 'The results were uneven.'],
        }),
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  // 04 · ONE STORM, FOUR VERDICTS
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'verdicts', title: 'One storm, four verdicts', numeral: '04', kicker: 'ACT FOUR',
    subtitle: 'Hurricane Ian, September 2022 — the contract, not the storm, decided',
    register: 'storm', mood: 'verdict', accent: 'ember',
    beats: [
      {
        vo: 'Hurricane Ian made landfall near Fort Myers, Florida, in September 2022, a Category 4. Here is what one storm did to four bonds, from the loss records.',
        pauseAfter: 420, voStyle: 'calm',
        scene: P('ianTrack', 'c4-ian', { source: 'Artemis cat bond loss tracker' }),
      },
      {
        vo: 'Integrity Re II, Class A — a 150-million-dollar tranche sponsored by American Integrity Insurance Company of Florida. One hundred percent loss of principal.',
        pauseAfter: 300, voStyle: 'neutral',
        scene: P('verdicts', 'c4-verdicts', { step: 1 }),
      },
      {
        vo: 'Sanders Re III, Class C — sponsored by Allstate. Marked to market at a near-total loss.',
        pauseAfter: 300, voStyle: 'neutral',
        scene: P('verdicts', 'c4-verdicts', { step: 2 }),
      },
      {
        vo: 'Sanders Re III, Class B — same sponsor, same series, same storm. Recovered to par. No loss.',
        pauseAfter: 300, voStyle: 'neutral',
        scene: P('verdicts', 'c4-verdicts', { step: 3 }),
      },
      {
        vo: 'And FEMA\'s FloodSmart Re, Class B — the flood program\'s own bond — redeemed in full, because regulators determined the trigger had not been met.',
        pauseAfter: 2000, voStyle: 'neutral',
        scene: P('verdicts', 'c4-verdicts', { step: 4, source: 'Artemis loss tracker · Angel Investors Network · 17 July 2026' }),
      },
      {
        vo: 'One storm. Four contracts. Four verdicts. The weather was identical. What differed was attachment point — how much loss the bond absorbs before it pays — geography, and the trigger\'s precise definition. A well-constructed portfolio, spread across perils, geographies, and attachment points, survived Ian. A concentrated bet on one Florida peril did not. That is the entire argument for diversification in this asset class, delivered by a single hurricane in a single week.',
        pauseAfter: 620, voStyle: 'reveal',
        scene: P('verdictGrid', 'c4-grid', { step: 1 }),
      },
      {
        vo: 'Sit with what that means for two families in the same week. One watches a redemption arrive at par and wires nothing. The other watches principal — described in the prospectus as collateral — leave the trust to pay a stranger\'s claims. The difference between those two outcomes was written into two contracts months before the storm formed. Nobody knew the storm was coming. Everybody could have read the contract.',
        pauseAfter: 760, voStyle: 'calm',
        scene: P('verdictGrid', 'c4-grid', { step: 2 }),
      },
      {
        vo: 'But do not mistake diversification for immunity. The index\'s worst monthly drawdown on record came in September 2022 — Ian. Even the diversified portfolios took the mark. The protection is relative, not absolute.',
        pauseAfter: 500, voStyle: 'neutral',
        scene: P('correlation', 'c4-corr', { step: 1, source: 'Swiss Re Global Cat Bond Performance Index' }),
      },
      {
        vo: 'And here is where the correlation claim earns its keep — and its asterisk. Swiss Re\'s data puts cat bond returns\' correlation to other asset classes at roughly plus 0.2 to minus 0.2, historically, falling further in market stress. In 2008, while equities and corporate credit collapsed, the cat bond index posted a positive return. The risk driver genuinely sits in a different causal chain: ocean temperature and atmospheric pressure do not read the Fed\'s minutes. But low correlation tells you where the risk lives, not how large it is. And inside the asset class, the bonds are correlated with each other — through shared perils, shared models, and the reinsurance cycle that prices them all.',
        pauseAfter: 620, voStyle: 'neutral',
        scene: P('correlation', 'c4-corr', { step: 2, source: 'Swiss Re ILS market insights · August 2022 · Schroders' }),
      },
      {
        vo: 'Then the cycle did what the cycle does. Ian wiped out some bonds — and created the best entry window in years. Spreads widened dramatically as reinsurers reassessed risk and sponsors paid up for capacity.',
        pauseAfter: 320, voStyle: 'reveal',
        scene: P('cycle', 'c4-cycle', { step: 1 }),
      },
      {
        vo: 'The capital that deployed into that wreckage, at those prices, earned the 19.7 and the 17.3 and the 11.40 we showed you in act two. The three best years in the index\'s history were born in the storm that produced its worst month. That is the reversal at the heart of this market: the event that destroys principal is the same event that reprices the premium. Institutions trade that window — post-event distressed purchases, cycle timing, collateral reinvestment discipline. It is where the alpha lives, and it is not available on a subscription form.',
        pauseAfter: 800, voStyle: 'reveal', dropOut: true,
        scene: P('cycle', 'c4-cycle', { step: 2, source: 'King Ridge Capital · Swiss Re index via Artemis' }),
      },
      {
        vo: 'Which brings us to the part that concerns you directly. You probably cannot buy the bond. You can buy a wrapper. And the wrapper has a price.',
        pauseAfter: 700, voStyle: 'calm',
        scene: P('host', 'c4-you', {
          pose: 'point', side: 'left', entrance: true,
          kicker: 'ACT FIVE · THE ACCESS PROBLEM',
          headline: ['You probably cannot buy the bond.', 'You can buy a wrapper.'],
          sub: 'And the wrapper has a price.',
        }),
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  // 05 · THE ACCESS PROBLEM
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'access', title: 'The access problem', numeral: '05', kicker: 'ACT FIVE',
    subtitle: 'Gates, wrappers and the fee stack',
    register: 'day', mood: 'access', accent: 'storm',
    beats: [
      {
        vo: 'The gate first. Rule 144A bonds resell only to qualified institutional buyers — a hundred million dollars in unaffiliated securities is the entry ticket. Reg S deals, aimed offshore, trade even thinner. So high-net-worth access runs through funds, and the fund landscape is concentrated: as of June 2026, the top ten ILS funds accounted for 75 percent of the 37.7 billion dollars under management in dedicated cat bond funds. Two of the three largest — Twelve Cat Bond and Schroder GAIA Cat Bond — have hit their internal capacity limits and are closed to new investors. In this market, closure is a quality signal. The best managers know that too much capital dilutes the trade. Access, not appetite, is the constraint.',
        pauseAfter: 620, voStyle: 'neutral', register: 'day',
        scene: P('fundConcentration', 'c5-gate', { source: 'Morningstar · "Catastrophe Bond Fund Guide" · June 2026' }),
      },
      {
        vo: 'Then the fee stack, because the same risk is sold at four different prices for touching it. Stone Ridge\'s Reinsurance Risk Premium Interval Fund — SRRIX, the interval vehicle your advisor can actually buy on a custodial platform — carries an adjusted expense ratio of 2.36 percent. The GAM Swiss Re Cat Bond UCITS fund charges 1.45 percent ongoing, with maximum initial and exit charges of five and three percent. LGT\'s cat bond fund runs 1.70 percent plus a 10.56 percent performance fee above a hurdle. And the Icosa Cat Bond fund\'s M share class runs 0.20 percent, with no performance fee.',
        pauseAfter: 520, voStyle: 'neutral',
        scene: P('feeTable', 'c5-fees', { source: 'Morningstar · GAM · LGT · Icosa factsheets · 2026' }),
      },
      {
        vo: 'In plain English: on an 8.4 percent coupon, a 2.36 percent fee consumes more than a quarter of the gross before you have taken a single hurricane. The fee decides whether you are being paid for the tail — or paying for the privilege of standing in it.',
        pauseAfter: 700, voStyle: 'reveal',
        scene: P('feeEat', 'c5-eat', {}),
      },
      {
        vo: 'A number that proves the benign-year point: SRRIX posted a 33.00 percent total return for the twelve months ended 31 October 2025, per its own SEC shareholder report. Rising premiums, a quiet loss year. That figure is real, and it is no run rate. It shows what a compensated tail looks like when the tail does not show up.',
        pauseAfter: 420, voStyle: 'calm',
        scene: P('benignYear', 'c5-benign', { step: 1, source: 'Stone Ridge SRRIX · SEC N-CSR · period ended 31 October 2025' }),
      },
      {
        vo: 'The interval wrapper itself — periodic repurchase windows, prorated fills, exit on the fund\'s schedule rather than yours — we dissected in the semi-liquid episode. The rules rhyme here; go watch that one before you sign anything.',
        pauseAfter: 600, voStyle: 'calm',
        scene: P('benignYear', 'c5-benign', { step: 2 }),
      },
      {
        vo: 'The ETF frontier is the new access story — and the new liquidity question. In Europe, the HANetf CATB UCITS ETF, advised by King Ridge Capital Advisors, whose team comes from PIMCO, Swiss Re and RenaissanceRe, is live. In the U.S., Brookmont\'s Catastrophic Bond ETF — ticker ROAR — has been proposed for the NYSE, fees not yet finalized. Daily liquidity on top of an inherently thin underlying market is a repricing-and-forced-selling question, not a free lunch. The wrapper can be more liquid than the assets only until everyone tests it at once.',
        pauseAfter: 620, voStyle: 'neutral',
        scene: P('etfCards', 'c5-etf', { source: 'HANetf · Artemis · Brookmont SEC filing · King Ridge' }),
      },
      {
        vo: 'Due diligence, then, means searching for durable edge rather than comparing yields: the GAM–Swiss Re partnership, which fuses distribution with Swiss Re\'s underwriting and modelling arm; multi-model capability; collateral reinvestment discipline.',
        pauseAfter: 340, voStyle: 'neutral',
        scene: P('host', 'c5-dd', {
          pose: 'count', side: 'right', entrance: true,
          kicker: 'DUE DILIGENCE',
          headline: ['Search for durable edge,', 'not the highest yield.'],
        }),
      },
      {
        vo: 'And one jurisdictional warning, dated: a 2025 U.S. legislative proposal — Section 899 — threatened up to twenty percentage points of additional U.S. tax on certain payments to investors in jurisdictions deemed to impose "unfair" taxes. Cayman blocker entities were squarely in scope. The wrapper carries legislative risk as well as market risk; the custody-and-jurisdiction layers we mapped in the resilience episode apply here in full.',
        pauseAfter: 520, voStyle: 'calm',
        scene: P('host', 'c5-dd', {
          pose: 'brace', side: 'right', entrance: false,
          kicker: 'ONE JURISDICTIONAL WARNING, DATED',
          headline: ['The wrapper carries legislative risk', 'as well as market risk.'],
          sub: 'Section 899 · a 2025 proposal · status not asserted',
        }),
      },
      {
        vo: 'By the time the coupon reaches you, it has been through a gate, a wrapper, and a fee stack. What is left still has to pay you for the tail. So let us make the strongest possible argument that what is left is not enough.',
        pauseAfter: 900, voStyle: 'reveal', register: 'storm',
        scene: P('host', 'c5-stack', {
          pose: 'open', side: 'left', entrance: true,
          kicker: 'THE STRONGEST POSSIBLE ARGUMENT',
          headline: ['Gate. Wrapper. Fee stack.', 'What is left still has to pay you for the tail.'],
        }),
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  // 06 · THE CASE AGAINST, AND THE CARD
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'case', title: 'The case against — and the Break-Even Card', numeral: '06', kicker: 'ACT SIX',
    subtitle: 'The steelman, argued at full strength — then the number',
    register: 'storm', mood: 'case', accent: 'ember',
    beats: [
      {
        vo: 'The case against owning any of it, in 2026, at full strength. You are being offered the thinnest cushion over modeled losses in five years — 3.74 percent, a twenty-quarter low — against a loss floor the models say is rising: expected loss up 30 basis points, Verisk\'s global annual loss benchmark at a record 171 billion. Capacity overshoots demand by a quarter. Lane Financial sees returns near six percent, and the fee stack takes its cut of that.',
        pauseAfter: 320, voStyle: 'urgent', dropOut: true,
        scene: P('steelman', 'c6-steel', { step: 1 }),
      },
      {
        vo: 'The managers with the best discipline are closed; the ones open to you charge up to 2.36 percent plus loads and performance fees. The models are opaque, their public validation is scarce — a widely circulated validation study was retracted this September — and the measurement disputes are not hypothetical — they are in federal court.',
        pauseAfter: 320, voStyle: 'urgent',
        scene: P('steelman', 'c6-steel', { step: 2 }),
      },
      {
        vo: 'The lowest-energy Atlantic season since 1983 flatters every recent track record you will be shown. Cyber adds attribution arguments that can freeze your collateral for years. And the new ETF wrappers promise daily exits on assets that do not have them. The conclusion writes itself: own none of it. Hold cash. Wait for the next Ian to reprice the market, and buy the fear, not the calm.',
        pauseAfter: 2000, voStyle: 'reveal', dropOut: true,
        scene: P('steelman', 'c6-steel', { step: 3, source: 'Composite · Artemis · Verisk · JCRR · Morningstar · Lane Financial' }),
      },
      {
        vo: 'That is a serious case, and the record answers it with the same seriousness. Full collateralization means no sponsor credit risk — Mariah Re\'s investors lost on a trigger, not on a bankruptcy. Ian\'s four verdicts show contract design and diversification doing exactly what they promise. The 2008 and 2020 evidence shows the correlation claim is real, not marketing. And the post-Ian window shows the cycle rewards patience with entry pricing that no calm market offers.',
        pauseAfter: 420, voStyle: 'calm',
        scene: P('host', 'c6-answer', {
          pose: 'cross', side: 'left', entrance: true, poseTo: 'open',
          kicker: 'THE RECORD ANSWERS IT',
          headline: ['Read carefully, the case against', 'argues that the price is thin —'],
        }),
      },
      {
        vo: 'Whether it is thin enough to skip is a number, not a mood. So here is the number, and how to compute it.',
        pauseAfter: 600, voStyle: 'reveal', register: 'day',
        scene: P('host', 'c6-answer', {
          pose: 'present', side: 'left', entrance: false,
          kicker: 'A NUMBER, NOT A MOOD',
          headline: ['Whether it is thin enough to skip', 'is a number, not a mood.'],
        }),
      },
      {
        vo: 'The Break-Even Card. Three inputs, from any cat bond fund\'s factsheet and the Artemis market data. One: the collateral yield — what the trust earns on your principal. Two: the portfolio\'s expected loss and risk spread — the modeled bite, and what you are paid to take it. Three: the all-in fee drag — ongoing charges, plus performance accrual, plus loads amortized over your holding period.',
        pauseAfter: 360, voStyle: 'calm',
        scene: P('breakEvenCard', 'c6-card', { step: 1 }),
      },
      {
        vo: 'Two calculations. Spread divided by expected loss: the multiple — how many years of modeled losses your spread covers. Then spread minus fees, divided by expected loss: what you actually keep, per unit of modeled risk. Benchmark it against the market: mid-2026\'s spread over expected loss, 3.74 percent, the first sub-four reading in twenty quarters.',
        pauseAfter: 360, voStyle: 'calm',
        scene: P('breakEvenCard', 'c6-card', { step: 2 }),
      },
      {
        vo: 'Two kill lines. If the manager will not show you the portfolio\'s expected loss and spread, you cannot price your risk — pass. If the net multiple falls below one, you are paying fees to take hurricane risk for less than the modeled losses — pass. This is the part of the video to come back to with a factsheet open. It takes about ten minutes, and it ends the conversation about whether the yield is "good."',
        pauseAfter: 8000, voStyle: 'reveal',
        scene: P('breakEvenCard', 'c6-card', { step: 3, source: 'Artemis / Plenum mid-2026 · fund factsheets cited in Act Five' }),
      },
      {
        vo: 'Two tornado events changed columns in 2011, and a hundred million dollars changed hands. The storms never changed. What changed was the report. That is the asset class in one sentence: the weather is the risk, the report is the trigger, and the spread is the price. In 2026 the price is the thinnest in five years, and the weather, sooner or later, files its own report. The only question you control is whether the spread you keep pays you for that day — and now you can compute it.',
        pauseAfter: 900, voStyle: 'calm',
        scene: P('host', 'c6-close', {
          pose: 'pocket', side: 'right', entrance: true,
          kicker: 'THE CALLBACK',
          headline: ['The weather is the risk.', 'The report is the trigger.', 'The spread is the price.'],
        }),
      },
      {
        vo: 'Two things worth arguing about, and I mean arguing. First, a real trade-off: lock in today\'s roughly 8.4 percent coupon in a soft market, knowing the cushion is the thinnest in five years — or hold cash, earn less, and wait for the next Ian to reprice the market, knowing you may wait years and the storm may not come. Which do you take, and what does your answer cost you? Name the trade-off, and the price that would make you switch. Second, a question only your own documents can answer: open your alternatives fund report — not the pitch deck — and find the line that states the portfolio\'s expected loss. If it is not there, tell me the exact name of the line item you searched for and could not find. The follow-up episode will be built around the numbers you cannot get.',
        pauseAfter: 1500, voStyle: 'calm',
        scene: P('endScreen', 'c6-end', {}),
      },
    ],
  },
];

// ── packaging (from the script's §3) ─────────────────────────────────────────
export const VIDEO_TITLE = 'Catastrophe Bonds: The 8% Coupon a Hurricane Can Cancel';
export const TITLE_OPTIONS = [
  'Catastrophe Bonds: The 8% Coupon a Hurricane Can Cancel',
  'The Asset Class That Pays You to Insure the Insurers',
  'Cat Bonds in 2026: Record Money, Thinnest Cushion in Five Years',
];
export const DESCRIPTION_BODY = `In 2026, catastrophe bonds paid roughly 8.4% while their risk driver stayed home: the quietest Atlantic season since 1983. The catch — your principal is the insurer's claims reserve, and the cushion over modeled losses is the thinnest in five years.
This episode reads the actual clauses, the four bonds Hurricane Ian judged differently, and the one statistic in our own research dossier that did not survive contact with the primary source.`;
export const DESCRIPTION_TAIL = `\n\nEducational content only — not investment, legal or tax advice.`;
export const KEY_SOURCES_LINE = 'Artemis · Swiss Re · Verisk · S&P · SEC EDGAR · Morningstar · JCRR';
export const TAGS = ['catastrophe bonds', 'cat bonds', 'ILS', 'insurance linked securities', 'reinsurance', 'hurricane ian', 'mariah re', 'alternative investments', 'portfolio diversification', 'risk premium', 'finance documentary'];
export const PINNED_COMMENT = `Two questions, both answerable only by you.
1) The trade-off: lock in today's ~8.4% cat bond coupon with the thinnest cushion over modeled losses in five years — or hold cash and wait for the next Ian to reprice the market, knowing you may wait years. Which do you take, what does your answer cost you, and what spread would make you switch?
2) Open your own alternatives fund report (not the pitch deck). Find the line that states the portfolio's expected loss. If it isn't there, reply with the exact name of the line item you searched for and couldn't find. The follow-up episode gets built around the numbers you can't get.
The Break-Even Card is at 23:25. It takes ten minutes with a factsheet open.`;
export const NEXT_VIDEO_DEFAULT = 'The Semi-Liquid Wrapper: Interval Funds, Explained';
