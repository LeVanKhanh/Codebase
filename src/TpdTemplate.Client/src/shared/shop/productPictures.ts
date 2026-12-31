// The files are part of the build, so a name that is not among them is known without asking for it.
const files = import.meta.glob<string>('./products/*.{webp,avif,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' })

/** The address of a picture in the folder "products", or undefined when there is none with this name. */
export const productPicture = (name: string | null): string | undefined => (name === null ? undefined : files[`./products/${name}`])
