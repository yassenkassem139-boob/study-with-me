import { createProgress, isSuccessfulRound, makeQuestion, type Topic } from "../src/game.js";

describe("makeQuestion", () => {
  it("creates four distinct choices and includes the correct answer for every game", () => {
    const topics: Topic[] = ["math", "science", "words", "patterns"];
    for (const topic of topics) {
      const question = makeQuestion(topic, 3, () => 0.25);
      expect(question.choices.length).toBe(4);
      expect(new Set(question.choices).size).toBe(4);
      expect(question.choices).toContain(question.answer);
      expect(question.prompt.length).toBeGreaterThan(0);
    }
  });

  it("keeps math answers correct across levels", () => {
    const question = makeQuestion("math", 5, () => 0.5);
    const match = question.prompt.match(/^(\d+) \+ (\d+) = \?$/);
    expect(match).not.toBeNull();
    expect(question.answer).toBe(String(Number(match![1]) + Number(match![2])));
  });

  it("supports Arabic prompts and matching choices", () => {
    const scienceQuestion = makeQuestion("science", 1, () => 0, "ar");
    const patternQuestion = makeQuestion("patterns", 1, () => 0, "ar");
    expect(scienceQuestion.prompt).toBe("على أي كوكب نعيش؟");
    expect(scienceQuestion.choices).toContain(scienceQuestion.answer);
    expect(patternQuestion.prompt).toContain("٢، ٤، ٦");
    expect(patternQuestion.choices).toContain("٨");
  });
});

describe("round progression", () => {
  it("requires four correct answers to pass", () => {
    expect(isSuccessfulRound(3)).toBeFalse();
    expect(isSuccessfulRound(4)).toBeTrue();
    expect(isSuccessfulRound(5)).toBeTrue();
  });

  it("starts each topic at the first level with no earned points", () => {
    expect(createProgress()).toEqual({
      xp: 0,
      stars: 0,
      streak: 0,
      levels: { math: 1, science: 1, words: 1, patterns: 1 },
    });
  });
});
