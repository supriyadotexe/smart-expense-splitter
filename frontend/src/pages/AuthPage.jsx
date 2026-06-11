import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import Button from "../components/ui/Button";
import { AuthField, AuthHomeLink, AuthModeTabs } from "../components/auth/AuthFormElements";
import { useAuth } from "../context/useAuth";

export default function AuthPage() {
    const [mode, setMode] = useState("signup");
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const { signup, login } = useAuth();
    const navigate = useNavigate();

    const handleChange = (field) => (e) => {
        setForm((f) => ({ ...f, [field]: e.target.value }));
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!form.email.trim() || !form.password.trim()) {
            setError("Please fill in all required fields.");
            return;
        }
        if (mode === "signup" && !form.name.trim()) {
            setError("Please fill in all required fields.");
            return;
        }
        if (mode === "signup" && form.password.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }

        setSubmitting(true);
        try {
            if (mode === "signup") {
                await signup(form);
            } else {
                await login(form);
            }
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="auth-shell">
            <section className="auth-stage">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="auth-card"
                >
                    <AuthHomeLink onClick={() => navigate("/")} />
                    <div className="auth-card-body">
                        <AuthModeTabs mode={mode} onChange={setMode} />

                        <div className="mb-6">
                            <h2 className="auth-heading">
                                {mode === "signup" ? "Create your account" : "Welcome back"}
                            </h2>
                            <p className="auth-copy">
                                {mode === "signup"
                                    ? "Start tracking expenses with a clean, shared dashboard."
                                    : "Continue managing groups and balances."}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="auth-form">
                            {mode === "signup" && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                >
                                    <AuthField
                                        label="Name"
                                        placeholder="John Doe"
                                        value={form.name}
                                        onChange={handleChange("name")}
                                    />
                                </motion.div>
                            )}
                            <AuthField
                                label="Email address"
                                type="email"
                                placeholder="john@doe.com"
                                value={form.email}
                                onChange={handleChange("email")}
                            />
                            <AuthField
                                label="Password"
                                type="password"
                                placeholder="••••••••"
                                value={form.password}
                                onChange={handleChange("password")}
                            />

                            {error && (
                                <motion.p
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="auth-error"
                                >
                                    {error}
                                </motion.p>
                            )}

                            <div className="pt-2">
                                <Button
                                    variant="primary"
                                    type="submit"
                                    className="w-full"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? "Please wait…"
                                        : mode === "signup"
                                            ? "Create account"
                                            : "Login"}
                                </Button>
                            </div>
                        </form>

                        <div className="auth-footer">
                            {mode === "signup" ? "Already have an account?" : "New to BillBuddy?"}{" "}
                            <button
                                type="button"
                                onClick={() => {
                                    setMode(mode === "signup" ? "login" : "signup");
                                    setError("");
                                }}
                                className="auth-footer-action"
                            >
                                {mode === "signup" ? "Login instead" : "Create one"}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </section>
        </main>
    );
}