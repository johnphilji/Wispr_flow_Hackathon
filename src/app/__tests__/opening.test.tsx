// @vitest-environment jsdom
/** Opening: logo and Get started → language → login → work. */

import React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
const sync = vi.hoisted(() => ({ state: { configured: true, authKnown: true, user: null as string | null, recovering: false, linkExpired: false } }));
const auth = vi.hoisted(() => ({
  signIn: vi.fn(), signUp: vi.fn(), resendConfirmation: vi.fn(), requestPasswordReset: vi.fn(), saveNewPassword: vi.fn(),
  lastEmail: vi.fn(async () => ""),
}));
vi.mock("@/lib/sync/manager", () => ({ useSync: () => sync.state, ...auth }));
const voice = vi.hoisted(() => ({ speak: vi.fn(), stopSpeaking: vi.fn() }));
vi.mock("@/lib/speak", () => voice);

const intro = vi.hoisted(() => ({ playIntro: vi.fn(async () => false), stopIntro: vi.fn() }));
vi.mock("@/lib/introVoice", () => intro);

import OpeningPage from "../page";
import LanguagePage from "../language/page";
import WelcomeRolePage from "../welcome/page";
import LoginPage from "../login/page";
import { getLang, setLang } from "@/lib/lang";
import { LANGUAGE_CARD, welcomeCopy } from "@/lib/welcomeCopy";

beforeEach(() => {
  localStorage.clear();
  sync.state = { configured: true, authKnown: true, user: null, recovering: false, linkExpired: false };
  Object.values(auth).forEach((f) => f.mockReset());
  auth.lastEmail.mockResolvedValue("");
  Object.values(nav).forEach((f) => f.mockClear());
  voice.speak.mockClear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("first screen", () => {
  test("waits for Get started, then asks the language", () => {
    render(<OpeningPage />);
    pass(20000);
    expect(nav.replace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));
    expect(nav.push).toHaveBeenCalledWith("/language");
  });
  test("when the browser blocks sound, the first tap says the name", async () => {
    intro.playIntro.mockClear();
    render(<OpeningPage />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(10)));
    expect(intro.playIntro).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));
    expect(intro.playIntro).toHaveBeenCalledTimes(2);
  });
  test("a network that never answers does not hold it back", () => {
    sync.state = { ...sync.state, authKnown: false };
    render(<OpeningPage />);
    expect(screen.queryByText("Get started")).toBeNull();
    pass(1000);
    expect(screen.getByText("Get started")).toBeTruthy();
  });
  test.each(["account", "no account"])("someone already using the app goes straight to work (%s)", async (how) => {
    if (how === "account") sync.state.user = "worker";
    else localStorage.setItem("asha.local_access", "1");
    render(<OpeningPage />);
    expect(screen.queryByText("Get started")).toBeNull();
    await act(async () => void (await vi.advanceTimersByTimeAsync(2000)));
    expect(intro.playIntro).toHaveBeenCalled();
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });
});

