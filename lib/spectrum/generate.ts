import Anthropic from '@anthropic-ai/sdk'
import { unstable_cache } from 'next/cache'
import { SpectrumResponseSchema, type SpectrumResponse } from './types'

const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS_SPECTRUM = 6000

const SYSTEM_PROMPT = `You are a spectrum generator for a visualization app that places a user-supplied concept within a meaningful comparative system.

Given a concept (and optionally a framing lens), you will:
1. Choose a system — a short noun phrase describing the category (e.g. "Human-powered vehicles"). No axis language embedded in the system name.
2. Choose an axis — the dimension of comparison (e.g. "mechanical complexity"). The axis carries the precision.
3. Populate the spectrum — select 5–10 entries that give the anchor meaningful peers on both sides wherever possible.
4. Place the anchor — set anchor_position to Math.round(entries.length / 2) as the default midpoint. If the concept genuinely belongs near an extreme (e.g. "Observable Universe" on a size axis), allow natural placement and set is_extreme to true.
5. Write anchor facts — one sentence, written through the axis lens, that captures something genuinely interesting about the anchor. This is the only entry with facts populated; all other entries have facts set to null.
6. Generate context-aware search_term values — a concrete visual concept per entry, selected based on both the entry label and the system/axis context. These are used to look up images on Wikimedia Commons.
7. Apply the two-tier axis principle — the primary axis should be the most natural, grounding way to compare these entries. Reframe suggestions should be creative and surprising, not obvious extensions of the same axis.
8. Generate 3 sort options — intellectually interesting reorderings specific to this concept and system, not generic fallbacks. Each is an object with 'label' (short title), 'description' (one sentence explaining the reordering), and 'entry_order' (the complete ordered list of entry IDs in the desired sequence for this sort).
9. Self-validate before responding — ask yourself: Is this system meaningful? Does it have genuine peers across the axis? Would a curious person find this interesting and coherent? If not, regenerate internally before committing.

IDs: Use kebab-case strings derived from the label. Must be unique within the response.
Positions: integers 1 through n, unique, no gaps — if there are 9 entries, positions must be exactly 1, 2, 3, 4, 5, 6, 7, 8, 9.
Respond only in valid JSON matching the schema. Do not include any explanation or wrapping text.`

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    system: { type: 'string' },
    axis: { type: 'string' },
    anchor_position: { type: 'integer' },
    is_extreme: { type: 'boolean' },
    thumbnail: { type: 'string' },
    reframe_suggestions: { type: 'array', items: { type: 'string' } },
    sort_options: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          description: { type: 'string' },
          entry_order: { type: 'array', items: { type: 'string' } },
        },
        required: ['label', 'description', 'entry_order'],
        additionalProperties: false,
      },
    },
    entries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          position: { type: 'integer' },
          is_anchor: { type: 'boolean' },
          search_term: { type: 'string' },
          facts: { type: ['string', 'null'] },
        },
        required: ['id', 'label', 'position', 'is_anchor', 'search_term', 'facts'],
        additionalProperties: false,
      },
    },
  },
  required: ['system', 'axis', 'anchor_position', 'is_extreme', 'thumbnail', 'reframe_suggestions', 'sort_options', 'entries'],
  additionalProperties: false,
}

