/** How the choices of a setting look: cards that are large enough for a thumb. */
export const choiceUi = {
  legend: 'mb-2 text-base font-semibold',
  fieldset: 'gap-2',
  // The whole choice shows that it has the focus: the round button of Nuxt UI does not.
  item: 'min-h-12 items-center bg-(--shop-card) pr-5 outline-offset-2 outline-primary has-focus-visible:outline-2 has-aria-checked:border-primary',
}
