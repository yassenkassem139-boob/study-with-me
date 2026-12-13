export type Topic = "math" | "science" | "words" | "patterns";
export type Language = "en" | "ar";

export interface Question {
  prompt: string;
  choices: string[];
  answer: string;
  hint: string;
}

export interface Progress {
  xp: number;
  stars: number;
  streak: number;
  levels: Record<Topic, number>;
}

const randomInt = (min: number, max: number, random: () => number): number =>
  min + Math.floor(random() * (max - min + 1));

function choicesFor(answer: string, alternatives: string[]): string[] {
  return [...new Set([answer, ...alternatives])].slice(0, 4);
}

export function makeQuestion(
  topic: Topic,
  level: number,
  random: () => number = Math.random,
  language: Language = "en",
): Question {
  const stage = Math.max(1, Math.min(10, Math.floor(level)));

  if (topic === "math") {
    const left = randomInt(1, stage * 3 + 5, random);
    const right = randomInt(1, stage * 2 + 4, random);
    const answer = String(left + right);
    return {
      prompt: language === "ar" ? `${left} + ${right} = ؟` : `${left} + ${right} = ?`,
      choices: choicesFor(answer, [
        String(left + right + 1),
        String(Math.max(0, left + right - 1)),
        String(left + right + 2),
      ]),
      answer,
      hint: language === "ar" ? "ابدأ بالعدد الأكبر ثم أكمل العد." : "Try counting on from the bigger number.",
    };
  }

  if (topic === "science") {
    const facts: { prompt: string; answer: string; other: string[]; ar: [string, string, string[]] }[] = [
      { prompt: "Which planet do we live on?", answer: "Earth", other: ["Mars", "Venus", "Jupiter"], ar: ["على أي كوكب نعيش؟", "الأرض", ["المريخ", "الزهرة", "المشتري"]] },
      { prompt: "What do plants need to make food?", answer: "Sunlight", other: ["Moonlight", "Sand", "Plastic"], ar: ["ماذا تحتاج النباتات لصنع غذائها؟", "ضوء الشمس", ["ضوء القمر", "الرمل", "البلاستيك"]] },
      { prompt: "Which animal is a mammal?", answer: "Dolphin", other: ["Shark", "Trout", "Octopus"], ar: ["أي حيوان من الثدييات؟", "الدلفين", ["القرش", "السلمون", "الأخطبوط"]] },
      { prompt: "What is frozen water called?", answer: "Ice", other: ["Steam", "Rain", "Cloud"], ar: ["ماذا نسمي الماء المتجمد؟", "الجليد", ["البخار", "المطر", "السحابة"]] },
      { prompt: "Which part of a plant takes in water?", answer: "Roots", other: ["Petals", "Fruit", "Seeds"], ar: ["أي جزء من النبات يمتص الماء؟", "الجذور", ["البتلات", "الثمرة", "البذور"]] },
      { prompt: "Which one is a star?", answer: "The Sun", other: ["The Moon", "Earth", "Mars"], ar: ["أي مما يلي نجم؟", "الشمس", ["القمر", "الأرض", "المريخ"]] },
      { prompt: "What do bees help flowers do?", answer: "Make seeds", other: ["Make rocks", "Make snow", "Make clouds"], ar: ["كيف تساعد النحلات الأزهار؟", "تكوين البذور", ["تكوين الصخور", "تكوين الثلج", "تكوين السحب"]] },
      { prompt: "Which material is attracted to a magnet?", answer: "Iron", other: ["Wood", "Paper", "Glass"], ar: ["أي مادة يجذبها المغناطيس؟", "الحديد", ["الخشب", "الورق", "الزجاج"]] },
      { prompt: "What do we breathe to stay alive?", answer: "Air", other: ["Soil", "Juice", "Steam"], ar: ["ماذا نتنفس لنعيش؟", "الهواء", ["التراب", "العصير", "البخار"]] },
      { prompt: "Which state of water is a gas?", answer: "Water vapor", other: ["Ice", "Snow", "Liquid water"], ar: ["ما الحالة الغازية للماء؟", "بخار الماء", ["الجليد", "الثلج", "الماء السائل"]] },
    ];
    const fact = facts[randomInt(0, facts.length - 1, random)];
    return {
      prompt: language === "ar" ? fact.ar[0] : fact.prompt,
      choices: choicesFor(language === "ar" ? fact.ar[1] : fact.answer, language === "ar" ? fact.ar[2] : fact.other),
      answer: language === "ar" ? fact.ar[1] : fact.answer,
      hint: language === "ar" ? "فكر فيما تعلمته عن الطبيعة." : "Think about what you have learned about nature.",
    };
  }

  if (topic === "words") {
    const facts = [
      { prompt: "Which word rhymes with 'cat'?", answer: "Hat", other: ["Dog", "Sun", "Tree"] },
      { prompt: "What is the opposite of 'hot'?", answer: "Cold", other: ["Warm", "Big", "Fast"] },
      { prompt: "Which one is a fruit?", answer: "Apple", other: ["Carrot", "Bread", "Cheese"] },
      { prompt: "Which word names an animal?", answer: "Tiger", other: ["Table", "Pencil", "Window"] },
      { prompt: "What is the plural of 'book'?", answer: "Books", other: ["Bookes", "Book's", "Book"] },
      { prompt: "Which word starts with the same sound as 'ball'?", answer: "Bear", other: ["Sun", "Fish", "Moon"] },
      { prompt: "Which word describes a color?", answer: "Purple", other: ["Quietly", "Jump", "Under"] },
      { prompt: "What is the opposite of 'up'?", answer: "Down", other: ["Over", "Near", "Open"] },
      { prompt: "Which one is a complete sentence?", answer: "Birds can fly.", other: ["The blue", "Running fast", "A tiny"] },
      { prompt: "Which word rhymes with 'star'?", answer: "Car", other: ["Tree", "Book", "Fish"] },
    ];
    const fact = facts[randomInt(0, facts.length - 1, random)];
    return {
      prompt: fact.prompt,
      choices: choicesFor(fact.answer, fact.other),
      answer: fact.answer,
      hint: language === "ar" ? "انطق الكلمات واستمع إلى أصواتها." : "Say the words aloud and listen to their sounds.",
    };
  }

  const patterns = [
    { prompt: "What comes next? 2, 4, 6, __", answer: "8", other: ["7", "9", "10"] },
    { prompt: "What comes next? 🔴 🔵 🔴 🔵 __", answer: "🔴", other: ["🔵", "🟢", "🟡"] },
    { prompt: "What comes next? 5, 10, 15, __", answer: "20", other: ["16", "18", "25"] },
    { prompt: "What comes next? 🐱 🐶 🐱 🐶 __", answer: "🐱", other: ["🐶", "🐰", "🐻"] },
    { prompt: "What comes next? 1, 3, 5, __", answer: "7", other: ["6", "8", "10"] },
    { prompt: "Which shape has 3 sides?", answer: "Triangle", other: ["Circle", "Square", "Rectangle"] },
    { prompt: "What comes next? ⭐ 🌙 ⭐ 🌙 __", answer: "⭐", other: ["🌙", "☀️", "☁️"] },
    { prompt: "What comes next? 10, 20, 30, __", answer: "40", other: ["35", "45", "50"] },
    { prompt: "Which shape has no corners?", answer: "Circle", other: ["Triangle", "Square", "Rectangle"] },
    { prompt: "What comes next? 🟢 🟢 🟡 🟢 🟢 __", answer: "🟡", other: ["🟢", "🔵", "🔴"] },
  ];
  const pattern = patterns[randomInt(0, patterns.length - 1, random)];
  const arabicPrompts = [
    "ماذا يأتي بعد ذلك؟ ٢، ٤، ٦، __",
    "ماذا يأتي بعد ذلك؟ 🔴 🔵 🔴 🔵 __",
    "ماذا يأتي بعد ذلك؟ ٥، ١٠، ١٥، __",
    "ماذا يأتي بعد ذلك؟ 🐱 🐶 🐱 🐶 __",
    "ماذا يأتي بعد ذلك؟ ١، ٣، ٥، __",
    "أي شكل له ٣ أضلاع؟",
    "ماذا يأتي بعد ذلك؟ ⭐ 🌙 ⭐ 🌙 __",
    "ماذا يأتي بعد ذلك؟ ١٠، ٢٠، ٣٠، __",
    "أي شكل ليس له زوايا؟",
    "ماذا يأتي بعد ذلك؟ 🟢 🟢 🟡 🟢 🟢 __",
  ];
  const patternIndex = patterns.indexOf(pattern);
  const arabicShapes: Record<string, string> = { Triangle: "مثلث", Circle: "دائرة", Square: "مربع", Rectangle: "مستطيل" };
  const localizeChoice = (choice: string): string => {
    if (language !== "ar") return choice;
    return (arabicShapes[choice] ?? choice).replace(/\d/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]);
  };
  const answer = localizeChoice(pattern.answer);
  const other = pattern.other.map(localizeChoice);
  return {
    prompt: language === "ar" ? arabicPrompts[patternIndex] : pattern.prompt,
    choices: choicesFor(answer, other),
    answer,
    hint: language === "ar" ? "ابحث عن شيء يتكرر أو يتغير بترتيب معين." : "Look for something that repeats or changes in order.",
  };
}

export function createProgress(): Progress {
  return {
    xp: 0,
    stars: 0,
    streak: 0,
    levels: { math: 1, science: 1, words: 1, patterns: 1 },
  };
}

export function isSuccessfulRound(correctAnswers: number): boolean {
  return correctAnswers >= 4;
}
