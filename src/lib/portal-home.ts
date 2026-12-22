export const staffRoles = ["super_admin", "school_admin", "educator"];
export const isStaff = (role?: string | null) =>
  Boolean(role && staffRoles.includes(role));
// Where someone belongs once they are signed in. Every way in uses this, so
// they all arrive at the same place.
export const homeFor = (role?: string | null) =>
  isStaff(role) ? "/admin" : role ? "/portal" : "/register";

export const roleNames: Record<string, string> = {
  super_admin: "Super administrator",
  school_admin: "School administrator",
  educator: "Educator",
  learner: "Learner",
  parent: "Parent",
};
