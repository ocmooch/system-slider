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
      { id: 'kick-scooter', label: 'Kick Scooter', position: 1, is_anchor: false, search_term: 'kick scooter sidewalk', facts: "Kick scooters require minimal mechanical complexity — just a platform, wheels, and steering — making them nearly as simple as walking but slightly faster." },
      { id: 'skateboard', label: 'Skateboard', position: 2, is_anchor: false, search_term: 'skateboard deck wheels', facts: "Skateboards add only wheels and a pivoting axle system, requiring the rider's body mechanics and weight shift to control direction rather than a dedicated steering mechanism." },
      { id: 'unicycle', label: 'Unicycle', position: 3, is_anchor: false, search_term: 'unicycle rider circus', facts: "Unicycles eliminate complexity in suspension and drivetrain but demand extraordinary balance and muscular control from the rider to stay upright." },
      { id: 'bicycle', label: 'Bicycle', position: 4, is_anchor: true, search_term: 'classic bicycle side view', facts: "The bicycle converts roughly 99% of the rider's energy into forward motion — making it one of the most mechanically efficient machines ever built, and a quiet benchmark against which every other human-powered vehicle is measured." },
      { id: 'recumbent-bike', label: 'Recumbent Bike', position: 5, is_anchor: false, search_term: 'recumbent bicycle rider low profile', facts: "Recumbent bikes add ergonomic complexity with a seat, backrest, and revised chain routing, but distribute force more comfortably across the rider's body than upright designs." },
      { id: 'velomobile', label: 'Velomobile', position: 6, is_anchor: false, search_term: 'velomobile enclosed human powered vehicle', facts: "Velomobiles wrap a bicycle frame in an aerodynamic shell with suspension, steering geometry, and integrated mechanical systems that approach small car complexity." },
      { id: 'human-powered-aircraft', label: 'Human-Powered Aircraft', position: 7, is_anchor: false, search_term: 'Gossamer Condor human powered plane', facts: "Human-powered aircraft achieve the highest mechanical complexity by integrating lightweight frames, variable-pitch propellers, and aerodynamic engineering that requires precise energy management to stay aloft." },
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
      { id: 'proton', label: 'Proton', position: 1, is_anchor: false, search_term: 'proton particle physics diagram', facts: "A proton is roughly 10^-15 meters across — so small that if a hydrogen atom were the size of a football stadium, the proton inside would still be invisible to the naked eye." },
      { id: 'atom', label: 'Atom', position: 2, is_anchor: false, search_term: 'atom model illustration', facts: "An atom spans about 10^-10 meters and is mostly empty space — if blown up to human scale, the nucleus would be a marble in a vast stadium with electrons as clouds near the edges." },
      { id: 'human-cell', label: 'Human Cell', position: 3, is_anchor: false, search_term: 'human cell microscope biology', facts: "A typical human cell is about 10 micrometers across and contains roughly 100 trillion atoms arranged in precisely orchestrated structures that sustain life." },
      { id: 'human-body', label: 'Human Body', position: 4, is_anchor: false, search_term: 'human body anatomy illustration', facts: "The human body spans roughly 2 meters and contains 37 trillion cells coordinating through chemical signals, electrical impulses, and mechanical forces." },
      { id: 'mount-everest', label: 'Mount Everest', position: 5, is_anchor: false, search_term: 'Mount Everest aerial view Himalayas', facts: "Mount Everest rises 8.8 kilometers above sea level, formed by tectonic collision that continues to push it upward at a few millimeters per year." },
      { id: 'earth', label: 'Earth', position: 6, is_anchor: false, search_term: 'Earth from space blue marble', facts: "Earth spans roughly 12,700 kilometers in diameter and contains all known life, protected by an atmosphere that took billions of years to accumulate." },
      { id: 'solar-system', label: 'Solar System', position: 7, is_anchor: false, search_term: 'solar system diagram planets sun', facts: "The solar system stretches roughly 100 billion kilometers across, bound together by the Sun's gravity — a region so vast that light from the Sun takes 8.3 minutes just to reach Earth." },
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
      { id: 'absolute-monarchy', label: 'Absolute Monarchy', position: 1, is_anchor: false, search_term: 'absolute monarchy throne royal court', facts: "Absolute monarchy demands virtually nothing from ordinary people — they obey the monarch's will with no voice in decisions, making it the system with minimal participation required." },
      { id: 'technocracy', label: 'Technocracy', position: 2, is_anchor: false, search_term: 'technocracy expert panel governance', facts: "Technocracy delegates power to experts and specialists who make decisions based on technical knowledge, excluding the general population from meaningful participation." },
      { id: 'representative-republic', label: 'Representative Republic', position: 3, is_anchor: false, search_term: 'parliament legislative assembly hall', facts: "Representative republics delegate decisions to elected officials, requiring citizens only to show up for elections and trust that their representatives act in their interest." },
      { id: 'constitutional-monarchy', label: 'Constitutional Monarchy', position: 4, is_anchor: false, search_term: 'constitutional monarchy parliament crown', facts: "Constitutional monarchies balance monarchy with democratic structures, requiring citizens to participate in parliamentary elections while a hereditary figure serves as figurehead." },
      { id: 'democracy', label: 'Democracy', position: 5, is_anchor: true, search_term: 'voting booth election ballot', facts: "Democracy demands more from the people inside it than almost any other system — it only functions if enough individuals show up, form an opinion, and trust that everyone else's opinion carries equal weight." },
      { id: 'direct-democracy', label: 'Direct Democracy', position: 6, is_anchor: false, search_term: 'town hall meeting public assembly vote', facts: "Direct democracy requires constant participation from all citizens on every decision, placing the highest burden on individuals to stay informed and engaged." },
      { id: 'liquid-democracy', label: 'Liquid Democracy', position: 7, is_anchor: false, search_term: 'liquid democracy delegate vote network diagram', facts: "Liquid democracy lets citizens either vote directly on issues or delegate their vote to trusted representatives on a per-issue basis, demanding either constant engagement or careful delegation choices." },
      { id: 'consensus-governance', label: 'Consensus Governance', position: 8, is_anchor: false, search_term: 'consensus circle indigenous council meeting', facts: "Consensus governance requires all parties to agree before any decision is made, demanding the highest level of participation, dialogue, and willingness to find common ground." },
      { id: 'sociocracy', label: 'Sociocracy', position: 9, is_anchor: false, search_term: 'sociocracy consent decision circle organization', facts: "Sociocracy uses nested circles of consent-based decision-making, requiring participants to actively voice concerns and engage in a structured consensus process that demands significant involvement." },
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
      { id: 'cowboy-coffee', label: 'Cowboy Coffee', position: 1, is_anchor: false, search_term: 'cowboy coffee campfire boiling pot', facts: "Cowboy coffee demands almost no control — boil water, add grounds, wait — but requires patience and tolerance for grit settling at the bottom." },
      { id: 'turkish-coffee', label: 'Turkish Coffee', position: 2, is_anchor: false, search_term: 'Turkish coffee cezve preparation', facts: "Turkish coffee requires precise control of a small brass cezve and multiple heating cycles to build the foam, rewarding careful attention with rich, concentrated flavor." },
      { id: 'pour-over', label: 'Pour Over', position: 3, is_anchor: false, search_term: 'pour over coffee dripper Hario', facts: "Pour-over coffee demands active attention and technique — water temperature, pour speed, and timing all affect extraction — but gives direct control over the final result." },
      { id: 'coffee', label: 'Drip Coffee Machine', position: 4, is_anchor: true, search_term: 'automatic coffee maker kitchen appliance', facts: "The automatic drip coffee maker hit a sweet spot in the 1970s — easy enough for anyone to operate, fast enough for mornings, and consistent enough that millions of people still use the same basic machine design today." },
      { id: 'french-press', label: 'French Press', position: 5, is_anchor: false, search_term: 'French press pot coffee immersion', facts: "French press brewing requires a simple wait followed by plunging, offering moderate control over extraction time with minimal equipment but needing discipline to time correctly." },
      { id: 'aeropress', label: 'AeroPress', position: 6, is_anchor: false, search_term: 'AeroPress portable coffee maker camping', facts: "AeroPress brewing demands more technique than a press but less than pour-over — controlling pressure, timing, and water temperature to extract quickly and cleanly." },
      { id: 'moka-pot', label: 'Moka Pot', position: 7, is_anchor: false, search_term: 'Moka pot stovetop espresso maker', facts: "Moka pots require heat management and pressure awareness as water vapor forces extraction through grounds, demanding attention to timing to avoid burning or under-extraction." },
      { id: 'espresso', label: 'Espresso Machine', position: 8, is_anchor: false, search_term: 'espresso machine pressure gauge portafilter', facts: "Espresso machines demand exacting control — water temperature, pressure, grind consistency, and tamping force all matter — but deliver rich intensity when dialed in correctly." },
      { id: 'cold-brew', label: 'Cold Brew', position: 9, is_anchor: false, search_term: 'cold brew coffee jar overnight steep', facts: "Cold brew requires the least active control but the most patience — simply steep grounds in water overnight — yet produces smooth, less acidic coffee that stores for weeks." },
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
        entry_order: ['blues', 'soul', 'punk', 'funk', 'heavy-metal', 'hip-hop', 'electronic', 'indie-rock', 'classic-rock'],
      },
      {
        label: 'By typical tempo',
        description: 'From slowest to fastest beats per minute.',
        entry_order: ['blues', 'soul', 'funk', 'rock-style', 'indie-rock', 'punk', 'heavy-metal', 'electronic', 'hip-hop'],
      },
      {
        label: 'By acoustic vs electronic',
        description: 'From purely acoustic traditions to electronic-dependent styles.',
        entry_order: ['blues', 'soul', 'rock-style', 'funk', 'indie-rock', 'punk', 'heavy-metal', 'hip-hop', 'electronic'],
      },
    ],
    entries: [
      { id: 'blues', label: 'Blues', position: 1, is_anchor: false, search_term: 'blues music guitarist performance', facts: "Blues emerged from American folk and African traditions as emotionally restrained storytelling — the lyrical weight carries the intensity, not volume or speed." },
      { id: 'soul', label: 'Soul', position: 2, is_anchor: false, search_term: 'soul music singer vocal performance', facts: "Soul music channels emotion through pure vocal expression and call-and-response, building intensity through feeling and connection rather than aggression." },
      { id: 'funk', label: 'Funk', position: 3, is_anchor: false, search_term: 'funk music bass guitar groove', facts: "Funk grounds emotion in rhythm and physical groove, using tight ensemble playing to create intensity that makes bodies move as much as hearts feel." },
      { id: 'rock-style', label: 'Rock', position: 4, is_anchor: false, search_term: 'rock band concert stage guitar', facts: "Rock balances melody with attitude — guitars can wail without apology, lyrics can be direct rather than poetic, and the emotion is worn openly on the surface." },
      { id: 'classic-rock', label: 'Classic Rock', position: 5, is_anchor: true, search_term: 'classic rock album cover vinyl', facts: "Rock carved out the middle ground between blues and pop — loud enough to feel dangerous, melodic enough to be accessible, and just rebellious enough that every generation thinks it invented something entirely new." },
      { id: 'indie-rock', label: 'Indie Rock', position: 6, is_anchor: false, search_term: 'indie rock band small venue performance', facts: "Indie rock channels emotional intensity through introspection and experimental approaches, often favoring vulnerability and creative risk-taking over stadium spectacle." },
      { id: 'punk', label: 'Punk', position: 7, is_anchor: false, search_term: 'punk rock concert energy three chord', facts: "Punk distills emotional chaos into raw aggression and three-chord simplicity, turning anger and alienation into pure kinetic intensity that rejects polish." },
      { id: 'heavy-metal', label: 'Heavy Metal', position: 8, is_anchor: false, search_term: 'heavy metal guitarist distortion solo', facts: "Heavy metal cranks intensity to maximum through distorted guitars, powerful vocals, and grandiose arrangements that celebrate excess and cathartic release." },
      { id: 'electronic', label: 'Electronic', position: 9, is_anchor: false, search_term: 'electronic music synthesizer DJ equipment', facts: "Electronic music builds intensity through texture and rhythm rather than traditional emotion, using layered sounds and hypnotic beats to create immersion." },
      { id: 'hip-hop', label: 'Hip Hop', position: 10, is_anchor: false, search_term: 'hip hop rap artist microphone performance', facts: "Hip-hop channels emotional intensity through lyrical wordplay, flow, and beat, combining poetic intensity with aggressive confidence and social commentary." },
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
        entry_order: ['mud-brick', 'wood', 'stone', 'concrete', 'aluminum', 'composite', 'steel', 'carbon-fiber'],
      },
      {
        label: 'By thermal insulation',
        description: 'From best insulators to best conductors.',
        entry_order: ['wood', 'composite', 'concrete', 'stone', 'mud-brick', 'glass', 'aluminum', 'steel', 'carbon-fiber'],
      },
    ],
    entries: [
      { id: 'mud-brick', label: 'Mud Brick', position: 1, is_anchor: false, search_term: 'mud brick adobe wall construction', facts: "Mud brick is the cheapest and most workable building material — easily shaped by hand when wet and extremely affordable — but vulnerable to erosion and weather." },
      { id: 'wood', label: 'Wood', position: 2, is_anchor: false, search_term: 'wood timber lumber construction frame', facts: "Wood is inexpensive and highly workable with simple hand tools, making it the preferred material for construction across centuries, though vulnerable to rot and fire." },
      { id: 'stone', label: 'Stone', position: 3, is_anchor: false, search_term: 'stone masonry building blocks', facts: "Stone is expensive to quarry and work but extremely durable once placed, requiring skilled labor to shape but offering centuries of structural integrity." },
      { id: 'steel', label: 'Steel', position: 4, is_anchor: true, search_term: 'steel beam construction building frame', facts: "Steel enabled the skyscraper — a material strong enough to support its own weight indefinitely while remaining workable enough to reshape with fire and force, turning architecture from load-bearing walls into an open frame." },
      { id: 'concrete', label: 'Concrete', position: 5, is_anchor: false, search_term: 'concrete building material modern construction', facts: "Concrete is moderately expensive but highly workable — poured into forms and cast to any shape — offering good durability and the flexibility to reinforce with steel." },
      { id: 'aluminum', label: 'Aluminum', position: 6, is_anchor: false, search_term: 'aluminum frame facade modern building', facts: "Aluminum is expensive but lightweight and corrosion-resistant, requiring specialized techniques to work but offering durability and low maintenance in exposed applications." },
      { id: 'glass', label: 'Glass', position: 7, is_anchor: false, search_term: 'glass window skyscraper facade', facts: "Glass is expensive and brittle, requiring careful handling and specialized installation, but its transparency and optical properties make it invaluable for modern facades." },
      { id: 'composite', label: 'Composite', position: 8, is_anchor: false, search_term: 'composite material fiber reinforced polymer', facts: "Composites are expensive and labor-intensive, requiring precise layering of fibers and resins, but offer exceptional strength-to-weight ratios for specialized applications." },
      { id: 'carbon-fiber', label: 'Carbon Fiber', position: 9, is_anchor: false, search_term: 'carbon fiber reinforced polymer aerospace', facts: "Carbon fiber is the most expensive and least workable building material, requiring extreme expertise and precision manufacturing, but delivers the highest performance-to-weight ratio." },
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
        entry_order: ['birch', 'pine', 'spruce', 'elm', 'oak', 'cedar', 'sequoia', 'bristlecone-pine'],
      },
      {
        label: 'By wood hardness',
        description: 'From softest to hardest timber.',
        entry_order: ['spruce', 'pine', 'birch', 'oak', 'elm', 'cedar', 'sequoia', 'bristlecone-pine'],
      },
    ],
    entries: [
      { id: 'birch', label: 'Birch', position: 1, is_anchor: false, search_term: 'birch tree white bark forest', facts: "Birch grows quickly in temperate climates and thrives in disturbed forests, maturing in just decades and pioneering recovery on damaged land." },
      { id: 'pine', label: 'Pine', position: 2, is_anchor: false, search_term: 'pine tree conifer evergreen', facts: "Pines are fast-growing conifers adapted to cool climates, reaching maturity in 40-60 years and tolerating poor soil and harsh conditions across northern regions." },
      { id: 'spruce', label: 'Spruce', position: 3, is_anchor: false, search_term: 'spruce tree forest coniferous', facts: "Spruces grow steadily in boreal forests, requiring cool climates and taking 50-100 years to mature, forming dense stands that dominate northern woodlands." },
      { id: 'oak', label: 'Oak', position: 4, is_anchor: true, search_term: 'oak tree leaf acorn wood', facts: "Oaks are the definition of patience — they take decades to mature but live for centuries, producing acorns that feed wildlife while their timber grows stronger every year of waiting." },
      { id: 'elm', label: 'Elm', position: 5, is_anchor: false, search_term: 'elm tree cathedral street lining', facts: "Elms are moderate growers that reach maturity in 50-80 years, historically favored for urban planting because they develop majestic forms and offer reliable longevity." },
      { id: 'cedar', label: 'Cedar', position: 6, is_anchor: false, search_term: 'cedar wood fragrant durable', facts: "Cedars grow slowly in cool, moist climates, taking 100+ years to mature, but produce aromatic, rot-resistant wood that improves with age." },
      { id: 'sequoia', label: 'Sequoia', position: 7, is_anchor: false, search_term: 'giant sequoia tallest tree forest', facts: "Giant sequoias are among Earth's slowest-growing trees, taking centuries to reach full size but living over 3,000 years and maintaining vitality across millennia." },
      { id: 'bristlecone-pine', label: 'Bristlecone Pine', position: 8, is_anchor: false, search_term: 'bristlecone pine oldest tree ancient', facts: "Bristlecone pines grow extraordinarily slowly in high-altitude deserts, some exceeding 5,000 years old — the oldest living organisms on Earth — barely budging year to year." },
    ],
  },

  'chess': {
    system: 'Strategic board games',
    axis: 'learning curve and game depth',
    anchor_position: 2,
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
      { id: 'checkers', label: 'Checkers', position: 1, is_anchor: false, search_term: 'checkers game board red black pieces', facts: "Checkers has simple rules learnable in minutes — pieces move one diagonal square and capture by jumping — making it accessible to children while still rewarding strategy." },
      { id: 'chess', label: 'Chess', position: 2, is_anchor: true, search_term: 'chess board tournament play', facts: "Chess condensed infinite complexity into a 64-square board where every piece follows an absolute rule, yet billions of games later still generates positions no computer needs to have seen before." },
      { id: 'go', label: 'Go', position: 3, is_anchor: false, search_term: 'Go game board stones Asian', facts: "Go has deceptively simple rules but staggering depth — players place stones on a 19x19 board, and the emergent complexity rivals chess while rewarding intuition over calculation." },
      { id: 'xiangqi', label: 'Xiangqi', position: 4, is_anchor: false, search_term: 'Xiangqi Chinese chess board pieces', facts: "Xiangqi combines chess familiarity with unique mechanics like the palace, the river, and pieces that change power across zones, offering surprising strategic depth." },
      { id: 'shogi', label: 'Shogi', position: 5, is_anchor: false, search_term: 'Shogi Japanese chess board pieces', facts: "Shogi surpasses chess and go in depth through captured pieces re-entering play, creating tactical density and strategic richness that rewards years of dedicated study." },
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
      { id: 'assembly', label: 'Assembly', position: 1, is_anchor: false, search_term: 'assembly language code CPU registers', facts: "Assembly maps directly to CPU instructions with minimal abstraction, giving absolute control and maximum performance but requiring low-level thinking and tedious verbosity." },
      { id: 'cpp', label: 'C++', position: 2, is_anchor: false, search_term: 'C++ programming code template', facts: "C++ adds abstraction and objects to C while maintaining raw performance and memory control, making it powerful but complex with steep learning curves and error-prone manual management." },
      { id: 'java', label: 'Java', position: 3, is_anchor: false, search_term: 'Java programming class hierarchy', facts: "Java enforces object-oriented structure and manages memory automatically, trading some performance for safety and portability across platforms through the JVM." },
      { id: 'python', label: 'Python', position: 4, is_anchor: true, search_term: 'Python programming code script', facts: "Python succeeded by reversing the compiler's priorities — instead of making machines happy first and humans second, Python made the code readable and the logic transparent, which turned out to matter more than raw speed." },
      { id: 'go', label: 'Go', position: 5, is_anchor: false, search_term: 'Go programming language code', facts: "Go strips away complexity in favor of simplicity and concurrency — its syntax is clean and opinionated, making code quick to write and easy to understand." },
      { id: 'rust', label: 'Rust', position: 6, is_anchor: false, search_term: 'Rust programming safety memory', facts: "Rust achieves C++ performance while eliminating entire classes of bugs through compile-time checking of memory safety, trading strict rules for guarantee of soundness." },
      { id: 'javascript', label: 'JavaScript', position: 7, is_anchor: false, search_term: 'JavaScript web browser code', facts: "JavaScript prioritizes flexibility and dynamic behavior over type safety, forgiving syntax enables quick prototyping and makes it instantly familiar to web developers everywhere." },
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
      { id: 'ancient-egyptian', label: 'Ancient Egyptian', position: 1, is_anchor: false, search_term: 'Egyptian pyramid temple ancient architecture', facts: "Ancient Egyptian architecture emphasizes massive stone structures with minimal ornamentation — geometry and permanence matter more than decoration." },
      { id: 'classical-greek', label: 'Classical Greek', position: 2, is_anchor: false, search_term: 'Greek temple column classical architecture', facts: "Classical Greek design refined structural form into mathematical beauty — columns, proportions, and sculpted ornament work together to create harmonic wholes." },
      { id: 'roman', label: 'Roman', position: 3, is_anchor: false, search_term: 'Roman architecture colosseum arch aqueduct', facts: "Roman architecture pioneered structural innovation with arches and concrete, combining practical engineering with decorative elements that celebrate power and permanence." },
      { id: 'marble', label: 'Renaissance', position: 4, is_anchor: true, search_term: 'Renaissance marble building architecture', facts: "The Renaissance rediscovered that harmony of proportion and structural truth could be achieved through mathematics — buildings became proofs, and marble became the preferred medium for an argument." },
      { id: 'gothic', label: 'Gothic', position: 5, is_anchor: false, search_term: 'Gothic cathedral stone vault soaring', facts: "Gothic architecture abandons massive simplicity for soaring complexity — pointed arches, ribbed vaults, and flying buttresses create intricate structures that seem to defy gravity." },
      { id: 'baroque', label: 'Baroque', position: 6, is_anchor: false, search_term: 'Baroque architecture ornate decoration', facts: "Baroque maximizes ornament and drama — curves, gold, sculpture, and illusionistic painting cover every surface, overwhelming the viewer with sensory intensity." },
      { id: 'neoclassical', label: 'Neoclassical', position: 7, is_anchor: false, search_term: 'Neoclassical building columns portico', facts: "Neoclassicism returns to Greek and Roman restraint, favoring columns, symmetry, and mathematical proportion over baroque exuberance and excessive detail." },
      { id: 'brutalism', label: 'Brutalism', position: 8, is_anchor: false, search_term: 'Brutalist concrete architecture massive', facts: "Brutalism celebrates raw concrete and massive forms, rejecting ornament entirely in favor of bold structural expression and material honesty." },
      { id: 'modernism', label: 'Modernism', position: 9, is_anchor: false, search_term: 'Modern architecture glass steel minimal', facts: "Modernism strips architecture to essentials — clean lines, minimal ornamentation, and transparency through glass and steel represent function preceding form." },
      { id: 'contemporary', label: 'Contemporary', position: 10, is_anchor: false, search_term: 'Contemporary architecture digital form', facts: "Contemporary architecture synthesizes diverse influences and uses digital tools to create complex geometries, blending structural innovation with experimental forms." },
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
      { id: 'fresh-mozzarella', label: 'Fresh Mozzarella', position: 1, is_anchor: false, search_term: 'fresh mozzarella white creamy', facts: "Fresh mozzarella is eaten within hours of making, with no aging — pure, delicate, and milky with zero intensity, offering simplicity as its virtue." },
      { id: 'ricotta', label: 'Ricotta', position: 2, is_anchor: false, search_term: 'ricotta cheese white soft', facts: "Ricotta is a fresh whey cheese with no aging period, offering mild sweetness and creamy texture but minimal complexity or sharp flavor." },
      { id: 'feta', label: 'Feta', position: 3, is_anchor: false, search_term: 'feta cheese crumbled white salty', facts: "Feta aged weeks to months in brine develops bold saltiness and tang, introducing intensity and assertive flavor that transforms simple ingredients." },
      { id: 'cheddar', label: 'Cheddar', position: 4, is_anchor: true, search_term: 'cheddar cheese orange block aged', facts: "Cheddar is the common language of cheese — familiar enough that grocery stores stock it worldwide, complex enough to reward seeking aged varieties, and versatile enough to work from melted on burgers to shaved over bread." },
      { id: 'gruyere', label: 'Gruyère', position: 5, is_anchor: false, search_term: 'Gruyere cheese Swiss holes nutty', facts: "Gruyère aged for months develops nutty complexity and caramel notes, with high fat content creating richness that deepens with time." },
      { id: 'comté', label: 'Comté', position: 6, is_anchor: false, search_term: 'Comté French alpine cheese aged', facts: "Comté aged 12+ months becomes crystalline and intensely complex — sweet, fruity, and deeply savory with nuances that reward extended aging." },
      { id: 'parmigiano-reggiano', label: 'Parmigiano-Reggiano', position: 7, is_anchor: false, search_term: 'Parmigiano Reggiano aged granular hard', facts: "Parmigiano-Reggiano aged 24-36+ months becomes granular, crystalline, and explosively complex — umami-forward and intensely flavored, the apex of aged cheese." },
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
      { id: 'walking', label: 'Walking', position: 1, is_anchor: false, search_term: 'person walking city street', facts: "Walking is humanity's natural speed — roughly 3-4 mph — and requires no technology, infrastructure, or fuel beyond biological calories." },
      { id: 'horse', label: 'Horse', position: 2, is_anchor: false, search_term: 'horse riding saddle countryside', facts: "Horses multiplied human speed to 25-30 mph and extended range dramatically, but required infrastructure, care, feeding, and skill to manage effectively." },
      { id: 'bicycle', label: 'Bicycle', position: 3, is_anchor: false, search_term: 'bicycle rider path commuting', facts: "The bicycle matches human power with mechanical advantage, reaching 15-20 mph efficiently and requiring minimal infrastructure — one of humanity's smartest inventions." },
      { id: 'train', label: 'Train', position: 4, is_anchor: false, search_term: 'train locomotive railway track', facts: "Trains achieve 60-100+ mph through steam and electricity, moving massive loads across fixed routes with infrastructure investment that ties communities together." },
      { id: 'bicycle-chain', label: 'Automobile', position: 5, is_anchor: true, search_term: 'automobile car driving road', facts: "The automobile democratized speed — suddenly any person with a modest amount of money could move faster than horses ever could, which remade entire economies and geographies within a single generation." },
      { id: 'electric-vehicle', label: 'Electric Vehicle', position: 6, is_anchor: false, search_term: 'electric car charging modern', facts: "Electric vehicles reach the same 100+ mph speeds as gas cars but shift environmental impact toward electricity generation and battery manufacturing." },
      { id: 'airplane', label: 'Airplane', position: 7, is_anchor: false, search_term: 'airplane aircraft flying sky', facts: "Airplanes achieve 400-500+ mph, shrinking the world by moving across continents in hours rather than days, though requiring massive infrastructure and resources." },
      { id: 'hyperloop', label: 'Hyperloop', position: 8, is_anchor: false, search_term: 'hyperloop tube transport concept', facts: "Hyperloop theoretically reaches 700+ mph through near-vacuum tubes, representing the next frontier in speed but requiring entirely new infrastructure and technology." },
      { id: 'rocket', label: 'Rocket', position: 9, is_anchor: false, search_term: 'rocket spacecraft launch space', facts: "Rockets exceed 17,500 mph to reach orbital velocity, escaping Earth's gravity entirely — the ultimate expression of human acceleration toward places beyond our natural reach." },
    ],
  },

  'mystery': {
    system: 'Book and story genres',
    axis: 'narrative closure and plot predictability',
    anchor_position: 4,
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
      { id: 'romance', label: 'Romance', position: 1, is_anchor: false, search_term: 'romance novel book cover hearts', facts: "Romance fiction follows predictable arcs toward fulfillment — readers know the destination, so tension comes from whether and how characters reach it, not from whether they will." },
      { id: 'adventure', label: 'Adventure', position: 2, is_anchor: false, search_term: 'adventure book treasure map exploration', facts: "Adventure stories telegraph plot direction — readers expect the hero to succeed and the journey to transform them, so surprise comes from obstacles and discoveries along the way." },
      { id: 'fantasy', label: 'Fantasy', position: 3, is_anchor: false, search_term: 'fantasy book magic sword castle', facts: "Fantasy builds entirely invented worlds and rules that readers must learn as they go, trading narrative predictability for the pleasure of discovery and immersion." },
      { id: 'mystery', label: 'Mystery', position: 4, is_anchor: true, search_term: 'mystery detective novel bookshelf', facts: "Mystery novels do something almost magical — they make readers participate in the plot by withholding information, so by the final page the reader has walked the same path the detective walked, and surprise feels like discovery." },
      { id: 'science-fiction', label: 'Science Fiction', position: 5, is_anchor: false, search_term: 'science fiction book spaceship future', facts: "Science fiction asks readers to accept strange premises and work through consequences, balancing speculative worldbuilding against human concerns that remain constant." },
      { id: 'literary-fiction', label: 'Literary Fiction', position: 6, is_anchor: false, search_term: 'literary fiction novel character study', facts: "Literary fiction privileges psychological depth and prose beauty over plot resolution, often ending ambiguously to reflect the messiness of real human experience." },
      { id: 'experimental', label: 'Experimental', position: 7, is_anchor: false, search_term: 'experimental literature unconventional narrative', facts: "Experimental literature breaks narrative conventions entirely — non-linear timelines, fragmented voices, meta-narratives — forcing readers to construct meaning from unconventional forms." },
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
