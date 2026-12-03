export type LoginValues = {
  email: string;
  password: string;
};

export type RegisterValues = {
  name: string;
  email: string;
  password: string;
  confirm: string;
};

export type FormErrors<TValues extends object> = Partial<
  Record<keyof TValues, string>
>;

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export function validateLogin(values: LoginValues): FormErrors<LoginValues> {
  const errors: FormErrors<LoginValues> = {};

  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Adresse e-mail invalide.";
  }
  if (!values.password) {
    errors.password = "Indiquez un mot de passe.";
  }

  return errors;
}

export function validateRegister(
  values: RegisterValues,
): FormErrors<RegisterValues> {
  const errors: FormErrors<RegisterValues> = {};

  if (!values.name.trim()) {
    errors.name = "Indiquez un nom.";
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Adresse e-mail invalide.";
  }
  if (values.password.length < 6) {
    errors.password = "6 caractères minimum.";
  }
  if (values.confirm !== values.password) {
    errors.confirm = "Les mots de passe diffèrent.";
  }

  return errors;
}
