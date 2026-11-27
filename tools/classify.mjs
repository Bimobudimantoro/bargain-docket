// One keyword table, shared by the harvester and the emitter, so a product is filed under the
// same category wherever it came from.
const CATEGORY = [
  ['TV & Audio', /\b(tv|television|soundbar|speaker|headphones?|earbuds?|airpods|headset|projector)\b/i],
  ['Computers', /\b(laptop|chromebook|notebook|desktop|monitor|printer|tablet|ipad|ssd|router)\b/i],
  ['Gaming', /\b(gaming|console|controller|playstation|xbox|switch|gamer)\b/i],
  ['Phones & Wearables', /\b(phone|smartwatch|power bank|charger|cable|smart tag)\b/i],
  ['Toys & Kids', /\b(toy|lego|doll|hot wheels|monster trucks|ride on|ride-on|playset|puzzle|bike|scooter|trampoline|baby|stroller|crib|board game|yahtzee|sorry!)\b/i],
  ['Home & Kitchen', /\b(cookware|air fryer|coffee|blender|vacuum|mattress|bedding|pillow|sheet|comforter|storage|container|kitchen|pan|pot|microwave|toaster|organizer|curtain|rug|lamp|bin)\b/i],
  ['Tools & Outdoor', /\b(drill|tool|griddle|grill|patio|garden|hose|lawn|outdoor|toolbox|saw|pressure washer|cooler)\b/i],
  ['Fashion', /\b(shirt|hoodie|pajama|pants|jeans|dress|shoe|sneaker|boot|jacket|sweater|sock|apparel|legging|coat)\b/i],
  ['Fitness & Wellness', /\b(fitness|dumbbell|treadmill|yoga|therapy|massage|kettlebell|exercise)\b/i],
  ['Beauty', /\b(hair|skin|beauty|makeup|perfume|shaver|trimmer|cologne|serum)\b/i],
  ['Pets', /\b(dog|cat|pet|aquarium|litter)\b/i],
  ['Smart Home', /\b(smart home|camera|doorbell|thermostat|alexa)\b/i],
];

export function categoryOf(name) {
  for (const [cat, re] of CATEGORY) {
    if (re.test(name)) return cat;
  }
  return 'Home & Kitchen';
}
