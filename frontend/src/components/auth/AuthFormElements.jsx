import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";

export function AuthField({ label, type = "text", placeholder, value, onChange, error }) {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const isPasswordField = type === "password";

    return (
        <label className="auth-field">
            <span className="auth-label">
                {label}
            </span>
            <input
                type={isPasswordField && isPasswordVisible ? "text" : type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                className={[
                    "auth-input",
                    isPasswordField ? "auth-input-with-action" : "",
                    error ? "auth-input-error" : "",
                ].join(" ")}
            />
            {isPasswordField && (
                <button
                    type="button"
                    onClick={() => setIsPasswordVisible((visible) => !visible)}
                    className="auth-password-toggle"
                    aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                >
                    <FontAwesomeIcon
                        icon={isPasswordVisible ? faEyeSlash : faEye}
                        className="h-4 w-4"
                    />
                </button>
            )}
            {error && <span className="auth-field-error">{error}</span>}
        </label>
    );
}

export function AuthModeTabs({ mode, onChange }) {
    return (
        <div className="auth-tabs">
            <button
                type="button"
                onClick={() => onChange("signup")}
                className={[
                    "auth-tab",
                    mode === "signup"
                        ? "auth-tab-active"
                        : "auth-tab-inactive",
                ].join(" ")}
            >
                Sign Up
            </button>
            <button
                type="button"
                onClick={() => onChange("login")}
                className={[
                    "auth-tab",
                    mode === "login"
                        ? "auth-tab-active"
                        : "auth-tab-inactive",
                ].join(" ")}
            >
                Login
            </button>
        </div>
    );
}

export function AuthHomeLink({ onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="auth-home-link"
        >
            ← return to home
        </button>
    );
}
