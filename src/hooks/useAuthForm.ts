import { useRef, useState } from "react";
import { authMessage } from "@/services/auth";
import type { FormErrors } from "@/models/validation";

type UseAuthFormOptions<TValues extends object> = {
  initialValues: TValues;
  validate: (values: TValues) => FormErrors<TValues>;
  onSubmit: (values: TValues) => Promise<unknown>;
};

type AuthForm<TValues extends object> = {
  values: TValues;
  errors: FormErrors<TValues>;
  formError: string | null;
  sending: boolean;
  setField: <TKey extends keyof TValues>(
    field: TKey,
    value: TValues[TKey],
  ) => void;
  submit: () => Promise<void>;
};

export function useAuthForm<TValues extends object>({
  initialValues,
  validate,
  onSubmit,
}: UseAuthFormOptions<TValues>): AuthForm<TValues> {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FormErrors<TValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);

  const setField = <TKey extends keyof TValues>(
    field: TKey,
    value: TValues[TKey],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const nextErrors = { ...current };
      delete nextErrors[field];
      return nextErrors;
    });
    setFormError(null);
  };

  const submit = async () => {
    if (sendingRef.current) return;

    const nextErrors = validate(values);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    sendingRef.current = true;
    setSending(true);
    try {
      await onSubmit(values);
    } catch (error) {
      setFormError(authMessage(error));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return { values, errors, formError, sending, setField, submit };
}
