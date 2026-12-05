import { validatePlaylist, type PlaylistFormValues } from "@/models/playlist";
import type { FormErrors } from "@/models/validation";
import { useRef, useState } from "react";

const INITIAL_VALUES: PlaylistFormValues = {
  name: "",
  description: "",
  visibility: "private",
};

// état du formulaire « Nouvelle playlist » : valeurs, erreurs, envoi
export function usePlaylistForm(
  onSubmit: (values: PlaylistFormValues) => Promise<void>,
  submitErrorMessage = "Impossible de créer la playlist. Réessayez.",
) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors<PlaylistFormValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // l'état sending n'est à jour qu'au rendu suivant : la ref bloque
  // un deuxième appui rapide, qui créerait la playlist en double
  const sendingRef = useRef(false);

  const setField = <TKey extends keyof PlaylistFormValues>(
    field: TKey,
    value: PlaylistFormValues[TKey],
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

    const nextErrors = validatePlaylist(values);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    sendingRef.current = true;
    setSending(true);
    try {
      await onSubmit(values);
    } catch {
      setFormError(submitErrorMessage);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return { values, errors, formError, sending, setField, submit };
}