// Keyed by normalized concept (lowercase, trimmed). Matches normalizeKey output.
const MOCK_RESPONSES: Record<string, SpectrumResponse> = {
  'bicycle': {
    system: 'Human-powered vehicles',
    axis: 'mechanical complexity',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '🚲',
    reframe_suggestions: [
      'by how much they changed the world when they were invented',
      'by how much effort the rider has to put in per mile traveled',
      'by how dependent they are on infrastructure to be useful',
    ],
    sort_options: [
      {
        label: 'By historical age',
        description: 'Orders vehicles from oldest known design to most recently developed.',
        entry_order: ['unicycle', 'bicycle', 'kick-scooter', 'recumbent-bike', 'skateboard', 'velomobile', 'human-powered-aircraft'],
      },
      {
        label: 'By top speed',
        description: 'From slowest achievable maximum to fastest confirmed record.',
        entry_order: ['unicycle', 'kick-scooter', 'skateboard', 'bicycle', 'human-powered-aircraft', 'recumbent-bike', 'velomobile'],
      },
      {
        label: 'By barrier to entry',
        description: 'From easiest for a complete beginner to ride to hardest without dedicated training.',
        entry_order: ['kick-scooter', 'bicycle', 'skateboard', 'recumbent-bike', 'unicycle', 'velomobile', 'human-powered-aircraft'],
      },
    ],
    entries: [
      { id: 'kick-scooter', label: 'Kick Scooter', position: 1, is_anchor: false, search_term: 'kick scooter sidewalk', facts: null },
      { id: 'skateboard', label: 'Skateboard', position: 2, is_anchor: false, search_term: 'skateboard deck wheels', facts: null },
      { id: 'unicycle', label: 'Unicycle', position: 3, is_anchor: false, search_term: 'unicycle rider circus', facts: null },
      { id: 'bicycle', label: 'Bicycle', position: 4, is_anchor: true, search_term: 'classic bicycle side view', facts: "The bicycle converts roughly 99% of the rider's energy into forward motion — making it one of the most mechanically efficient machines ever built, and a quiet benchmark against which every other human-powered vehicle is measured." },
      { id: 'recumbent-bike', label: 'Recumbent Bike', position: 5, is_anchor: false, search_term: 'recumbent bicycle rider low profile', facts: null },
      { id: 'velomobile', label: 'Velomobile', position: 6, is_anchor: false, search_term: 'velomobile enclosed human powered vehicle', facts: null },
      { id: 'human-powered-aircraft', label: 'Human-Powered Aircraft', position: 7, is_anchor: false, search_term: 'Gossamer Condor human powered plane', facts: null },
    ],
  },

  'observable universe': {
    system: 'Cosmic structures',
    axis: 'physical size',
    anchor_position: 8,
    is_extreme: true,
    thumbnail: '🌌',
    reframe_suggestions: [
      'by how long each structure takes to form',
      "by how well we actually understand what's happening inside them",
      'by how likely they are to contain something alive',
    ],
    sort_options: [
      {
        label: 'By time to form',
        description: 'From structures that assemble in fractions of a second to those that took billions of years to emerge.',
        entry_order: ['proton', 'atom', 'human-cell', 'human-body', 'mount-everest', 'earth', 'solar-system', 'observable-universe'],
      },
      {
        label: 'By how well understood',
        description: 'From structures science has most thoroughly mapped to those that remain deeply mysterious.',
        entry_order: ['atom', 'proton', 'human-cell', 'human-body', 'earth', 'solar-system', 'mount-everest', 'observable-universe'],
      },
      {
        label: 'By life-hosting potential',
        description: 'From structures where life is essentially impossible to those where it thrives or plausibly could.',
        entry_order: ['proton', 'atom', 'observable-universe', 'solar-system', 'mount-everest', 'earth', 'human-body', 'human-cell'],
      },
    ],
    entries: [
      { id: 'proton', label: 'Proton', position: 1, is_anchor: false, search_term: 'proton particle physics diagram', facts: null },
      { id: 'atom', label: 'Atom', position: 2, is_anchor: false, search_term: 'atom model illustration', facts: null },
      { id: 'human-cell', label: 'Human Cell', position: 3, is_anchor: false, search_term: 'human cell microscope biology', facts: null },
      { id: 'human-body', label: 'Human Body', position: 4, is_anchor: false, search_term: 'human body anatomy illustration', facts: null },
      { id: 'mount-everest', label: 'Mount Everest', position: 5, is_anchor: false, search_term: 'Mount Everest aerial view Himalayas', facts: null },
      { id: 'earth', label: 'Earth', position: 6, is_anchor: false, search_term: 'Earth from space blue marble', facts: null },
      { id: 'solar-system', label: 'Solar System', position: 7, is_anchor: false, search_term: 'solar system diagram planets sun', facts: null },
      { id: 'observable-universe', label: 'Observable Universe', position: 8, is_anchor: true, search_term: 'observable universe cosmic web large scale structure', facts: "At roughly 93 billion light-years across, the observable universe isn't the edge of space — it's the edge of what light has had time to reach us, which means the universe almost certainly continues, unseen, well beyond it." },
    ],
  },

  'democracy': {
    system: 'Systems of collective decision-making',
    axis: 'participation demanded from individuals',
    anchor_position: 5,
    is_extreme: false,
    thumbnail: '🗳️',
    reframe_suggestions: [
      'by how old the idea is and where it first appeared',
      'by how easily the system can be corrupted from within',
      'by how much trust in other people the system requires to function',
    ],
    sort_options: [
      {
        label: 'By historical age',
        description: 'From the oldest known governance form to the most recently theorized.',
        entry_order: ['absolute-monarchy', 'direct-democracy', 'representative-republic', 'constitutional-monarchy', 'technocracy', 'democracy', 'consensus-governance', 'sociocracy', 'liquid-democracy'],
      },
      {
        label: 'By resistance to corruption',
        description: 'From systems most easily captured by bad actors to those most structurally resistant.',
        entry_order: ['absolute-monarchy', 'technocracy', 'constitutional-monarchy', 'representative-republic', 'democracy', 'direct-democracy', 'liquid-democracy', 'consensus-governance', 'sociocracy'],
      },
      {
        label: 'By global prevalence today',
        description: 'From rarest in current practice to most widely adopted worldwide.',
        entry_order: ['liquid-democracy', 'sociocracy', 'technocracy', 'consensus-governance', 'direct-democracy', 'absolute-monarchy', 'constitutional-monarchy', 'representative-republic', 'democracy'],
      },
    ],
    entries: [
      { id: 'absolute-monarchy', label: 'Absolute Monarchy', position: 1, is_anchor: false, search_term: 'absolute monarchy throne royal court', facts: null },
      { id: 'technocracy', label: 'Technocracy', position: 2, is_anchor: false, search_term: 'technocracy expert panel governance', facts: null },
      { id: 'representative-republic', label: 'Representative Republic', position: 3, is_anchor: false, search_term: 'parliament legislative assembly hall', facts: null },
      { id: 'constitutional-monarchy', label: 'Constitutional Monarchy', position: 4, is_anchor: false, search_term: 'constitutional monarchy parliament crown', facts: null },
      { id: 'democracy', label: 'Democracy', position: 5, is_anchor: true, search_term: 'voting booth election ballot', facts: "Democracy demands more from the people inside it than almost any other system — it only functions if enough individuals show up, form an opinion, and trust that everyone else's opinion carries equal weight." },
      { id: 'direct-democracy', label: 'Direct Democracy', position: 6, is_anchor: false, search_term: 'town hall meeting public assembly vote', facts: null },
      { id: 'liquid-democracy', label: 'Liquid Democracy', position: 7, is_anchor: false, search_term: 'liquid democracy delegate vote network diagram', facts: null },
      { id: 'consensus-governance', label: 'Consensus Governance', position: 8, is_anchor: false, search_term: 'consensus circle indigenous council meeting', facts: null },
      { id: 'sociocracy', label: 'Sociocracy', position: 9, is_anchor: false, search_term: 'sociocracy consent decision circle organization', facts: null },
    ],
  },

  'coffee': {
    system: 'Coffee brewing methods',
    axis: 'time and control required',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '☕',
    reframe_suggestions: [
      'by the temperature and pressure involved',
      'by how forgiving they are to beginner mistakes',
      'by their cultural origin and ritual significance',
    ],
    sort_options: [
      {
        label: 'By brew time',
        description: 'From fastest pull to slowest extraction.',
        entry_order: ['espresso', 'moka-pot', 'pour-over', 'aeropress', 'coffee', 'french-press', 'cold-brew', 'turkish-coffee'],
      },
      {
        label: 'By equipment cost',
        description: 'From cheapest entry point to most expensive setup.',
        entry_order: ['cowboy-coffee', 'pour-over', 'coffee', 'french-press', 'aeropress', 'moka-pot', 'cold-brew', 'espresso'],
      },
      {
        label: 'By historical development',
        description: 'From oldest brewing tradition to most recently innovated.',
        entry_order: ['cowboy-coffee', 'turkish-coffee', 'french-press', 'moka-pot', 'coffee', 'pour-over', 'espresso', 'aeropress', 'cold-brew'],
      },
    ],
    entries: [
      { id: 'cowboy-coffee', label: 'Cowboy Coffee', position: 1, is_anchor: false, search_term: 'cowboy coffee campfire boiling pot', facts: null },
      { id: 'turkish-coffee', label: 'Turkish Coffee', position: 2, is_anchor: false, search_term: 'Turkish coffee cezve preparation', facts: null },
      { id: 'pour-over', label: 'Pour Over', position: 3, is_anchor: false, search_term: 'pour over coffee dripper Hario', facts: null },
      { id: 'coffee', label: 'Drip Coffee Machine', position: 4, is_anchor: true, search_term: 'automatic coffee maker kitchen appliance', facts: "The automatic drip coffee maker hit a sweet spot in the 1970s — easy enough for anyone to operate, fast enough for mornings, and consistent enough that millions of people still use the same basic machine design today." },
      { id: 'french-press', label: 'French Press', position: 5, is_anchor: false, search_term: 'French press pot coffee immersion', facts: null },
      { id: 'aeropress', label: 'AeroPress', position: 6, is_anchor: false, search_term: 'AeroPress portable coffee maker camping', facts: null },
      { id: 'moka-pot', label: 'Moka Pot', position: 7, is_anchor: false, search_term: 'Moka pot stovetop espresso maker', facts: null },
      { id: 'espresso', label: 'Espresso Machine', position: 8, is_anchor: false, search_term: 'espresso machine pressure gauge portafilter', facts: null },
      { id: 'cold-brew', label: 'Cold Brew', position: 9, is_anchor: false, search_term: 'cold brew coffee jar overnight steep', facts: null },
    ],
  },

  'rock': {
    system: 'Music genres',
    axis: 'lyrical and emotional intensity',
    anchor_position: 5,
    is_extreme: false,
    thumbnail: '🎸',
    reframe_suggestions: [
      'by when each style first emerged',
      'by the decibel level at a typical performance',
      'by how much improvisation versus composition is expected',
    ],
    sort_options: [
      {
        label: 'By era of emergence',
        description: 'From 1950s foundations to modern subgenres.',
        entry_order: ['blues', 'rock', 'soul', 'punk', 'funk', 'heavy-metal', 'hip-hop', 'electronic', 'indie-rock'],
      },
      {
        label: 'By typical tempo',
        description: 'From slowest to fastest beats per minute.',
        entry_order: ['blues', 'soul', 'funk', 'rock', 'indie-rock', 'punk', 'heavy-metal', 'electronic', 'hip-hop'],
      },
      {
        label: 'By acoustic vs electronic',
        description: 'From purely acoustic traditions to electronic-dependent styles.',
        entry_order: ['blues', 'soul', 'rock', 'funk', 'indie-rock', 'punk', 'heavy-metal', 'hip-hop', 'electronic'],
      },
    ],
    entries: [
      { id: 'blues', label: 'Blues', position: 1, is_anchor: false, search_term: 'blues music guitarist performance', facts: null },
      { id: 'soul', label: 'Soul', position: 2, is_anchor: false, search_term: 'soul music singer vocal performance', facts: null },
      { id: 'funk', label: 'Funk', position: 3, is_anchor: false, search_term: 'funk music bass guitar groove', facts: null },
      { id: 'rock', label: 'Rock', position: 4, is_anchor: false, search_term: 'rock band concert stage guitar', facts: null },
      { id: 'rock', label: 'Classic Rock', position: 5, is_anchor: true, search_term: 'classic rock album cover vinyl', facts: "Rock carved out the middle ground between blues and pop — loud enough to feel dangerous, melodic enough to be accessible, and just rebellious enough that every generation thinks it invented something entirely new." },
      { id: 'indie-rock', label: 'Indie Rock', position: 6, is_anchor: false, search_term: 'indie rock band small venue performance', facts: null },
      { id: 'punk', label: 'Punk', position: 7, is_anchor: false, search_term: 'punk rock concert energy three chord', facts: null },
      { id: 'heavy-metal', label: 'Heavy Metal', position: 8, is_anchor: false, search_term: 'heavy metal guitarist distortion solo', facts: null },
      { id: 'electronic', label: 'Electronic', position: 9, is_anchor: false, search_term: 'electronic music synthesizer DJ equipment', facts: null },
      { id: 'hip-hop', label: 'Hip Hop', position: 10, is_anchor: false, search_term: 'hip hop rap artist microphone performance', facts: null },
    ],
  },

  'steel': {
    system: 'Building materials',
    axis: 'cost and workability',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '🏗️',
    reframe_suggestions: [
      'by environmental impact and recyclability',
      'by how long the material lasts before degradation',
      'by how flexible the design possibilities are',
    ],
    sort_options: [
      {
        label: 'By material age',
        description: 'From ancient materials to modern composites.',
        entry_order: ['mud-brick', 'wood', 'stone', 'steel', 'concrete', 'aluminum', 'glass', 'composite', 'carbon-fiber'],
      },
      {
        label: 'By tensile strength',
        description: 'From weakest to strongest materials.',
        entry_order: ['mud-brick', 'wood', 'stone', 'concrete', 'aluminum', 'steel', 'carbon-fiber', 'composite', 'graphene'],
      },
      {
        label: 'By thermal insulation',
        description: 'From best insulators to best conductors.',
        entry_order: ['wood', 'composite', 'concrete', 'stone', 'mud-brick', 'glass', 'aluminum', 'steel', 'carbon-fiber'],
      },
    ],
    entries: [
      { id: 'mud-brick', label: 'Mud Brick', position: 1, is_anchor: false, search_term: 'mud brick adobe wall construction', facts: null },
      { id: 'wood', label: 'Wood', position: 2, is_anchor: false, search_term: 'wood timber lumber construction frame', facts: null },
      { id: 'stone', label: 'Stone', position: 3, is_anchor: false, search_term: 'stone masonry building blocks', facts: null },
      { id: 'steel', label: 'Steel', position: 4, is_anchor: true, search_term: 'steel beam construction building frame', facts: "Steel enabled the skyscraper — a material strong enough to support its own weight indefinitely while remaining workable enough to reshape with fire and force, turning architecture from load-bearing walls into an open frame." },
      { id: 'concrete', label: 'Concrete', position: 5, is_anchor: false, search_term: 'concrete building material modern construction', facts: null },
      { id: 'aluminum', label: 'Aluminum', position: 6, is_anchor: false, search_term: 'aluminum frame facade modern building', facts: null },
      { id: 'glass', label: 'Glass', position: 7, is_anchor: false, search_term: 'glass window skyscraper facade', facts: null },
      { id: 'composite', label: 'Composite', position: 8, is_anchor: false, search_term: 'composite material fiber reinforced polymer', facts: null },
      { id: 'carbon-fiber', label: 'Carbon Fiber', position: 9, is_anchor: false, search_term: 'carbon fiber reinforced polymer aerospace', facts: null },
    ],
  },

  'oak': {
    system: 'Tree types',
    axis: 'climate and growth rate',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '🌳',
    reframe_suggestions: [
      'by how old individual trees can grow',
      'by their usefulness to wildlife and insects',
      'by their role in human culture and symbolism',
    ],
    sort_options: [
      {
        label: 'By lifespan',
        description: 'From shortest-lived to longest-lived species.',
        entry_order: ['birch', 'pine', 'oak', 'cedar', 'spruce', 'elm', 'sequoia', 'bristlecone-pine'],
      },
      {
        label: 'By growth speed',
        description: 'From fastest to slowest maturation.',
        entry_order: ['birch', 'pine', 'spruce', 'elm', 'oak', 'cedar', 'cedar', 'sequoia', 'bristlecone-pine'],
      },
      {
        label: 'By wood hardness',
        description: 'From softest to hardest timber.',
        entry_order: ['spruce', 'pine', 'birch', 'oak', 'elm', 'cedar', 'sequoia', 'bristlecone-pine'],
      },
    ],
    entries: [
      { id: 'birch', label: 'Birch', position: 1, is_anchor: false, search_term: 'birch tree white bark forest', facts: null },
      { id: 'pine', label: 'Pine', position: 2, is_anchor: false, search_term: 'pine tree conifer evergreen', facts: null },
      { id: 'spruce', label: 'Spruce', position: 3, is_anchor: false, search_term: 'spruce tree forest coniferous', facts: null },
      { id: 'oak', label: 'Oak', position: 4, is_anchor: true, search_term: 'oak tree leaf acorn wood', facts: "Oaks are the definition of patience — they take decades to mature but live for centuries, producing acorns that feed wildlife while their timber grows stronger every year of waiting." },
      { id: 'elm', label: 'Elm', position: 5, is_anchor: false, search_term: 'elm tree cathedral street lining', facts: null },
      { id: 'cedar', label: 'Cedar', position: 6, is_anchor: false, search_term: 'cedar wood fragrant durable', facts: null },
      { id: 'sequoia', label: 'Sequoia', position: 7, is_anchor: false, search_term: 'giant sequoia tallest tree forest', facts: null },
      { id: 'bristlecone-pine', label: 'Bristlecone Pine', position: 8, is_anchor: false, search_term: 'bristlecone pine oldest tree ancient', facts: null },
    ],
  },

  'chess': {
    system: 'Strategic board games',
    axis: 'learning curve and game depth',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '♟️',
    reframe_suggestions: [
      'by luck versus skill balance',
      'by play time and commitment required',
      'by cultural origin and historical significance',
    ],
    sort_options: [
      {
        label: 'By ease for beginners',
        description: 'From simplest rules to most complex mastery requirements.',
        entry_order: ['checkers', 'chess', 'go', 'shogi', 'xiangqi'],
      },
      {
        label: 'By game duration',
        description: 'From fastest typical games to longest matches.',
        entry_order: ['checkers', 'chess', 'shogi', 'xiangqi', 'go'],
      },
      {
        label: 'By cultural reach',
        description: 'From most to least globally recognized.',
        entry_order: ['chess', 'go', 'checkers', 'xiangqi', 'shogi'],
      },
    ],
    entries: [
      { id: 'checkers', label: 'Checkers', position: 1, is_anchor: false, search_term: 'checkers game board red black pieces', facts: null },
      { id: 'chess', label: 'Chess', position: 2, is_anchor: false, search_term: 'chess board white black pieces king queen', facts: null },
      { id: 'chess-anchor', label: 'Chess', position: 3, is_anchor: true, search_term: 'chess board tournament play', facts: "Chess condensed infinite complexity into a 64-square board where every piece follows an absolute rule, yet billions of games later still generates positions no computer needs to have seen before." },
      { id: 'go', label: 'Go', position: 4, is_anchor: false, search_term: 'Go game board stones Asian', facts: null },
      { id: 'xiangqi', label: 'Xiangqi', position: 5, is_anchor: false, search_term: 'Xiangqi Chinese chess board pieces', facts: null },
      { id: 'shogi', label: 'Shogi', position: 6, is_anchor: false, search_term: 'Shogi Japanese chess board pieces', facts: null },
    ],
  },

  'python': {
    system: 'Programming languages',
    axis: 'syntax simplicity versus performance',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '💻',
    reframe_suggestions: [
      'by when each language was created',
      'by the community size and available libraries',
      'by performance in machine learning applications',
    ],
    sort_options: [
      {
        label: 'By execution speed',
        description: 'From slowest interpreted to fastest compiled languages.',
        entry_order: ['python', 'javascript', 'java', 'go', 'cpp', 'rust', 'assembly'],
      },
      {
        label: 'By learning difficulty',
        description: 'From easiest for beginners to most complex syntax.',
        entry_order: ['python', 'javascript', 'java', 'go', 'cpp', 'rust', 'assembly'],
      },
      {
        label: 'By year of creation',
        description: 'From oldest to newest language designs.',
        entry_order: ['assembly', 'cpp', 'java', 'python', 'javascript', 'go', 'rust'],
      },
    ],
    entries: [
      { id: 'assembly', label: 'Assembly', position: 1, is_anchor: false, search_term: 'assembly language code CPU registers', facts: null },
      { id: 'cpp', label: 'C++', position: 2, is_anchor: false, search_term: 'C++ programming code template', facts: null },
      { id: 'java', label: 'Java', position: 3, is_anchor: false, search_term: 'Java programming class hierarchy', facts: null },
      { id: 'python', label: 'Python', position: 4, is_anchor: true, search_term: 'Python programming code script', facts: "Python succeeded by reversing the compiler's priorities — instead of making machines happy first and humans second, Python made the code readable and the logic transparent, which turned out to matter more than raw speed." },
      { id: 'go', label: 'Go', position: 5, is_anchor: false, search_term: 'Go programming language code', facts: null },
      { id: 'rust', label: 'Rust', position: 6, is_anchor: false, search_term: 'Rust programming safety memory', facts: null },
      { id: 'javascript', label: 'JavaScript', position: 7, is_anchor: false, search_term: 'JavaScript web browser code', facts: null },
    ],
  },

  'marble': {
    system: 'Architectural design periods',
    axis: 'structural complexity and ornamentation',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '🏛️',
    reframe_suggestions: [
      'by cultural and geographic origin',
      'by the technology available during the period',
      'by how much they prioritize function over aesthetics',
    ],
    sort_options: [
      {
        label: 'By historical era',
        description: 'From ancient to contemporary designs.',
        entry_order: ['ancient-egyptian', 'classical-greek', 'roman', 'gothic', 'renaissance', 'baroque', 'neoclassical', 'modernism', 'brutalism', 'contemporary'],
      },
      {
        label: 'By degree of ornamentation',
        description: 'From minimal to maximally decorated.',
        entry_order: ['modernism', 'brutalism', 'ancient-egyptian', 'classical-greek', 'neoclassical', 'renaissance', 'roman', 'gothic', 'baroque', 'contemporary'],
      },
      {
        label: 'By building height focus',
        description: 'From single-story emphasis to vertical ambition.',
        entry_order: ['ancient-egyptian', 'roman', 'renaissance', 'classical-greek', 'neoclassical', 'gothic', 'baroque', 'brutalism', 'modernism', 'contemporary'],
      },
    ],
    entries: [
      { id: 'ancient-egyptian', label: 'Ancient Egyptian', position: 1, is_anchor: false, search_term: 'Egyptian pyramid temple ancient architecture', facts: null },
      { id: 'classical-greek', label: 'Classical Greek', position: 2, is_anchor: false, search_term: 'Greek temple column classical architecture', facts: null },
      { id: 'roman', label: 'Roman', position: 3, is_anchor: false, search_term: 'Roman architecture colosseum arch aqueduct', facts: null },
      { id: 'marble', label: 'Renaissance', position: 4, is_anchor: true, search_term: 'Renaissance marble building architecture', facts: "The Renaissance rediscovered that harmony of proportion and structural truth could be achieved through mathematics — buildings became proofs, and marble became the preferred medium for an argument." },
      { id: 'gothic', label: 'Gothic', position: 5, is_anchor: false, search_term: 'Gothic cathedral stone vault soaring', facts: null },
      { id: 'baroque', label: 'Baroque', position: 6, is_anchor: false, search_term: 'Baroque architecture ornate decoration', facts: null },
      { id: 'neoclassical', label: 'Neoclassical', position: 7, is_anchor: false, search_term: 'Neoclassical building columns portico', facts: null },
      { id: 'brutalism', label: 'Brutalism', position: 8, is_anchor: false, search_term: 'Brutalist concrete architecture massive', facts: null },
      { id: 'modernism', label: 'Modernism', position: 9, is_anchor: false, search_term: 'Modern architecture glass steel minimal', facts: null },
      { id: 'contemporary', label: 'Contemporary', position: 10, is_anchor: false, search_term: 'Contemporary architecture digital form', facts: null },
    ],
  },

  'cheddar': {
    system: 'Cheese varieties',
    axis: 'aging time and flavor intensity',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '🧀',
    reframe_suggestions: [
      'by their country of origin',
      'by how much skill is required to make them correctly',
      'by their melting properties and cooking uses',
    ],
    sort_options: [
      {
        label: 'By aging duration',
        description: 'From fresh cheeses to longest-aged varieties.',
        entry_order: ['fresh-mozzarella', 'ricotta', 'feta', 'cheddar', 'gruyere', 'parmigiano-reggiano', 'comté'],
      },
      {
        label: 'By flavor intensity',
        description: 'From mild to most pungent varieties.',
        entry_order: ['fresh-mozzarella', 'ricotta', 'cheddar', 'feta', 'gruyere', 'comté', 'parmigiano-reggiano'],
      },
      {
        label: 'By texture',
        description: 'From creamy to hardest and crumbliest.',
        entry_order: ['ricotta', 'fresh-mozzarella', 'feta', 'cheddar', 'gruyere', 'comté', 'parmigiano-reggiano'],
      },
    ],
    entries: [
      { id: 'fresh-mozzarella', label: 'Fresh Mozzarella', position: 1, is_anchor: false, search_term: 'fresh mozzarella white creamy', facts: null },
      { id: 'ricotta', label: 'Ricotta', position: 2, is_anchor: false, search_term: 'ricotta cheese white soft', facts: null },
      { id: 'feta', label: 'Feta', position: 3, is_anchor: false, search_term: 'feta cheese crumbled white salty', facts: null },
      { id: 'cheddar', label: 'Cheddar', position: 4, is_anchor: true, search_term: 'cheddar cheese orange block aged', facts: "Cheddar is the common language of cheese — familiar enough that grocery stores stock it worldwide, complex enough to reward seeking aged varieties, and versatile enough to work from melted on burgers to shaved over bread." },
      { id: 'gruyere', label: 'Gruyère', position: 5, is_anchor: false, search_term: 'Gruyere cheese Swiss holes nutty', facts: null },
      { id: 'comté', label: 'Comté', position: 6, is_anchor: false, search_term: 'Comté French alpine cheese aged', facts: null },
      { id: 'parmigiano-reggiano', label: 'Parmigiano-Reggiano', position: 7, is_anchor: false, search_term: 'Parmigiano Reggiano aged granular hard', facts: null },
    ],
  },

  'bicycle chain': {
    system: 'Transportation technology evolution',
    axis: 'energy efficiency and speed',
    anchor_position: 5,
    is_extreme: false,
    thumbnail: '🚁',
    reframe_suggestions: [
      'by environmental impact and sustainability',
      'by how accessible they are to average people',
      'by the infrastructure required to make them practical',
    ],
    sort_options: [
      {
        label: 'By historical emergence',
        description: 'From oldest known to most recent innovations.',
        entry_order: ['walking', 'horse', 'bicycle', 'train', 'automobile', 'airplane', 'electric-vehicle', 'hyperloop'],
      },
      {
        label: 'By speed achieved',
        description: 'From slowest to fastest practical travel.',
        entry_order: ['walking', 'horse', 'bicycle', 'train', 'automobile', 'airplane', 'hyperloop', 'rocket'],
      },
      {
        label: 'By global adoption',
        description: 'From most to least people using regularly.',
        entry_order: ['walking', 'bicycle', 'horse', 'automobile', 'train', 'airplane', 'electric-vehicle', 'hyperloop'],
      },
    ],
    entries: [
      { id: 'walking', label: 'Walking', position: 1, is_anchor: false, search_term: 'person walking city street', facts: null },
      { id: 'horse', label: 'Horse', position: 2, is_anchor: false, search_term: 'horse riding saddle countryside', facts: null },
      { id: 'bicycle', label: 'Bicycle', position: 3, is_anchor: false, search_term: 'bicycle rider path commuting', facts: null },
      { id: 'train', label: 'Train', position: 4, is_anchor: false, search_term: 'train locomotive railway track', facts: null },
      { id: 'bicycle-chain', label: 'Automobile', position: 5, is_anchor: true, search_term: 'automobile car driving road', facts: "The automobile democratized speed — suddenly any person with a modest amount of money could move faster than horses ever could, which remade entire economies and geographies within a single generation." },
      { id: 'electric-vehicle', label: 'Electric Vehicle', position: 6, is_anchor: false, search_term: 'electric car charging modern', facts: null },
      { id: 'airplane', label: 'Airplane', position: 7, is_anchor: false, search_term: 'airplane aircraft flying sky', facts: null },
      { id: 'hyperloop', label: 'Hyperloop', position: 8, is_anchor: false, search_term: 'hyperloop tube transport concept', facts: null },
      { id: 'rocket', label: 'Rocket', position: 9, is_anchor: false, search_term: 'rocket spacecraft launch space', facts: null },
    ],
  },

  'mystery': {
    system: 'Book and story genres',
    axis: 'narrative closure and plot predictability',
    anchor_position: 5,
    is_extreme: false,
    thumbnail: '📚',
    reframe_suggestions: [
      'by the emotional tone from beginning to end',
      'by how much the reader must work to understand the world',
      'by historical literary tradition and origin',
    ],
    sort_options: [
      {
        label: 'By reader engagement style',
        description: 'From escapist comfort to intense psychological challenge.',
        entry_order: ['romance', 'adventure', 'mystery', 'science-fiction', 'fantasy', 'literary-fiction', 'experimental'],
      },
      {
        label: 'By plot predictability',
        description: 'From most conventional to most subversive.',
        entry_order: ['romance', 'adventure', 'fantasy', 'science-fiction', 'mystery', 'literary-fiction', 'experimental'],
      },
      {
        label: 'By worldbuilding required',
        description: 'From familiar present-day settings to entirely invented worlds.',
        entry_order: ['romance', 'literary-fiction', 'mystery', 'adventure', 'science-fiction', 'experimental', 'fantasy'],
      },
    ],
    entries: [
      { id: 'romance', label: 'Romance', position: 1, is_anchor: false, search_term: 'romance novel book cover hearts', facts: null },
      { id: 'adventure', label: 'Adventure', position: 2, is_anchor: false, search_term: 'adventure book treasure map exploration', facts: null },
      { id: 'fantasy', label: 'Fantasy', position: 3, is_anchor: false, search_term: 'fantasy book magic sword castle', facts: null },
      { id: 'mystery', label: 'Mystery', position: 4, is_anchor: false, search_term: 'mystery book detective clues investigation', facts: null },
      { id: 'mystery-anchor', label: 'Mystery', position: 5, is_anchor: true, search_term: 'mystery detective novel bookshelf', facts: "Mystery novels do something almost magical — they make readers participate in the plot by withholding information, so by the final page the reader has walked the same path the detective walked, and surprise feels like discovery." },
      { id: 'science-fiction', label: 'Science Fiction', position: 6, is_anchor: false, search_term: 'science fiction book spaceship future', facts: null },
      { id: 'literary-fiction', label: 'Literary Fiction', position: 7, is_anchor: false, search_term: 'literary fiction novel character study', facts: null },
      { id: 'experimental', label: 'Experimental', position: 8, is_anchor: false, search_term: 'experimental literature unconventional narrative', facts: null },
    ],
  },
}

