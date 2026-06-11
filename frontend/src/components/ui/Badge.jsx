export default function Badge({ children, className = "" }) {
    return (
        <span className={"landing-badge " + className}>
            {children}
        </span>
    );
}
