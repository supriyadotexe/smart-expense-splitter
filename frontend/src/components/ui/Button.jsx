function Button({
    children,
    variant = "primary",
    className = "",
    onClick,
    type = "button",
    ...rest
}) {
    const variantClass =
        variant === "primary"
            ? "btn-primary"
            : variant === "secondary"
            ? "btn-secondary"
            : `btn-${variant}`;

    return (
        <button
            type={type}
            onClick={onClick}
            className={`${variantClass} ${className}`.trim()}
            {...rest}
        >
            {children}
        </button>
    );
}

export default Button;