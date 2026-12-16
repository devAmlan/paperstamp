export type LoginProvider = "google";

// ponytail: no API for login methods yet; name and email come from the session
export const LOGIN_METHODS = {
	hasPassword: true,
	connectedProviders: [] as LoginProvider[],
};
