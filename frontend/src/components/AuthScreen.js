import { motion } from "framer-motion";
import { ArrowRight, CheckSquare, LockKey, UsersThree } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const AUTH_IMAGE =
  "https://images.pexels.com/photos/1029622/pexels-photo-1029622.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const HERO_IMAGE =
  "https://static.stage-images.emergentagent.com/jobs/f8dcbe41-265f-4875-a4ed-8fe0da8325f3/images/8467d570633fb2932d59d78e7238a6768eeb7b66d636a88182068b818eb7e419.png";

const featureItems = [
  {
    icon: UsersThree,
    title: "Invite the right people",
    description: "Share individual lists with admins and members, not your entire workspace.",
  },
  {
    icon: CheckSquare,
    title: "Keep tasks moving",
    description: "Create, edit, finish, and clean up tasks in one focused workspace.",
  },
  {
    icon: LockKey,
    title: "Stay in control",
    description: "Owners control access while teammates collaborate without friction.",
  },
];

export default function AuthScreen({ mode, onModeChange, form, onFormChange, onSubmit, submitting }) {
  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950">
      <div className="mx-auto grid min-h-screen max-w-[1600px] grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative flex items-center px-6 py-12 sm:px-10 lg:px-16">
          <div className="page-lines absolute inset-0 opacity-70" />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="relative z-10 mx-auto flex w-full max-w-xl flex-col gap-8"
          >
            <div className="space-y-4">
              <p
                className="text-xs font-bold uppercase tracking-[0.35em] text-[#002fa7]"
                data-testid="auth-page-overline"
              >
                Collaborate with calm clarity
              </p>
              <h1 className="font-[Cabinet_Grotesk] text-4xl font-black tracking-[-0.06em] text-zinc-950 sm:text-5xl lg:text-6xl" data-testid="auth-page-heading">
                Shared to-dos for the people doing the work.
              </h1>
              <p className="max-w-lg font-[Manrope] text-base leading-relaxed text-zinc-700" data-testid="auth-page-subheading">
                Organize personal lists, invite teammates to the right spaces, and keep every task visible from first draft to done.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {featureItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * index, duration: 0.35 }}
                    className="border border-zinc-200 bg-white p-4"
                    data-testid={`auth-feature-${index + 1}`}
                  >
                    <Icon className="mb-4 text-2xl text-[#002fa7]" weight="regular" />
                    <p className="mb-2 font-[Cabinet_Grotesk] text-lg font-bold tracking-tight text-zinc-950">{item.title}</p>
                    <p className="font-[Manrope] text-sm leading-relaxed text-zinc-600">{item.description}</p>
                  </motion.div>
                );
              })}
            </div>

            <div className="border border-zinc-200 bg-white p-6 sm:p-8" data-testid="auth-form-panel">
              <div className="mb-6 flex gap-2 border border-zinc-200 bg-zinc-50 p-1">
                <button
                  type="button"
                  onClick={() => onModeChange("login")}
                  className={`flex-1 px-4 py-3 text-sm font-semibold transition-colors ${
                    mode === "login" ? "bg-[#002fa7] text-white" : "bg-transparent text-zinc-600 hover:bg-white hover:text-zinc-950"
                  }`}
                  data-testid="login-mode-button"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange("register")}
                  className={`flex-1 px-4 py-3 text-sm font-semibold transition-colors ${
                    mode === "register" ? "bg-[#002fa7] text-white" : "bg-transparent text-zinc-600 hover:bg-white hover:text-zinc-950"
                  }`}
                  data-testid="register-mode-button"
                >
                  Create account
                </button>
              </div>

              <form className="space-y-4" onSubmit={onSubmit} data-testid="auth-form">
                {mode === "register" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500" htmlFor="auth-name">
                      Full name
                    </label>
                    <Input
                      id="auth-name"
                      value={form.name}
                      onChange={(event) => onFormChange("name", event.target.value)}
                      placeholder="Avery Jordan"
                      className="h-12 rounded-sm border-zinc-200 bg-white font-[Manrope] shadow-none"
                      data-testid="register-name-input"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500" htmlFor="auth-email">
                    Email
                  </label>
                  <Input
                    id="auth-email"
                    type="email"
                    value={form.email}
                    onChange={(event) => onFormChange("email", event.target.value)}
                    placeholder="you@team.com"
                    className="h-12 rounded-sm border-zinc-200 bg-white font-[Manrope] shadow-none"
                    data-testid="auth-email-input"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500" htmlFor="auth-password">
                    Password
                  </label>
                  <Input
                    id="auth-password"
                    type="password"
                    value={form.password}
                    onChange={(event) => onFormChange("password", event.target.value)}
                    placeholder="Minimum 6 characters"
                    className="h-12 rounded-sm border-zinc-200 bg-white font-[Manrope] shadow-none"
                    data-testid="auth-password-input"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded-sm bg-[#002fa7] font-[Manrope] text-sm font-semibold uppercase tracking-[0.18em] text-white shadow-none transition-colors hover:bg-[#002075]"
                  data-testid="auth-submit-button"
                >
                  {submitting ? "Working..." : mode === "login" ? "Sign in" : "Create account"}
                  <ArrowRight weight="bold" />
                </Button>
              </form>
            </div>
          </motion.div>
        </section>

        <section className="relative hidden min-h-screen overflow-hidden border-l border-zinc-200 lg:block">
          <img src={AUTH_IMAGE} alt="Clean architecture" className="absolute inset-0 h-full w-full object-cover" data-testid="auth-side-image" />
          <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px]" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/20 to-[#002fa7]/10" />
          <motion.div
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="relative z-10 flex h-full items-end p-10"
          >
            <div className="ml-auto max-w-lg border border-zinc-200 bg-white/92 p-6 backdrop-blur" data-testid="auth-visual-panel">
              <div className="mb-6 aspect-[16/10] overflow-hidden border border-zinc-200 bg-zinc-50">
                <img src={HERO_IMAGE} alt="Task collaboration" className="h-full w-full object-contain p-4" data-testid="auth-hero-image" />
              </div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-zinc-500" data-testid="auth-visual-overline">
                Swiss minimal workspace
              </p>
              <p className="font-[Cabinet_Grotesk] text-2xl font-bold tracking-tight text-zinc-950" data-testid="auth-visual-title">
                One workspace for your own lists and the ones you share.
              </p>
              <p className="mt-3 font-[Manrope] text-sm leading-relaxed text-zinc-600" data-testid="auth-visual-description">
                Keep private plans private, bring collaborators into the exact list they need, and control roles without clutter.
              </p>
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  );
}