import { describe, expect, test } from "@jest/globals";
import {
  validateLogin,
  validateRegister,
  type RegisterValues,
} from "@/models/validation";

const register = (overrides: Partial<RegisterValues> = {}): RegisterValues => ({
  name: "Test",
  email: "test@exemple.fr",
  password: "secret",
  confirm: "secret",
  ...overrides,
});

describe("validateLogin", () => {
  test("une adresse et un mot de passe valides passent", () => {
    expect(
      validateLogin({ email: "test@exemple.fr", password: "secret" }),
    ).toEqual({});
  });

  test("les espaces autour de l'adresse sont ignorés", () => {
    expect(
      validateLogin({ email: "  test@exemple.fr  ", password: "secret" }),
    ).toEqual({});
  });

  test("une adresse sans domaine et un mot de passe vide sont refusés", () => {
    expect(validateLogin({ email: "test@", password: "" })).toEqual({
      email: "Adresse e-mail invalide.",
      password: "Indiquez un mot de passe.",
    });
  });
});

describe("validateRegister", () => {
  test("un formulaire complet n'a pas d'erreur", () => {
    expect(validateRegister(register())).toEqual({});
  });

  test("le mot de passe demande 6 caractères minimum", () => {
    expect(
      validateRegister(register({ password: "123456", confirm: "123456" })),
    ).toEqual({});
    expect(
      validateRegister(register({ password: "12345", confirm: "12345" })),
    ).toEqual({ password: "6 caractères minimum." });
  });

  test("la confirmation doit être identique au mot de passe", () => {
    expect(validateRegister(register({ confirm: "Secret" }))).toEqual({
      confirm: "Les mots de passe diffèrent.",
    });
  });

  test("un nom fait seulement d'espaces est refusé", () => {
    expect(validateRegister(register({ name: "   " }))).toEqual({
      name: "Indiquez un nom.",
    });
  });
});
