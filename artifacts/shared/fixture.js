// Canonical 15-entry fixture pool. Shared across all spike artifacts.
// Slice to fixtureSize at runtime; assign anchor dynamically via stepper.
const ALL_ENTRIES = [
  { id:'e01', label:'Dust Mote',     emoji:'🌫️', facts:"A dust mote's mass of roughly 0.001mg lets it remain suspended in air for days on end." },
  { id:'e02', label:'Snowflake',     emoji:'❄️',  facts:"Every snowflake's branching pattern emerges from the exact humidity and temperature during its fall." },
  { id:'e03', label:'Pebble',        emoji:'🪨',  facts:"Geologists define a pebble as any clast between 4mm and 64mm — the size your hand fits around." },
  { id:'e04', label:'Acorn',         emoji:'🌰',  facts:"A single acorn stores enough energy to eventually grow into a tree weighing several thousand kilograms." },
  { id:'e05', label:'Sparrow',       emoji:'🐦',  facts:"A sparrow's hollow bones reduce body weight by roughly 25% compared to solid bone of the same volume." },
  { id:'e06', label:'Fox',           emoji:'🦊',  facts:"A red fox weighs 5–7kg on average, placing it near the median body mass for all carnivore species." },
  { id:'e07', label:'Wolf',          emoji:'🐺',  facts:"Wolves routinely travel 30km per day — a range made sustainable by their metabolically efficient trot." },
  { id:'e08', label:'Horse',         emoji:'🐴',  facts:"A horse's peak mechanical power of roughly 15 horsepower far exceeds the unit coined in its honour." },
  { id:'e09', label:'Bison',         emoji:'🦬',  facts:"American bison once numbered 30–60 million; today the population is roughly 500,000 on managed land." },
  { id:'e10', label:'Bear',          emoji:'🐻',  facts:"A brown bear must consume 20,000 calories daily in late autumn to build fat reserves for hibernation." },
  { id:'e11', label:'Elephant',      emoji:'🐘',  facts:"An elephant's 5kg brain is the largest of any living land animal by absolute mass." },
  { id:'e12', label:'Orca',          emoji:'🐋',  facts:"Orcas coordinate hunts using echolocation clicks precise enough to track prey over several kilometres." },
  { id:'e13', label:'T-Rex',         emoji:'🦖',  facts:"T. rex's femur was proportionally stronger than any modern predator's, built to carry 8–14 tonnes." },
  { id:'e14', label:'Brachiosaurus', emoji:'🦕',  facts:"Brachiosaurus reached 13 metres in height — tall enough to peer into a four-storey building." },
  { id:'e15', label:'Blue Whale',    emoji:'🐳',  facts:"The blue whale's 150–170 tonne body mass exceeds that of every other animal known to have existed." },
];
