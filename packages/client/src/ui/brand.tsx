// The system's name and logo where the product names itself (FR-G-19): the top bar, public pages and the page shown
// once signed out. The logo is decoration beside the name, so its text alternative is empty.
export const Brand = ({ name, logo }: { readonly name: string; readonly logo: string | null }) => (
  <span className="inline-flex min-w-0 items-center gap-2 font-display text-xl">
    {logo === null ? null : (
      <img src={logo} alt="" width={22} height={22} className="shrink-0 rounded object-contain" />
    )}
    <span className="truncate">{name}</span>
  </span>
)
