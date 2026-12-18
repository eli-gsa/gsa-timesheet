// "View as agent": lets a real admin see the app exactly as an agent does (menu, pages,
// Help). It is a cookie, read in getCurrentAgent(), which then reports the role as
// "agent". It only ever lowers what the person sees: the database still knows the real
// role, and a non-admin can never gain anything from it (the cookie is ignored for them).
export const VIEW_COOKIE = "gsa_view_as";
export const VIEW_AS_AGENT = "agent";