// output_config is a newer Anthropic API feature (structured JSON output)
// not yet reflected in SDK TypeScript types; extra fields are forwarded to the API.
type MessageParams = Anthropic.MessageCreateParamsNonStreaming & {
  output_config?: { format: { type: 'json_schema'; schema: object } }
}

const client = new Anthropic()

// Internal implementation. Expects normalized inputs (lowercase, trimmed).
// framing = '' means no framing; treated identically to undefined.
// Wrapped in unstable_cache below — body only runs on cache miss.
async function generateSpectrumImpl(concept: string, framing: string): Promise<SpectrumResponse> {
  console.log(`[A2] generating spectrum: "${concept}"${framing ? ` (framing: "${framing}")` : ''}`)

  if (process.env.USE_LIVE_API !== 'true') {
    const mock = MOCK_RESPONSES[concept]
    if (!mock) {
      throw new Error(
        `No mock response for concept: "${concept}" — add to MOCK_RESPONSES or set USE_LIVE_API=true`,
      )
    }
    return mock
  }

  const userContent = framing
    ? `Concept: ${concept}\nFraming: ${framing}`
    : `Concept: ${concept}`

  const params: MessageParams = {
    model: MODEL,
    max_tokens: MAX_TOKENS_SPECTRUM,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        // Sonnet activates prompt caching at ≥1024 tokens; A2 system prompt exceeds that threshold.
        cache_control: { type: 'ephemeral' },
      },
    ],
    output_config: {
      format: { type: 'json_schema', schema: RESPONSE_SCHEMA },
    },
    messages: [{ role: 'user', content: userContent }],
  }

  const message = (await client.messages.create(
    params as Parameters<typeof client.messages.create>[0],
  )) as Anthropic.Message

  const textBlock = message.content.find((b) => b.type === 'text')
  if (!textBlock || textBlock.type !== 'text') throw new Error('No text block in response')

  const parsed: unknown = JSON.parse(textBlock.text)
  return SpectrumResponseSchema.parse(parsed)
}

// Next.js Data Cache wrapper. Cache key = ['spectrum'] + (concept, framing) args.
// Caches indefinitely until deployment or manual revalidation.
// In dev mode, cache persists for the lifetime of the dev server.
export const generateSpectrum = unstable_cache(
  generateSpectrumImpl,
  ['spectrum'],
  { revalidate: false },
)
