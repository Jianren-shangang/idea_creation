const input = document.getElementById('identityInput');
const output = document.getElementById('aiResponse');
const button = document.getElementById('challengeButton');

const nationalityPopulation = {
  japanese: 'about 123 million people',
  american: 'about 336 million people',
  indian: 'about 1.4 billion people',
  chinese: 'about 1.4 billion people',
  brazilian: 'about 203 million people',
  french: 'about 68 million people',
  german: 'about 84 million people'
};

function normalize(text) {
  return text.trim().toLowerCase();
}

function detectNationality(text) {
  const found = Object.keys(nationalityPopulation).find((key) =>
    text.includes(key)
  );

  if (!found) return null;
  return {
    label: found.charAt(0).toUpperCase() + found.slice(1),
    population: nationalityPopulation[found]
  };
}

function buildCounterargument(rawInput) {
  const statement = rawInput.trim();

  if (!statement) {
    return 'Please provide an identity statement first.';
  }

  const lowered = normalize(statement);
  const nationality = detectNationality(lowered);

  if (nationality) {
    return `You said: "${statement}". If your identity is reduced only to being ${nationality.label}, that category also contains ${nationality.population}. A large shared label can describe membership, but it may not capture your singular identity. What makes your identity irreducibly yours beyond this group label?`;
  }

  return `You said: "${statement}". This description may be meaningful, but AI can challenge it by asking whether it is stable, unique, and self-chosen. If many people could say the same sentence, does it fully define who you are—or only one layer of your identity?`;
}

button.addEventListener('click', () => {
  output.textContent = buildCounterargument(input.value);
});