describe("language", () => {
  test("nothing is chosen for her; the choice is saved, spoken and leads to role selection", () => {
    render(<LanguagePage />);
    const go = screen.getByRole("button", { name: /Continue/ }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    fireEvent.click(screen.getByRole("radio", { name: /मराठी/ }));
    expect(getLang()).toBe("mr");
    expect(voice.speak).toHaveBeenCalledWith(LANGUAGE_CARD.mr.greeting, "mr");
    fireEvent.click(screen.getByRole("button", { name: welcomeCopy("mr").continue }));
    expect(nav.push).toHaveBeenCalledWith("/welcome");
  });
  test("coming back keeps the earlier choice", () => {
    setLang("kn");
    render(<LanguagePage />);
    expect((screen.getByRole("radio", { name: /ಕನ್ನಡ/ }) as HTMLInputElement).checked).toBe(true);
  });
});

describe("welcome role selection", () => {
  test("ASHA worker card leads to /login and Citizen card leads to /citizen", () => {
    setLang("en");
    render(<WelcomeRolePage />);
    fireEvent.click(screen.getByRole("radio", { name: /I am an ASHA Worker/ }));
    fireEvent.click(screen.getByRole("button", { name: /Continue to ASHA Login/ }));
    expect(localStorage.getItem("asha.role")).toBe("asha");
    expect(nav.push).toHaveBeenCalledWith("/login");

    nav.push.mockClear();
    fireEvent.click(screen.getByRole("radio", { name: /I am a Citizen/ }));
    fireEvent.click(screen.getByRole("button", { name: /Open Health Glossary/ }));
    expect(localStorage.getItem("asha.role")).toBe("citizen");
    expect(nav.push).toHaveBeenCalledWith("/citizen");
  });
});

describe("login", () => {
  test("works without an account, and the next opening skips all this", () => {
    setLang("en");
    render(<LoginPage />);
    fireEvent.click(screen.getByRole("button", { name: "Start without an account" }));
    expect(localStorage.getItem("asha.local_access")).toBe("1");
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });
  test("an empty form says so, and the password can be shown", () => {
    setLang("en");
    render(<LoginPage />);
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("text");
  });

  const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const submit = async (button: string) => {
    const form = screen.getAllByRole("button", { name: button }).find((b) => b.getAttribute("type") === "submit")!.closest("form")!;
    await act(async () => void fireEvent.submit(form));
  };
  const fill = (password = "sample-pass") => {
    type("Email", "meena@example.test");
    type("Password", password);
  };
  const start = async () => {
    setLang("en");
    await act(async () => void render(<LoginPage />));
  };

  test("a new worker makes an account and is at work", async () => {
    auth.signUp.mockResolvedValue(null);
    await start();
    type("What should I call you?", "Meena");
    fill();
    await submit("Create account");
    expect(auth.signUp).toHaveBeenCalledWith("meena@example.test", "sample-pass", "Meena");
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });

  test("when the email must be confirmed she is told, not sent to work without an account", async () => {
    auth.signUp.mockResolvedValue("confirm_email");
    auth.signIn.mockResolvedValueOnce("not_confirmed").mockResolvedValueOnce(null);
    await start();
    fill();
    await submit("Create account");
    expect(screen.getByText("Check your email")).toBeTruthy();
    expect(nav.replace).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Send the email again" })));
    expect(auth.resendConfirmation).toHaveBeenCalledWith("meena@example.test");
    await submit("I have tapped it");
    expect(screen.getByRole("alert").textContent).toMatch(/tap the link/);
    await submit("I have tapped it");
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });

  test("an address already used moves to sign in with everything still filled in", async () => {
    auth.signUp.mockResolvedValue("exists");
    auth.signIn.mockResolvedValueOnce("bad_login").mockResolvedValueOnce(null);
    await start();
    fill();
    await submit("Create account");
    expect(screen.getByRole("alert").textContent).toMatch(/already has an account/);
    await submit("Sign in");
    expect(auth.signIn).toHaveBeenCalledWith("meena@example.test", "sample-pass");
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });

  test("an existing account with the right password opens straight from Create account", async () => {
    auth.signUp.mockResolvedValue("exists");
    auth.signIn.mockResolvedValue(null);
    await start();
    fill();
    await submit("Create account");
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });

  test("no account yet: one tap turns a failed sign in into a new account", async () => {
    auth.lastEmail.mockResolvedValue("meena@example.test");
    auth.signIn.mockResolvedValue("bad_login");
    auth.signUp.mockResolvedValue(null);
    await start();
    fill();
    await submit("Sign in");
    fireEvent.click(screen.getByRole("button", { name: "Create a new account with this email" }));
    await submit("Create account");
    expect(auth.signUp).toHaveBeenCalledWith("meena@example.test", "sample-pass", "");
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });

  test("the steps are shown and can be heard", async () => {
    await start();
    expect(screen.getByText("Choose a password and remember it.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    expect(voice.speak).toHaveBeenCalledWith(expect.stringContaining("Write your email."), "en");
  });

  test("after a week away: told why, and no way in without the password", async () => {
    localStorage.setItem("asha.signed_out", "idle");
    auth.lastEmail.mockResolvedValue("meena@example.test");
    await start();
    expect(screen.getByText(/have not opened the app for many days/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start without an account" })).toBeNull();
  });

  test("a logged-out phone opens on sign in, not on the language page", () => {
    localStorage.setItem("asha.signed_out", "logout");
    render(<OpeningPage />);
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));
    expect(nav.push).toHaveBeenCalledWith("/login");
  });

  test("a short password or a broken address never leaves the phone", async () => {
    await start();
    fill("12345");
    await submit("Create account");
    expect(screen.getByRole("alert").textContent).toMatch(/6 characters/);
    type("Email", "meena");
    await submit("Create account");
    expect(screen.getByRole("alert").textContent).toMatch(/does not look right/);
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  test("known on this phone: sign in comes first, with the address; a forgotten password sends a link", async () => {
    auth.lastEmail.mockResolvedValue("meena@example.test");
    auth.requestPasswordReset.mockResolvedValue(null);
    await start();
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("meena@example.test");
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    await submit("Send link");
    expect(auth.requestPasswordReset).toHaveBeenCalledWith("meena@example.test");
    expect(screen.getByText(/a link is on its way/)).toBeTruthy();
  });

  test("the link in the reset email asks for a new password before opening the app", async () => {
    sync.state = { ...sync.state, user: "meena@example.test", recovering: true };
    auth.saveNewPassword.mockResolvedValue(null);
    await start();
    expect(nav.replace).not.toHaveBeenCalled();
    type("New password", "another-pass");
    await submit("Save password");
    expect(auth.saveNewPassword).toHaveBeenCalledWith("another-pass");
    expect(nav.replace).toHaveBeenCalledWith("/dashboard");
  });

  test("an old link says so", async () => {
    sync.state = { ...sync.state, linkExpired: true };
    await start();
    expect(screen.getByRole("alert").textContent).toMatch(/too old/);
  });
});
