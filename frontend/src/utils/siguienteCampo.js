// En un formulario, Intro (la tecla "siguiente" del movil) pasa al proximo
// campo vacio; si ya no queda ninguno, envia como siempre
const CAMPOS = 'input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not(:disabled)';

export function siguienteCampo(e) {
  const campo = e.target;
  if (e.isComposing || !campo.form || !campo.matches(CAMPOS)) return;
  const campos = [...campo.form.querySelectorAll(CAMPOS)];
  const siguiente = campos.slice(campos.indexOf(campo) + 1).find((c) => !c.value);
  if (!siguiente) return;
  e.preventDefault();
  siguiente.focus();
}
