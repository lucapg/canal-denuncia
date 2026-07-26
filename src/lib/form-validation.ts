import type { FormEvent } from "react";

type ValidatableEl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

// As mensagens nativas de validação do navegador seguem o idioma do navegador,
// não o lang da página; estes handlers forçam a mensagem em pt-BR.
export function validityMsg(message: string) {
  return {
    onInvalid: (e: FormEvent<ValidatableEl>) =>
      e.currentTarget.setCustomValidity(message),
    onInput: (e: FormEvent<ValidatableEl>) =>
      e.currentTarget.setCustomValidity(""),
  };
}
