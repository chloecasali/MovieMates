import { describe, expect, test } from "@jest/globals";
import { CODE_LENGTH, generateCode } from "@/models/invite";

describe("generateCode", () => {
  test("donne un code de 6 caractères sans 0, O, 1 ni I", () => {
    for (let i = 0; i < 100; i++) {
      const code = generateCode();
      expect(code).toHaveLength(CODE_LENGTH);
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
    }
  });

  test("les tirages extrêmes donnent la première et la dernière lettre", () => {
    // Math.random renvoie un nombre entre 0 compris et 1 non compris
    expect(generateCode(() => 0)).toBe("AAAAAA");
    expect(generateCode(() => 0.999999)).toBe("999999");
  });
});
