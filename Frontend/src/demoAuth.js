export const DEMO_CREDENTIALS = {
  email: "owner@restromate.com",
  password: "restro123",
};

const DEMO_SESSION_KEY = "restromate-demo-owner";

export function isDemoAuthenticated() {
  return sessionStorage.getItem(DEMO_SESSION_KEY) === "signed-in";
}

export function signInDemo(email, password) {
  if (
    email !== DEMO_CREDENTIALS.email ||
    password !== DEMO_CREDENTIALS.password
  ) {
    return false;
  }

  sessionStorage.setItem(DEMO_SESSION_KEY, "signed-in");
  return true;
}

export function signOutDemo() {
  sessionStorage.removeItem(DEMO_SESSION_KEY);
}
